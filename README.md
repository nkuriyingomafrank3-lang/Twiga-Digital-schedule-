# TWIGA SMART SCHEDULE
Class Scheduling & Attendance Management System for Twiga Digital Smartphone Studio.

React + Vite frontend, Supabase (Postgres, Auth, Row Level Security, Edge Functions, pg_cron) backend, hosted on Cloudflare Pages. You own every account involved.

## How it works
- **Rules live in the database** (`supabase/migrations/002_functions.sql`): slot generation, 24h booking rule, 12h reschedule rule, double-booking protection (a Postgres exclusion constraint), attendance, warnings, reminders. The UI cannot bypass them.
- **Students cannot write** to bookings, attendance, warnings or roles. They call functions (`book_slot`, `reschedule_booking`, `cancel_booking`) that check ownership and rules.
- **Privileged actions** (create student, reset password, activate/deactivate) run in the `admin-users` Edge Function, which checks the caller is an active Admin. The service role key exists only there.
- **Reminders** (24h and 1h before class) are created by a `pg_cron` job every 5 minutes, not by browser timers.
- Schedule times are shown in the studio timezone (`Africa/Kigali`, editable in Admin > Settings).

## 1. Supabase setup (free plan is enough)
1. Create a project at https://supabase.com. Save the database password.
2. **Authentication > Providers > Email**: turn **OFF "Allow new users to sign up"** (students must not self-register). Email confirmation can stay on; Admin-created users are pre-confirmed.
3. **Database > Extensions**: enable `pg_cron`.
4. **SQL Editor**: run, in order, the full contents of
   `supabase/migrations/001_schema.sql`, then `002_functions.sql`, then `003_cron.sql`.
   Read each result: every statement must succeed. If one errors, stop and fix it before continuing.
5. **Authentication > Users > Add user**: create your own admin (email + password, tick Auto Confirm). Then run `supabase/seed_first_admin.sql` with your email to make that user an Admin.
6. Deploy the Edge Function (needs the [Supabase CLI](https://supabase.com/docs/guides/cli)):
   ```bash
   supabase login
   supabase link --project-ref YOUR-PROJECT-REF
   supabase functions deploy admin-users
   ```
   `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically. Never copy the service role key anywhere else.
7. **Project Settings > API**: copy the Project URL and the **anon public** key.

## 2. Run locally
```bash
cp .env.example .env     # fill in the two VITE_ values
npm install
npm run dev
```

## 3. GitHub + Cloudflare Pages
1. Create a private GitHub repository and push this folder (`.env` is git-ignored).
2. Cloudflare dashboard > **Workers & Pages > Create > Pages > Connect to Git**, pick the repo.
3. Build settings: framework **Vite**, build command `npm run build`, output directory `dist`.
4. **Environment variables** (Production and Preview): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `NODE_VERSION` = `20`.
5. Deploy. Your free address is `https://PROJECT-NAME.pages.dev`. `public/_redirects` makes page refreshes work.
6. In Supabase **Authentication > URL Configuration**, set Site URL to that address.

## 4. Create the first course and students
Log in as Admin > **Settings** > add a course > **Students** > New student. Share the shown email and password with the student; they can change the password under My Profile.

## 5. Test checklist (do this on your live site before real use)
These have not been run by the developer, because the build environment had no database or network. Please verify:

1. Admin login works; a student login shows only student pages.
2. Self-signup is impossible (no register page; Supabase signups off).
3. Admin > Availability: set tomorrow+2 days 08:00-17:00, 2-hour classes, break 12:00-13:00. Preview shows 08-10, 10-12, 13-15, 15-17.
4. As student: that date shows the slots; today and tomorrow slots are "Unavailable" (24h rule).
5. Book a slot. It shows "Your booking". Two phones tapping the same slot: one succeeds, the other gets "someone just booked that time".
6. Admin sees a "new booking" notification. Student sees a confirmation.
7. Reschedule (needs 12h+ before class) frees the old slot. Cancel needs a reason and notifies Admin.
8. After a class time passes: Admin > Attendance marks it. No show creates "First warning"; a second creates "Additional warning" and an admin alert. Excusing a warning flips the record to Excused.
9. A student opening another student's data (via browser tools) receives nothing: RLS blocks it.
10. Deactivate a student: they are signed out and cannot log in again. Reactivate restores access.
11. Reminders: book a class (as Admin, which skips the 24h rule) ~50 minutes ahead; within 5 minutes both reminders appear. If not, check **Database > Cron Jobs** for `twiga-reminders`.

## Known limits
- One class at a time (slot capacity 1). Group classes would need a schema change.
- Notifications are in-app only (no SMS/email/push).
- Kinyarwanda strings should be reviewed by a native speaker before launch (`src/i18n.jsx`).
- Admin edits to availability do not cancel existing bookings; the UI warns when a date has bookings.
- A student who loses their password must ask the Admin for a reset.

## Project layout
```
supabase/migrations/   001 schema+RLS, 002 functions, 003 cron
supabase/functions/    admin-users Edge Function
src/pages/student/     student screens      src/pages/admin/   admin screens
src/i18n.jsx           English + Kinyarwanda
```
