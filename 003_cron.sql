-- TWIGA SMART SCHEDULE - 003: scheduled reminders (server-side, no browser timers)
-- Requires pg_cron. On Supabase: Dashboard > Database > Extensions > enable "pg_cron" first
-- (or let the statement below do it if your role is allowed).

create extension if not exists pg_cron;

-- Re-running replaces the job of the same name.
select cron.schedule(
  'twiga-reminders',
  '*/5 * * * *',
  $$ select public.send_due_reminders(); $$
);
