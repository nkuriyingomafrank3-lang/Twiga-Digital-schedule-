-- TWIGA SMART SCHEDULE - 002: business logic (all rules enforced server-side)
-- Error codes are raised as plain messages (e.g. 'slot_taken'); the frontend translates them.

-- ---------- Internal helpers (not callable by clients; see revokes at bottom) ----------
create function _audit(p_action text, p_entity text, p_entity_id uuid, p_details jsonb default '{}')
returns void language sql security definer set search_path = public as $$
  insert into audit_logs(actor_id, action, entity, entity_id, details)
  values (auth.uid(), p_action, p_entity, p_entity_id, coalesce(p_details, '{}'));
$$;

create function _notify(p_user uuid, p_type text, p_data jsonb default '{}')
returns void language sql security definer set search_path = public as $$
  insert into notifications(user_id, type, data) values (p_user, p_type, coalesce(p_data, '{}'));
$$;

create function _notify_admins(p_type text, p_data jsonb default '{}')
returns void language sql security definer set search_path = public as $$
  insert into notifications(user_id, type, data)
  select id, p_type, coalesce(p_data, '{}') from profiles where role = 'admin' and is_active;
$$;

-- Sessions consumed: upcoming bookings + completed ones marked attended/late/no_show (excused is refunded)
create function _sessions_used(p_student uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from bookings b
  where b.student_id = p_student
    and (b.status = 'booked'
         or (b.status = 'completed' and exists (
               select 1 from attendance a
               where a.booking_id = b.id and a.status in ('attended', 'late', 'no_show'))));
$$;

-- ---------- Slot generation ----------
-- Generates slots for a date from that day's availability, minus breaks.
-- status: 'available' | 'booked' | 'unavailable'  (unavailable = break or inside the notice window)
-- Admins may pass p_ignore_notice = true to see/book slots inside the notice window.
create function get_slots(p_date date, p_ignore_notice boolean default false)
returns table(slot_start timestamptz, slot_end timestamptz, status text, is_mine boolean)
language sql stable security definer set search_path = public as $$
  with cfg as (select timezone as tz, booking_min_hours as h from settings where id = 1),
  a as (select * from availability where date = p_date and not is_closed),
  g as (
    select a.id as aid,
           p_date + a.start_time + (n * a.slot_minutes) * interval '1 minute'       as ls,
           p_date + a.start_time + ((n + 1) * a.slot_minutes) * interval '1 minute' as le
    from a, generate_series(0, 23) n
    where p_date + a.start_time + ((n + 1) * a.slot_minutes) * interval '1 minute' <= p_date + a.end_time
  ),
  t as (
    select g.aid, g.ls, g.le,
           g.ls at time zone cfg.tz as s,
           g.le at time zone cfg.tz as e,
           cfg.h
    from g, cfg
  )
  select t.s, t.e,
    case
      when exists (select 1 from availability_breaks b
                   where b.availability_id = t.aid
                     and p_date + b.start_time < t.le and p_date + b.end_time > t.ls) then 'unavailable'
      when exists (select 1 from bookings k
                   where k.status in ('booked', 'completed')
                     and tstzrange(k.slot_start, k.slot_end) && tstzrange(t.s, t.e)) then 'booked'
      when not (p_ignore_notice and is_admin())
           and t.s < now() + make_interval(hours => t.h) then 'unavailable'
      else 'available'
    end,
    exists (select 1 from bookings k
            where k.student_id = auth.uid() and k.status in ('booked', 'completed')
              and tstzrange(k.slot_start, k.slot_end) && tstzrange(t.s, t.e))
  from t
  order by t.s;
$$;

-- ---------- Booking ----------
create function _create_booking(p_student uuid, p_start timestamptz, p_admin boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  cfg settings; st students; s record; v_id uuid; v_av uuid; v_name text;
begin
  select * into cfg from settings where id = 1;
  select * into st from students where id = p_student;
  if not found then raise exception 'student_not_found'; end if;
  if not exists (select 1 from profiles where id = p_student and is_active) then
    raise exception 'account_inactive';
  end if;
  if st.total_sessions is not null and _sessions_used(p_student) >= st.total_sessions then
    raise exception 'no_sessions_left';
  end if;

  select * into s from get_slots((p_start at time zone cfg.timezone)::date, p_admin)
   where slot_start = p_start;
  if not found then raise exception 'slot_unavailable'; end if;
  if s.status = 'booked' then raise exception 'slot_taken'; end if;
  if s.status <> 'available' then raise exception 'slot_unavailable'; end if;

  select id into v_av from availability where date = (p_start at time zone cfg.timezone)::date;

  begin
    insert into bookings(student_id, course_id, availability_id, slot_start, slot_end, created_by)
    values (p_student, st.course_id, v_av, s.slot_start, s.slot_end, auth.uid())
    returning id into v_id;
  exception when exclusion_violation then
    raise exception 'slot_taken';  -- lost a simultaneous-booking race
  end;

  select full_name into v_name from profiles where id = p_student;
  perform _notify(p_student, 'booking_confirmed', jsonb_build_object('booking_id', v_id, 'slot_start', s.slot_start));
  perform _notify_admins('new_booking', jsonb_build_object('booking_id', v_id, 'student_id', p_student, 'student_name', v_name, 'slot_start', s.slot_start));
  perform _audit('booking.create', 'booking', v_id, jsonb_build_object('slot_start', s.slot_start, 'by_admin', p_admin));
  return v_id;
end $$;

create function book_slot(p_start timestamptz) returns uuid
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from students where id = auth.uid()) then raise exception 'forbidden'; end if;
  return _create_booking(auth.uid(), p_start, false);
end $$;

create function admin_create_booking(p_student uuid, p_start timestamptz) returns uuid
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  return _create_booking(p_student, p_start, true);
end $$;

-- ---------- Reschedule ----------
-- Student: original class must be >= reschedule_min_hours away; new slot follows normal booking rules.
-- Admin: no time restrictions.
create function reschedule_booking(p_booking uuid, p_new_start timestamptz, p_reason text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  cfg settings; b bookings; s record; adm boolean := is_admin(); v_av uuid; v_name text;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  select * into cfg from settings where id = 1;
  select * into b from bookings where id = p_booking for update;
  if not found or b.status <> 'booked' then raise exception 'booking_not_found'; end if;
  if not adm and b.student_id <> auth.uid() then raise exception 'forbidden'; end if;
  if not adm and b.slot_start < now() + make_interval(hours => cfg.reschedule_min_hours) then
    raise exception 'too_late_to_reschedule';
  end if;
  if b.slot_start = p_new_start then raise exception 'same_slot'; end if;

  -- Release the old slot inside this transaction so it can't block the new-slot check.
  -- Any later exception rolls this back automatically.
  update bookings set status = 'cancelled' where id = p_booking;

  select * into s from get_slots((p_new_start at time zone cfg.timezone)::date, adm)
   where slot_start = p_new_start;
  if not found then raise exception 'slot_unavailable'; end if;
  if s.status = 'booked' then raise exception 'slot_taken'; end if;
  if s.status <> 'available' then raise exception 'slot_unavailable'; end if;

  select id into v_av from availability where date = (p_new_start at time zone cfg.timezone)::date;

  begin
    update bookings
       set status = 'booked', slot_start = s.slot_start, slot_end = s.slot_end,
           availability_id = v_av, cancelled_at = null,
           reminder_24h_sent = false, reminder_1h_sent = false
     where id = p_booking;
  exception when exclusion_violation then
    raise exception 'slot_taken';
  end;

  insert into cancellations(booking_id, student_id, kind, reason, old_slot_start, old_slot_end,
                            new_slot_start, new_slot_end, changed_by)
  values (p_booking, b.student_id, 'reschedule', p_reason, b.slot_start, b.slot_end,
          s.slot_start, s.slot_end, auth.uid());

  select full_name into v_name from profiles where id = b.student_id;
  perform _notify(b.student_id, 'booking_rescheduled',
                  jsonb_build_object('booking_id', p_booking, 'old_start', b.slot_start, 'new_start', s.slot_start));
  if not adm then
    perform _notify_admins('booking_rescheduled_admin',
                  jsonb_build_object('booking_id', p_booking, 'student_id', b.student_id, 'student_name', v_name,
                                     'old_start', b.slot_start, 'new_start', s.slot_start));
  end if;
  perform _audit('booking.reschedule', 'booking', p_booking,
                 jsonb_build_object('old_start', b.slot_start, 'new_start', s.slot_start, 'by_admin', adm));
  return p_booking;
end $$;

-- ---------- Cancel ----------
create function cancel_booking(p_booking uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare b bookings; adm boolean := is_admin(); v_name text;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if p_reason is null or length(trim(p_reason)) < 3 then raise exception 'reason_required'; end if;
  select * into b from bookings where id = p_booking for update;
  if not found or b.status <> 'booked' then raise exception 'booking_not_found'; end if;
  if not adm and b.student_id <> auth.uid() then raise exception 'forbidden'; end if;
  if not adm and b.slot_start <= now() then raise exception 'class_started'; end if;

  update bookings set status = 'cancelled', cancelled_at = now() where id = p_booking;
  insert into cancellations(booking_id, student_id, kind, reason, old_slot_start, old_slot_end, changed_by)
  values (p_booking, b.student_id, 'cancel', trim(p_reason), b.slot_start, b.slot_end, auth.uid());

  select full_name into v_name from profiles where id = b.student_id;
  perform _notify(b.student_id, 'booking_cancelled', jsonb_build_object('booking_id', p_booking, 'slot_start', b.slot_start));
  if not adm then
    perform _notify_admins('booking_cancelled_admin',
            jsonb_build_object('booking_id', p_booking, 'student_id', b.student_id, 'student_name', v_name,
                               'slot_start', b.slot_start, 'reason', trim(p_reason)));
  end if;
  perform _audit('booking.cancel', 'booking', p_booking,
                 jsonb_build_object('slot_start', b.slot_start, 'reason', trim(p_reason), 'by_admin', adm));
end $$;

-- ---------- Attendance + warnings (admin only) ----------
create function mark_attendance(p_booking uuid, p_status attendance_status, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare b bookings; v_prev attendance_status; n int; v_name text;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  select * into b from bookings where id = p_booking for update;
  if not found or b.status = 'cancelled' then raise exception 'booking_not_found'; end if;
  if b.slot_start > now() then raise exception 'class_not_started'; end if;

  select status into v_prev from attendance where booking_id = p_booking;

  insert into attendance(booking_id, student_id, status, note, marked_by)
  values (p_booking, b.student_id, p_status, p_note, auth.uid())
  on conflict (booking_id) do update
    set status = excluded.status, note = excluded.note, marked_by = excluded.marked_by, marked_at = now();

  update bookings set status = 'completed' where id = p_booking;

  if p_status = 'no_show' then
    if exists (select 1 from warnings where booking_id = p_booking) then
      update warnings set status = 'active', excused_by = null, excused_at = null where booking_id = p_booking;
    else
      -- level = number of currently active (unexcused) warnings + 1: 1 = First Warning, 2+ = Additional
      select count(*) into n from warnings where student_id = b.student_id and status = 'active';
      insert into warnings(student_id, booking_id, level, reason)
      values (b.student_id, p_booking, n + 1, 'no_show');
      perform _notify(b.student_id, 'warning_issued', jsonb_build_object('level', n + 1, 'slot_start', b.slot_start));
      if n + 1 >= 2 then
        select full_name into v_name from profiles where id = b.student_id;
        perform _notify_admins('repeated_absence',
                jsonb_build_object('student_id', b.student_id, 'student_name', v_name, 'count', n + 1));
      end if;
    end if;
  elsif v_prev = 'no_show' then
    update warnings set status = 'excused', excused_by = auth.uid(), excused_at = now()
     where booking_id = p_booking and status = 'active';
  end if;

  perform _notify(b.student_id, 'attendance_updated', jsonb_build_object('status', p_status, 'slot_start', b.slot_start));
  perform _audit('attendance.mark', 'booking', p_booking, jsonb_build_object('status', p_status, 'note', p_note));
end $$;

-- Admin reviews a warning: excuse it (also flips the linked no-show to Excused) or re-activate it.
create function set_warning_status(p_warning uuid, p_status warning_status, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare w warnings;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  select * into w from warnings where id = p_warning for update;
  if not found then raise exception 'warning_not_found'; end if;

  update warnings
     set status = p_status,
         admin_note = coalesce(p_note, admin_note),
         excused_by = case when p_status = 'excused' then auth.uid() else null end,
         excused_at = case when p_status = 'excused' then now() else null end
   where id = p_warning;

  if p_status = 'excused' then
    update attendance set status = 'excused', marked_by = auth.uid(), marked_at = now()
     where booking_id = w.booking_id and status = 'no_show';
    perform _notify(w.student_id, 'warning_excused', jsonb_build_object('warning_id', p_warning));
  end if;
  perform _audit('warning.' || p_status, 'warning', p_warning, jsonb_build_object('note', p_note));
end $$;

-- ---------- Reminders (called by pg_cron every 5 minutes; see 003) ----------
create function send_due_reminders() returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in select id, student_id, slot_start from bookings
            where status = 'booked' and not reminder_24h_sent
              and slot_start > now() and slot_start <= now() + interval '24 hours'
            for update skip locked loop
    insert into notifications(user_id, type, data, dedupe_key)
    values (r.student_id, 'reminder_24h',
            jsonb_build_object('booking_id', r.id, 'slot_start', r.slot_start),
            'rem24:' || r.id || ':' || extract(epoch from r.slot_start)::bigint)
    on conflict (dedupe_key) do nothing;
    update bookings set reminder_24h_sent = true where id = r.id;
    n := n + 1;
  end loop;

  for r in select id, student_id, slot_start from bookings
            where status = 'booked' and not reminder_1h_sent
              and slot_start > now() and slot_start <= now() + interval '1 hour'
            for update skip locked loop
    insert into notifications(user_id, type, data, dedupe_key)
    values (r.student_id, 'reminder_1h',
            jsonb_build_object('booking_id', r.id, 'slot_start', r.slot_start),
            'rem1:' || r.id || ':' || extract(epoch from r.slot_start)::bigint)
    on conflict (dedupe_key) do nothing;
    update bookings set reminder_1h_sent = true where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- ---------- Dashboard stats ----------
create function admin_dashboard_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare cfg settings; v_today date; d date; v_avail int := 0;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  select * into cfg from settings where id = 1;
  v_today := (now() at time zone cfg.timezone)::date;

  for d in select (generate_series(v_today, v_today + 30, interval '1 day'))::date loop
    v_avail := v_avail + (select count(*) from get_slots(d, false) where status = 'available');
  end loop;

  return jsonb_build_object(
    'total_students',        (select count(*) from students),
    'active_students',       (select count(*) from students s join profiles p on p.id = s.id where p.is_active),
    'todays_classes',        (select count(*) from bookings
                               where status in ('booked', 'completed')
                                 and (slot_start at time zone cfg.timezone)::date = v_today),
    'upcoming_bookings',     (select count(*) from bookings where status = 'booked' and slot_start > now()),
    'available_slots',       v_avail,
    'attended',              (select count(*) from attendance where status = 'attended'),
    'late',                  (select count(*) from attendance where status = 'late'),
    'no_shows',              (select count(*) from attendance where status = 'no_show'),
    'pending_cancellations', (select count(*) from cancellations where kind = 'cancel' and not admin_seen),
    'students_with_warnings',(select count(distinct student_id) from warnings where status = 'active')
  );
end $$;

create function student_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare st students; v_att int; v_late int; v_ns int; v_used int; v_course text;
begin
  select * into st from students where id = auth.uid();
  if not found then raise exception 'forbidden'; end if;
  select count(*) filter (where status = 'attended'),
         count(*) filter (where status = 'late'),
         count(*) filter (where status = 'no_show')
    into v_att, v_late, v_ns from attendance where student_id = st.id;
  v_used := _sessions_used(st.id);
  select name into v_course from courses where id = st.course_id;

  return jsonb_build_object(
    'course_name',        v_course,
    'classes_attended',   v_att + v_late,
    'attendance_rate',    case when v_att + v_late + v_ns = 0 then null
                               else round(100.0 * (v_att + v_late) / (v_att + v_late + v_ns)) end,
    'total_sessions',     st.total_sessions,
    'remaining_sessions', case when st.total_sessions is null then null
                               else greatest(st.total_sessions - v_used, 0) end,
    'upcoming_classes',   (select count(*) from bookings
                            where student_id = st.id and status = 'booked' and slot_start > now()),
    'active_warnings',    (select count(*) from warnings where student_id = st.id and status = 'active')
  );
end $$;

-- ---------- Lock down internals; expose RPCs to signed-in users only ----------
revoke execute on function _audit(text, text, uuid, jsonb)        from public, anon, authenticated;
revoke execute on function _notify(uuid, text, jsonb)             from public, anon, authenticated;
revoke execute on function _notify_admins(text, jsonb)            from public, anon, authenticated;
revoke execute on function _sessions_used(uuid)                   from public, anon, authenticated;
revoke execute on function _create_booking(uuid, timestamptz, boolean) from public, anon, authenticated;
revoke execute on function send_due_reminders()                   from public, anon, authenticated;

grant execute on function
  get_slots(date, boolean), book_slot(timestamptz), admin_create_booking(uuid, timestamptz),
  reschedule_booking(uuid, timestamptz, text), cancel_booking(uuid, text),
  mark_attendance(uuid, attendance_status, text), set_warning_status(uuid, warning_status, text),
  admin_dashboard_stats(), student_stats(), is_admin()
  to authenticated;
