-- Run ONCE after migrations. Roles can't be self-assigned; this is the only way to create the first Admin.
-- 1) Supabase Dashboard > Authentication > Users > "Add user" (email + password, tick "Auto Confirm").
-- 2) Replace the email below and run this in the SQL editor:

update public.profiles
   set role = 'admin', full_name = 'Twiga Admin'
 where email = 'REPLACE_WITH_ADMIN_EMAIL';

-- Optional: create your first course
-- insert into public.courses (name, description) values ('Smartphone Training', 'Core course');
