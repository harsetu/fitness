/*
# Admin panel foundations: profile fields, feedback, enquiries

1. Modified Tables
- `profiles`: add columns the admin panel and edge function manage:
  - `full_name` text, `phone` text, `service_type` text CHECK IN ('gym','home','online','gym+home','gym+online','home+online','all'),
  - `plan_start_date` date, `plan_end_date` date, `plan_status` text CHECK IN ('active','expired','deactivated') DEFAULT 'active',
  - `daily_calorie_target` integer DEFAULT 2000, `protein_target_g` integer DEFAULT 120,
    `carbs_target_g` integer DEFAULT 220, `fat_target_g` integer DEFAULT 65
  - GRANT UPDATE on (full_name, phone) to authenticated (owner edits own; admin has full access).
2. New Tables
- `feedback`: trainer comments per customer per day.
  - id, user_id, log_date, message, created_at. RLS: customer reads own; admins full CRUD.
- `enquiries`: contact form submissions.
  - id, name, phone, email, goal, training_type, message, status ('new'|'contacted'|'closed') DEFAULT 'new', created_at.
  - RLS: anon can INSERT (public contact form); admins read/update.
3. Security
- Enable RLS on feedback and enquiries; grant exact privileges per role.
- Admin policies follow the profiles.role = 'admin' pattern used across the app.
*/

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS full_name text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS service_type text CHECK (service_type IN ('gym','home','online','gym+home','gym+online','home+online','all')),
  ADD COLUMN IF NOT EXISTS plan_start_date date,
  ADD COLUMN IF NOT EXISTS plan_end_date date,
  ADD COLUMN IF NOT EXISTS plan_status text NOT NULL DEFAULT 'active' CHECK (plan_status IN ('active','expired','deactivated')),
  ADD COLUMN IF NOT EXISTS daily_calorie_target integer NOT NULL DEFAULT 2000,
  ADD COLUMN IF NOT EXISTS protein_target_g integer NOT NULL DEFAULT 120,
  ADD COLUMN IF NOT EXISTS carbs_target_g integer NOT NULL DEFAULT 220,
  ADD COLUMN IF NOT EXISTS fat_target_g integer NOT NULL DEFAULT 65;

GRANT UPDATE (full_name, phone) ON profiles TO authenticated;

CREATE TABLE IF NOT EXISTS feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date date NOT NULL,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  email text,
  goal text,
  training_type text,
  message text,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON feedback TO authenticated;
GRANT INSERT ON enquiries TO anon, authenticated;
GRANT SELECT, UPDATE ON enquiries TO authenticated;

DROP POLICY IF EXISTS "feedback_select" ON feedback;
CREATE POLICY "feedback_select" ON feedback
FOR SELECT TO authenticated
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "feedback_insert" ON feedback;
CREATE POLICY "feedback_insert" ON feedback
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "feedback_update" ON feedback;
CREATE POLICY "feedback_update" ON feedback
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "feedback_delete" ON feedback;
CREATE POLICY "feedback_delete" ON feedback
FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "enquiries_insert_public" ON enquiries;
CREATE POLICY "enquiries_insert_public" ON enquiries
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "enquiries_select_admin" ON enquiries;
CREATE POLICY "enquiries_select_admin" ON enquiries
FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "enquiries_update_admin" ON enquiries;
CREATE POLICY "enquiries_update_admin" ON enquiries
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
