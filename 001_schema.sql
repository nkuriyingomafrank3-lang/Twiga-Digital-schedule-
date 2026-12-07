-- TWIGA SMART SCHEDULE - 001: schema, constraints, indexes, triggers, RLS
-- Run migrations in order (001, 002, 003) in the Supabase SQL editor or via `supabase db push`.

create extension if not exists btree_gist;

-- Functions are callable only by signed-in users unless granted otherwise.
alter default privileges in schema public revoke execute on functions from public, anon;

-- ---------- Types ----------
create type user_role         as enum ('admin', 'student');
create type booking_status    as enum ('booked', 'completed', 'cancelled');
create type attendance_status as enum ('attended', 'late', 'no_show', 'excused');
create type warning_status    as enum ('active', 'excused');
create type change_kind       as enum ('cancel', 'reschedule');

-- ---------- Settings (single row, admin-editable) ----------
create table settings (
  id                  int primary key default 1 check (id = 1),
  timezone            text not null default 'Africa/Kigali',
  booking_min_hours   int  not null default 24 check (booking_min_hours >= 0),
  reschedule_min_hours int not null default 12 check (reschedule_min_hours >= 0),
  updated_at          timestamptz not null default now()
);
insert into settings (id) values (1);

-- ---------- Core tables ----------
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  role        user_role not null default 'student',
  full_name   text not null default '',
  email       text,
  phone       text,
  language    text not null default 'en' check (language in ('en', 'rw')),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table courses (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  description text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table students (
  id             uuid primary key references profiles(id) on delete cascade,
  course_id      uuid references courses(id) on delete set null,
  total_sessions int check (total_sessions is null or total_sessions >= 0), -- null = unlimited
  notes          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index students_course_idx on students(course_id);

create table availability (
  id           uuid primary key default gen_random_uuid(),
  date         date not null unique,
  start_time   time not null,
  end_time     time not null,
  slot_minutes int  not null default 60 check (slot_minutes in (60, 120, 180)),
  is_closed    boolean not null default false,
  note         text,
  created_by   uuid references profiles(id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (end_time > start_time)
);

-- Breaks / excluded periods inside a day's availability
create table availability_breaks (
  id              uuid primary key default gen_random_uuid(),
  availability_id uuid not null references availability(id) on delete cascade,
  start_time      time not null,
  end_time        time not null,
  reason          text,
  check (end_time > start_time)
);
create index availability_breaks_av_idx on availability_breaks(availability_id);

create table bookings (
  id               uuid primary key default gen_random_uuid(),
  student_id       uuid not null references students(id) on delete cascade,
  course_id        uuid references courses(id) on delete set null,
  availability_id  uuid references availability(id) on delete set null,
  slot_start       timestamptz not null,
  slot_end         timestamptz not null,
  status           booking_status not null default 'booked',
  reminder_24h_sent boolean not null default false,
  reminder_1h_sent  boolean not null default false,
  cancelled_at     timestamptz,
  created_by       uuid references profiles(id),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (slot_end > slot_start),
  -- Capacity 1 + no overlaps + no duplicates: no two active bookings may overlap in time.
  constraint bookings_no_overlap
    exclude using gist (tstzrange(slot_start, slot_end) with &&) where (status in ('booked', 'completed'))
);
create index bookings_student_idx on bookings(student_id, slot_start);
create index bookings_start_idx   on bookings(slot_start) where status = 'booked';

create table attendance (
  id         uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references bookings(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  status     attendance_status not null,
  note       text,
  marked_by  uuid references profiles(id),
  marked_at  timestamptz not null default now()
);
create index attendance_student_idx on attendance(student_id);

create table warnings (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references students(id) on delete cascade,
  booking_id  uuid references bookings(id) on delete set null,
  level       int  not null default 1 check (level >= 1),   -- 1 = first warning, 2+ = additional
  status      warning_status not null default 'active',
  reason      text,
  admin_note  text,
  excused_by  uuid references profiles(id),
  excused_at  timestamptz,
  created_at  timestamptz not null default now()
);
create index warnings_student_idx on warnings(student_id);

-- History of every student/admin cancellation and reschedule
create table cancellations (
  id              uuid primary key default gen_random_uuid(),
  booking_id      uuid not null references bookings(id) on delete cascade,
  student_id      uuid not null references students(id) on delete cascade,
  kind            change_kind not null,
  reason          text,
  old_slot_start  timestamptz not null,
  old_slot_end    timestamptz not null,
  new_slot_start  timestamptz,
  new_slot_end    timestamptz,
  changed_by      uuid references profiles(id),
  admin_seen      boolean not null default false,  -- "pending" = not yet reviewed by Admin
  created_at      timestamptz not null default now()
);
create index cancellations_student_idx on cancellations(student_id);
create index cancellations_unseen_idx  on cancellations(created_at) where not admin_seen;

create table notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles(id) on delete cascade,
  type       text not null,          -- frontend translates by type + data
  data       jsonb not null default '{}',
  is_read    boolean not null default false,
  dedupe_key text unique,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications(user_id, is_read, created_at desc);

create table audit_logs (
  id         bigint generated always as identity primary key,
  actor_id   uuid,
  action     text not null,
  entity     text not null,
  entity_id  uuid,
  details    jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on audit_logs(created_at desc);

-- ---------- Helpers ----------
create function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin' and is_active);
$$;

create function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger t_profiles_upd     before update on profiles     for each row execute function touch_updated_at();
create trigger t_students_upd     before update on students     for each row execute function touch_updated_at();
create trigger t_availability_upd before update on availability for each row execute function touch_updated_at();
create trigger t_bookings_upd     before update on bookings     for each row execute function touch_updated_at();

-- Every auth user gets a profile. Role is ALWAYS 'student' here; never read from user metadata.
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Students may only change name, phone, language on their own profile.
-- auth.uid() is null for the service role / SQL editor, which is allowed.
create function guard_profile_update() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not is_admin() then
    if new.id <> old.id or new.role <> old.role or new.is_active <> old.is_active
       or new.email is distinct from old.email then
      raise exception 'forbidden';
    end if;
  end if;
  return new;
end $$;
create trigger t_profiles_guard before update on profiles
  for each row execute function guard_profile_update();

-- Notifications: users may only flip is_read.
create function guard_notification_update() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and (new.user_id <> old.user_id or new.type <> old.type
     or new.data <> old.data or new.created_at <> old.created_at) then
    raise exception 'forbidden';
  end if;
  return new;
end $$;
create trigger t_notifications_guard before update on notifications
  for each row execute function guard_notification_update();

-- ---------- Row Level Security ----------
alter table settings             enable row level security;
alter table profiles             enable row level security;
alter table courses              enable row level security;
alter table students             enable row level security;
alter table availability         enable row level security;
alter table availability_breaks  enable row level security;
alter table bookings             enable row level security;
alter table attendance           enable row level security;
alter table warnings             enable row level security;
alter table cancellations        enable row level security;
alter table notifications        enable row level security;
alter table audit_logs           enable row level security;

revoke all on all tables in schema public from anon;

-- settings / courses / availability: readable by signed-in users, writable by admin
create policy settings_read  on settings for select to authenticated using (true);
create policy settings_admin on settings for update to authenticated using (is_admin()) with check (is_admin());

create policy courses_read  on courses for select to authenticated using (true);
create policy courses_admin on courses for all    to authenticated using (is_admin()) with check (is_admin());

create policy availability_read  on availability for select to authenticated using (true);
create policy availability_admin on availability for all    to authenticated using (is_admin()) with check (is_admin());

create policy breaks_read  on availability_breaks for select to authenticated using (true);
create policy breaks_admin on availability_breaks for all    to authenticated using (is_admin()) with check (is_admin());

-- profiles: own row or admin. No insert/delete policies (trigger / Edge Function only).
create policy profiles_read   on profiles for select to authenticated using (id = auth.uid() or is_admin());
create policy profiles_update on profiles for update to authenticated
  using (id = auth.uid() or is_admin()) with check (id = auth.uid() or is_admin());

-- students: own row read; admin everything
create policy students_read  on students for select to authenticated using (id = auth.uid() or is_admin());
create policy students_admin on students for all    to authenticated using (is_admin()) with check (is_admin());

-- bookings / attendance / warnings / cancellations: students read own only.
-- Students have NO write policies: they must use the RPC functions (002).
create policy bookings_read  on bookings for select to authenticated using (student_id = auth.uid() or is_admin());
create policy bookings_admin on bookings for all    to authenticated using (is_admin()) with check (is_admin());

create policy attendance_read  on attendance for select to authenticated using (student_id = auth.uid() or is_admin());
create policy attendance_admin on attendance for all    to authenticated using (is_admin()) with check (is_admin());

create policy warnings_read  on warnings for select to authenticated using (student_id = auth.uid() or is_admin());
create policy warnings_admin on warnings for all    to authenticated using (is_admin()) with check (is_admin());

create policy cancellations_read   on cancellations for select to authenticated using (student_id = auth.uid() or is_admin());
create policy cancellations_update on cancellations for update to authenticated using (is_admin()) with check (is_admin());

-- notifications: own only
create policy notifications_read   on notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_update on notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- audit_logs: admin read only; written by functions
create policy audit_read on audit_logs for select to authenticated using (is_admin());
