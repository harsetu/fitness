-- ===== 20261218154606_create_diet_tracking_tables.sql =====
/*
# Add diet & calorie tracking tables

1. New Tables
- `daily_targets`: per-customer macro targets. One row per user.
  - `user_id` (uuid, PK, defaults to authenticated user)
  - `daily_calorie_target` (integer, default 2000)
  - `protein_target_g`, `carbs_target_g`, `fat_target_g` (integer, defaults 120/220/65)
  - `updated_at`
- `diet_logs`: one food entry in a meal.
  - `id`, `user_id` (defaults to authenticated user), `log_date` (date), `meal_type`
    ('breakfast' | 'lunch' | 'snacks' | 'dinner'), `food_id` (nullable FK to foods),
    `custom_food_name`, `quantity` (numeric, servings), `calories`, `protein_g`, `carbs_g`, `fat_g`,
    `photo_url`, `created_at`
- `water_logs`: one row per user per day.
  - `id`, `user_id` (defaults to authenticated user), `log_date` (date), `glasses` (integer)
  - UNIQUE (user_id, log_date)
- `profiles`: stores each signed-up user's trainer-facing role.
  - `id` (uuid, PK, matches auth.users id), `role` ('customer' | 'admin'), `name`
2. Security
- Enable RLS on all new tables.
- Grants: SELECT on foods for all signed-in users; full CRUD on diet_logs/water_logs/daily_targets for
  authenticated; INSERT on profiles so sign-up can create a row.
- Policies: customers read/write only their own rows; admins (profiles.role = 'admin') get full access
  to customer diet data; foods are world-readable (reference data).
3. Notes
- Water upserts use INSERT ... ON CONFLICT, so the water policy must be grouped as FOR ALL (single
  policy) — UPDATE policies cannot express ON CONFLICT insert paths. All other tables use 4 separate
  per-verb policies.
- foods is read-only reference data; no INSERT policy.
*/

CREATE TABLE IF NOT EXISTS foods (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE,
  serving_unit text NOT NULL,
  calories numeric NOT NULL,
  protein_g numeric NOT NULL DEFAULT 0,
  carbs_g numeric NOT NULL DEFAULT 0,
  fat_g numeric NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  name text
);

CREATE TABLE IF NOT EXISTS diet_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date date NOT NULL,
  meal_type text NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'snacks', 'dinner')),
  food_id bigint REFERENCES foods(id),
  custom_food_name text,
  quantity numeric NOT NULL DEFAULT 1,
  calories numeric NOT NULL DEFAULT 0,
  protein_g numeric NOT NULL DEFAULT 0,
  carbs_g numeric NOT NULL DEFAULT 0,
  fat_g numeric NOT NULL DEFAULT 0,
  photo_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS water_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date date NOT NULL,
  glasses integer NOT NULL DEFAULT 0,
  UNIQUE (user_id, log_date)
);

CREATE TABLE IF NOT EXISTS daily_targets (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_calorie_target integer NOT NULL DEFAULT 2000,
  protein_target_g integer NOT NULL DEFAULT 120,
  carbs_target_g integer NOT NULL DEFAULT 220,
  fat_target_g integer NOT NULL DEFAULT 65,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE foods ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE diet_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE water_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_targets ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON foods TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON diet_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON water_logs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON daily_targets TO authenticated;
GRANT INSERT ON profiles TO authenticated;
GRANT SELECT, UPDATE ON profiles TO authenticated;

DROP POLICY IF EXISTS "foods_world_readable" ON foods;
CREATE POLICY "foods_world_readable" ON foods
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles
FOR SELECT TO authenticated
USING (auth.uid() = id OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles
FOR UPDATE TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id AND role = (SELECT role FROM profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "diet_logs_select" ON diet_logs;
CREATE POLICY "diet_logs_select" ON diet_logs
FOR SELECT TO authenticated
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "diet_logs_insert" ON diet_logs;
CREATE POLICY "diet_logs_insert" ON diet_logs
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "diet_logs_update" ON diet_logs;
CREATE POLICY "diet_logs_update" ON diet_logs
FOR UPDATE TO authenticated
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "diet_logs_delete" ON diet_logs;
CREATE POLICY "diet_logs_delete" ON diet_logs
FOR DELETE TO authenticated
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- water_logs upserts row on first glass of the day, so one grouped policy handles
-- INSERT (new day) and UPDATE (existing day) through ON CONFLICT.
DROP POLICY IF EXISTS "water_logs_crud" ON water_logs;
CREATE POLICY "water_logs_crud" ON water_logs
FOR ALL TO authenticated
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "daily_targets_select" ON daily_targets;
CREATE POLICY "daily_targets_select" ON daily_targets
FOR SELECT TO authenticated
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "daily_targets_insert" ON daily_targets;
CREATE POLICY "daily_targets_insert" ON daily_targets
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_targets_update" ON daily_targets;
CREATE POLICY "daily_targets_update" ON daily_targets
FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- ===== 20261218154628_seed_indian_foods.sql =====
/*
# Seed 40 common Indian foods with per-serving nutrition values

1. Data
- 40 rows in `foods` covering staples, proteins, dairy, snacks, and drinks with realistic
  per-serving calories and macros (roti, rice, dal, paneer, egg, chicken, curd, poha, upma,
  idli, dosa, banana, milk, oats, etc.).
2. Notes
- Idempotent: ON CONFLICT (name) DO UPDATE keeps names stable on rebuilds.
*/

INSERT INTO foods (name, serving_unit, calories, protein_g, carbs_g, fat_g) VALUES
  ('Roti (whole wheat)', '1 roti', 104, 3.4, 18.0, 1.8),
  ('Cooked White Rice', '1 bowl (150 g)', 195, 4.0, 44.0, 0.4),
  ('Brown Rice (cooked)', '1 bowl (150 g)', 165, 3.8, 34.0, 1.3),
  ('Toor Dal (cooked)', '1 bowl (150 g)', 174, 9.0, 27.0, 2.5),
  ('Moong Dal (cooked)', '1 bowl (150 g)', 152, 10.0, 22.0, 1.8),
  ('Chana Dal (cooked)', '1 bowl (150 g)', 180, 9.5, 28.0, 2.8),
  ('Rajma (cooked)', '1 bowl (150 g)', 190, 10.0, 30.0, 2.5),
  ('Chole (cooked)', '1 bowl (150 g)', 210, 9.0, 32.0, 4.5),
  ('Paneer', '100 g', 265, 18.0, 3.5, 20.0),
  ('Tofu', '100 g', 145, 15.0, 3.0, 8.0),
  ('Egg (whole, boiled)', '1 egg', 78, 6.3, 0.6, 5.3),
  ('Egg White (boiled)', '1 white', 17, 3.6, 0.2, 0.1),
  ('Chicken Breast (cooked)', '100 g', 165, 31.0, 0.0, 3.6),
  ('Chicken Curry', '1 bowl (150 g)', 245, 20.0, 6.0, 15.0),
  ('Mutton Curry', '1 bowl (150 g)', 320, 22.0, 5.0, 23.0),
  ('Fish Curry', '1 bowl (150 g)', 210, 19.0, 5.0, 12.0),
  ('Fish (fried)', '2 pieces', 280, 22.0, 10.0, 17.0),
  ('Prawns (cooked)', '100 g', 99, 24.0, 0.2, 0.3),
  ('Curd (plain)', '1 cup (200 g)', 120, 8.0, 9.0, 5.0),
  ('Greek Yogurt', '1 cup (170 g)', 100, 17.0, 6.0, 0.7),
  ('Poha', '1 plate (150 g)', 205, 4.0, 42.0, 2.5),
  ('Upma', '1 plate (150 g)', 235, 5.5, 38.0, 7.0),
  ('Idli', '1 idli', 58, 2.0, 12.0, 0.3),
  ('Plain Dosa', '1 dosa', 133, 3.0, 22.0, 3.7),
  ('Masala Dosa', '1 dosa', 250, 4.5, 38.0, 8.5),
  ('Medu Vada', '1 vada', 130, 3.5, 14.0, 7.0),
  ('Sambar', '1 bowl (150 g)', 120, 5.0, 18.0, 3.0),
  ('Banana', '1 medium', 105, 1.3, 27.0, 0.4),
  ('Apple', '1 medium', 95, 0.5, 25.0, 0.3),
  ('Mango', '1 cup pieces', 100, 1.4, 25.0, 0.6),
  ('Whole Milk', '1 glass (250 ml)', 150, 8.0, 12.0, 8.0),
  ('Toned Milk', '1 glass (250 ml)', 120, 8.0, 12.0, 5.0),
  ('Oats (dry, rolled)', '40 g', 152, 5.3, 27.0, 2.6),
  ('Dalia (cooked)', '1 bowl (150 g)', 130, 4.5, 25.0, 1.0),
  ('Bread (white)', '2 slices', 140, 4.0, 26.0, 1.8),
  ('Peanut Butter', '1 tbsp', 94, 4.0, 3.0, 8.0),
  ('Almonds', '10 pieces', 70, 2.5, 2.5, 6.0),
  ('Walnuts', '5 halves', 65, 1.5, 1.4, 6.5),
  ('Chai (with sugar)', '1 cup', 60, 2.0, 8.0, 2.0),
  ('Filter Coffee (with milk)', '1 cup', 45, 2.0, 5.0, 1.5)
ON CONFLICT (name) DO UPDATE SET
  serving_unit = EXCLUDED.serving_unit,
  calories = EXCLUDED.calories,
  protein_g = EXCLUDED.protein_g,
  carbs_g = EXCLUDED.carbs_g,
  fat_g = EXCLUDED.fat_g;

-- ===== 20261218155130_create_progress_tracking.sql =====
/*
# Add progress tracking table and private photo storage

1. New Tables
- `progress_entries`: one body-metrics entry per date.
  - `id` (uuid, PK), `user_id` (uuid, defaults to authenticated user, FK to auth.users)
  - `entry_date` (date, not null)
  - `weight_kg`, `chest_cm`, `waist_cm`, `hips_cm`, `arms_cm`, `thighs_cm`, `body_fat_percent`
    (numeric, nullable — every metric is optional)
  - `notes` (text), `photo_front_url`, `photo_side_url`, `photo_back_url` (text, storage paths)
  - `created_at` (timestamptz)
  - UNIQUE (user_id, entry_date)
2. Storage
- Private bucket `progress-photos`. Customers may upload/list/delete only inside their own
  `user_id` folder; admins (profiles.role = 'admin') full access.
3. Security
- Enable RLS on `progress_entries`.
- Grants: full CRUD on progress_entries to authenticated.
- Policies: owner-only CRUD, admins (profiles.role = 'admin') full access — same pattern as diet_logs.
- Storage policies: scoped to the user's own folder via (storage.foldername(name))[1] = auth.uid().
*/

CREATE TABLE IF NOT EXISTS progress_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_date date NOT NULL,
  weight_kg numeric,
  chest_cm numeric,
  waist_cm numeric,
  hips_cm numeric,
  arms_cm numeric,
  thighs_cm numeric,
  body_fat_percent numeric,
  notes text,
  photo_front_url text,
  photo_side_url text,
  photo_back_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, entry_date)
);

ALTER TABLE progress_entries ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON progress_entries TO authenticated;

DROP POLICY IF EXISTS "progress_select" ON progress_entries;
CREATE POLICY "progress_select" ON progress_entries
FOR SELECT TO authenticated
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "progress_insert" ON progress_entries;
CREATE POLICY "progress_insert" ON progress_entries
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "progress_update" ON progress_entries;
CREATE POLICY "progress_update" ON progress_entries
FOR UPDATE TO authenticated
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "progress_delete" ON progress_entries;
CREATE POLICY "progress_delete" ON progress_entries
FOR DELETE TO authenticated
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

INSERT INTO storage.buckets (id, name, public)
VALUES ('progress-photos', 'progress-photos', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "progress_photos_insert_own_folder" ON storage.objects;
CREATE POLICY "progress_photos_insert_own_folder" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'progress-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "progress_photos_select_own_folder" ON storage.objects;
CREATE POLICY "progress_photos_select_own_folder" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'progress-photos'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  )
);

DROP POLICY IF EXISTS "progress_photos_delete_own_folder" ON storage.objects;
CREATE POLICY "progress_photos_delete_own_folder" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'progress-photos'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  )
);

DROP POLICY IF EXISTS "progress_photos_update_own_folder" ON storage.objects;
CREATE POLICY "progress_photos_update_own_folder" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'progress-photos' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'progress-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ===== 20261219043435_create_video_library_and_plans.sql =====
/*
# Add members-only video library and trainer-uploaded plans

1. New Tables
- `video_categories`: library sections.
  - `id` (identity PK), `name`, `description`, `sort_order`
- `videos`: members-only videos.
  - `id`, `category_id` (FK to video_categories), `title`, `description`,
    `video_url` (YouTube/Vimeo/Drive link), `thumbnail_url`, `duration` (seconds),
    `sort_order`, `created_at`
- `customer_categories`: access control. A customer row grants that customer access to a category.
  - `user_id` (FK auth.users), `category_id` (FK video_categories), PRIMARY KEY (user_id, category_id)
- `plans`: trainer-uploaded plan files per customer.
  - `id`, `user_id` (defaults to authenticated user), `type` ('diet' | 'workout'),
    `title`, `file_url`, `created_at`
2. Seed Data
- 5 video categories: Weight Loss, Muscle Gain, Home Workout, Beginner, Yoga & Mobility.
3. Security
- Enable RLS on all new tables.
- Grants: video_categories readable by all signed-in users; videos/customer_categories/plans full CRUD
  for authenticated; customers read only videos whose category they are assigned via customer_categories.
- Policies:
  - video_categories: world-readable reference data.
  - videos: SELECT only for customers with an assignment; full access for admins.
  - customer_categories: read own; admin full.
  - plans: owner-only CRUD, admins full — same pattern as diet_logs.
- plans_file storage bucket: private, per-user folder, same pattern as progress-photos.
  file_url stores the storage path; page fetches signed URLs.
*/

CREATE TABLE IF NOT EXISTS video_categories (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE,
  description text,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id bigint NOT NULL REFERENCES video_categories(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  video_url text NOT NULL,
  thumbnail_url text,
  duration integer,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS customer_categories (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id bigint NOT NULL REFERENCES video_categories(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, category_id)
);

CREATE TABLE IF NOT EXISTS plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('diet', 'workout')),
  title text NOT NULL,
  file_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE video_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON video_categories TO anon, authenticated;
GRANT SELECT ON videos TO authenticated;
GRANT SELECT ON customer_categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON plans TO authenticated;

DROP POLICY IF EXISTS "video_categories_world_readable" ON video_categories;
CREATE POLICY "video_categories_world_readable" ON video_categories
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "videos_select_assigned_or_admin" ON videos;
CREATE POLICY "videos_select_assigned_or_admin" ON videos
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM customer_categories cc
    WHERE cc.category_id = videos.category_id AND cc.user_id = auth.uid()
  )
  OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

DROP POLICY IF EXISTS "customer_categories_select_own" ON customer_categories;
CREATE POLICY "customer_categories_select_own" ON customer_categories
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "customer_categories_admin_insert" ON customer_categories;
CREATE POLICY "customer_categories_admin_insert" ON customer_categories
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "customer_categories_admin_delete" ON customer_categories;
CREATE POLICY "customer_categories_admin_delete" ON customer_categories
FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "plans_select" ON plans;
CREATE POLICY "plans_select" ON plans
FOR SELECT TO authenticated
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "plans_insert" ON plans;
CREATE POLICY "plans_insert" ON plans
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "plans_update" ON plans;
CREATE POLICY "plans_update" ON plans
FOR UPDATE TO authenticated
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "plans_delete" ON plans;
CREATE POLICY "plans_delete" ON plans
FOR DELETE TO authenticated
USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

INSERT INTO video_categories (name, description, sort_order) VALUES
  ('Weight Loss', 'Fat-burning workouts and cardio sessions', 1),
  ('Muscle Gain', 'Strength and hypertrophy training', 2),
  ('Home Workout', 'No-equipment sessions you can do anywhere', 3),
  ('Beginner', 'Foundations, form basics, and starter routines', 4),
  ('Yoga & Mobility', 'Stretching, recovery, and mobility flows', 5)
ON CONFLICT (name) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('plans-file', 'plans-file', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "plans_file_insert_own_folder" ON storage.objects;
CREATE POLICY "plans_file_insert_own_folder" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'plans-file' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "plans_file_select_own_folder" ON storage.objects;
CREATE POLICY "plans_file_select_own_folder" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'plans-file'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  )
);

DROP POLICY IF EXISTS "plans_file_delete_own_folder" ON storage.objects;
CREATE POLICY "plans_file_delete_own_folder" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'plans-file'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  )
);

DROP POLICY IF EXISTS "plans_file_update_own_folder" ON storage.objects;
CREATE POLICY "plans_file_update_own_folder" ON storage.objects
FOR UPDATE TO authenticated
USING (bucket_id = 'plans-file' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'plans-file' AND (storage.foldername(name))[1] = auth.uid()::text);

-- ===== 20261219043649_admin_panel_foundations.sql =====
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

-- ===== 20261219044308_admin_plans_upload_policy.sql =====
/*
# Allow admins to upload plan files into customer folders

1. Modified Security
- storage.objects policies on the `plans-file` bucket: the INSERT and UPDATE policies previously
  only allowed uploads into the signer's own folder. The admin panel uploads plan PDFs into the
  customer's folder, so both policies now also allow admins (profiles.role = 'admin').
- SELECT/DELETE policies already included the admin branch; unchanged.
*/

DROP POLICY IF EXISTS "plans_file_insert_own_folder" ON storage.objects;
CREATE POLICY "plans_file_insert_own_folder" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'plans-file'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  )
);

DROP POLICY IF EXISTS "plans_file_update_own_folder" ON storage.objects;
CREATE POLICY "plans_file_update_own_folder" ON storage.objects
FOR UPDATE TO authenticated
USING (
  bucket_id = 'plans-file'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  )
)
WITH CHECK (
  bucket_id = 'plans-file'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  )
);

-- ===== 20261220073052_create_content_management.sql =====
/*
# Content management: testimonials, transformations, site_settings

1. New Tables
- `testimonials`: admin-managed public testimonials.
  - id, name, result, text, rating (1-5, default 5), photo_url, video_url (YouTube URL),
    is_published (boolean, default true), sort_order, created_at
- `transformations`: before/after pairs.
  - id, before_url, after_url, caption, is_published (default true), sort_order, created_at
- `site_settings`: single-row key/value-free settings table (one row, id=1).
  - youtube_url, instagram_url, whatsapp_number, phone, email, city,
    price_gym, price_home, price_online (integer rupees)
2. Seed
- site_settings row created; testimonials/transformations seeded from the current siteContent.ts
  placeholders so the public site looks identical on first deploy.
3. Security
- RLS on all three. Public (anon + authenticated) can SELECT published testimonials and
  transformations plus the settings row (public marketing data: phone/email/social are meant
  to be public). Full CRUD for admins only.
- Grants: SELECT for anon,authenticated on all three; INSERT/UPDATE/DELETE for authenticated
  (RLS restricts writes to admins anyway; column grants are table-level here since admin-only).
*/

CREATE TABLE IF NOT EXISTS testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  result text,
  text text NOT NULL,
  rating integer NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  photo_url text,
  video_url text,
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS transformations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  before_url text NOT NULL,
  after_url text NOT NULL,
  caption text,
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS site_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  youtube_url text,
  instagram_url text,
  whatsapp_number text,
  phone text,
  email text,
  city text,
  price_gym integer,
  price_home integer,
  price_online integer
);

ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE transformations ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON testimonials TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON testimonials TO authenticated;
GRANT SELECT ON transformations TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON transformations TO authenticated;
GRANT SELECT ON site_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON site_settings TO authenticated;

DROP POLICY IF EXISTS "testimonials_public_read" ON testimonials;
CREATE POLICY "testimonials_public_read" ON testimonials
FOR SELECT TO anon, authenticated
USING (is_published = true OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "testimonials_admin_write" ON testimonials;
CREATE POLICY "testimonials_admin_write" ON testimonials
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "testimonials_admin_update" ON testimonials;
CREATE POLICY "testimonials_admin_update" ON testimonials
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "testimonials_admin_delete" ON testimonials;
CREATE POLICY "testimonials_admin_delete" ON testimonials
FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "transformations_public_read" ON transformations;
CREATE POLICY "transformations_public_read" ON transformations
FOR SELECT TO anon, authenticated
USING (is_published = true OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "transformations_admin_write" ON transformations;
CREATE POLICY "transformations_admin_write" ON transformations
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "transformations_admin_update" ON transformations;
CREATE POLICY "transformations_admin_update" ON transformations
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "transformations_admin_delete" ON transformations;
CREATE POLICY "transformations_admin_delete" ON transformations
FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Single settings row: world-readable, admin-writable.
DROP POLICY IF EXISTS "site_settings_public_read" ON site_settings;
CREATE POLICY "site_settings_public_read" ON site_settings
FOR SELECT TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "site_settings_admin_write" ON site_settings;
CREATE POLICY "site_settings_admin_write" ON site_settings
FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "site_settings_admin_update" ON site_settings;
CREATE POLICY "site_settings_admin_update" ON site_settings
FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'))
WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "site_settings_admin_delete" ON site_settings;
CREATE POLICY "site_settings_admin_delete" ON site_settings
FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

INSERT INTO site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- ===== 20261220073109_seed_content_tables.sql =====
/*
# Seed testimonials and transformations from current placeholders

1. Data
- 4 testimonials + 1 video testimonial, and 3 transformation pairs, matching the current
  siteContent.ts placeholder content so the public site renders identically.
2. Notes
- Idempotent: only inserts if the table is empty (ON CONFLICT not available without a unique
  key on text, so guarded by a count check via WHERE NOT EXISTS on a name probe).
*/

INSERT INTO testimonials (name, result, text, rating, video_url, sort_order)
SELECT * FROM (VALUES
  ('Priya S.', 'Lost 8 kg',
   'I''d tried every app and diet. The accountability made the difference — I actually stuck with it this time and the results speak for themselves.',
   5::int, NULL::text, 1::int),
  ('Rahul M.', 'Added 12 kg to bench press',
   'The home training sessions fit perfectly around my work schedule. Every session is planned, every week I''m stronger. Worth every rupee.',
   5, NULL, 2),
  ('Anita K.', 'Ran her first 10K',
   'Online coaching sounded too good to be true, but the form-check videos and daily check-ins kept me on track better than any gym membership ever did.',
   5, NULL, 3),
  ('Vikram T.', 'Lost 6 kg',
   'Great structured program. The nutrition guidance was simple and realistic — no crazy diets, just habits I can keep. Months in and still going.',
   4, NULL, 4),
  ('Arjun', '6-month transformation',
   'The best decision I made for my health. The structure and support are on another level.',
   5, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 5)
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM testimonials WHERE name = 'Priya S.');

INSERT INTO transformations (before_url, after_url, caption, sort_order)
SELECT * FROM (VALUES
  ('https://images.pexels.com/photos/4162553/pexels-photo-4162553.jpeg?auto=compress&cs=tinysrgb&h=800&w=600',
   'https://images.pexels.com/photos/17210041/pexels-photo-17210041.jpeg?auto=compress&cs=tinysrgb&h=800&w=600',
   '12-week cut', 1),
  ('https://images.pexels.com/photos/1552104/pexels-photo-1552104.jpeg?auto=compress&cs=tinysrgb&h=800&w=600',
   'https://images.pexels.com/photos/1552106/pexels-photo-1552106.jpeg?auto=compress&cs=tinysrgb&h=800&w=600',
   'Strength build', 2),
  ('https://images.pexels.com/photos/34791493/pexels-photo-34791493.jpeg?auto=compress&cs=tinysrgb&h=800&w=600',
   'https://images.pexels.com/photos/34791487/pexels-photo-34791487.jpeg?auto=compress&cs=tinysrgb&h=800&w=600',
   'Consistency win', 3)
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM transformations WHERE caption = '12-week cut');

-- ===== 20261220220000_fix_security_and_permissions.sql =====
/*
# Security and permission fixes

1. profiles: policies no longer query profiles from inside a profiles policy (infinite recursion).
2. profiles are created by a trigger on auth.users, always as 'customer'. The app cannot insert them,
   so nobody can sign themselves up as an admin.
3. Customers may edit only their own name and phone. Plan, targets, role and email are admin-only.
4. Admins can update any profile and manage videos, video categories and foods.
5. Deactivated customers lose access to member data.
6. Public testimonials/transformations no longer need read access to profiles.

To make the first admin, sign up on the website and then run in the SQL editor:
  UPDATE public.profiles SET role = 'admin' WHERE email = 'you@example.com';
*/

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email text;

-- Helpers run as the table owner, so they do not re-enter row level security.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
$$ SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin') $$;

CREATE OR REPLACE FUNCTION public.is_active_member()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
$$ SELECT EXISTS (
     SELECT 1 FROM public.profiles
     WHERE id = auth.uid() AND (role = 'admin' OR plan_status <> 'deactivated')
   ) $$;

GRANT EXECUTE ON FUNCTION public.is_admin(), public.is_active_member() TO anon, authenticated, service_role;

-- Profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, role, full_name, email)
  VALUES (NEW.id, 'customer', NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''), NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO public.profiles (id, role, full_name, email)
SELECT id, 'customer', NULLIF(raw_user_meta_data ->> 'full_name', ''), email FROM auth.users
ON CONFLICT (id) DO NOTHING;

UPDATE public.profiles p SET email = u.email, full_name = COALESCE(p.full_name, p.name)
FROM auth.users u WHERE u.id = p.id;

-- Profile access
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles
FOR SELECT TO authenticated USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
FOR UPDATE TO authenticated
USING (auth.uid() = id OR public.is_admin())
WITH CHECK (auth.uid() = id OR public.is_admin());

REVOKE INSERT, DELETE ON public.profiles FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.protect_profile_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  -- auth.uid() is null for the service role and the SQL editor.
  IF auth.uid() IS NOT NULL AND NOT public.is_admin()
     AND (to_jsonb(NEW) - 'full_name' - 'phone' - 'name')
         IS DISTINCT FROM (to_jsonb(OLD) - 'full_name' - 'phone' - 'name')
  THEN
    RAISE EXCEPTION 'Only an admin can change these profile fields' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS protect_profile_fields ON public.profiles;
CREATE TRIGGER protect_profile_fields BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_fields();

-- Admin management of the video library and food list
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['videos', 'video_categories', 'foods'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_admin_insert', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (public.is_admin())', t || '_admin_insert', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_admin_update', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())', t || '_admin_update', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_admin_delete', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (public.is_admin())', t || '_admin_delete', t);
  END LOOP;
END $$;

GRANT INSERT, DELETE ON public.customer_categories TO authenticated;

-- Deleting a food must not be blocked by old diet entries (they keep their own name and macros).
ALTER TABLE public.diet_logs DROP CONSTRAINT IF EXISTS diet_logs_food_id_fkey;
ALTER TABLE public.diet_logs ADD CONSTRAINT diet_logs_food_id_fkey
  FOREIGN KEY (food_id) REFERENCES public.foods(id) ON DELETE SET NULL;

-- Deactivated customers: restrictive policies apply on top of the existing ones.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['diet_logs', 'water_logs', 'daily_targets', 'progress_entries',
                           'plans', 'videos', 'customer_categories', 'feedback'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_active_only', t);
    EXECUTE format('CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.is_active_member()) WITH CHECK (public.is_active_member())', t || '_active_only', t);
  END LOOP;
END $$;

-- Public content must be readable by visitors who have no access to profiles.
DROP POLICY IF EXISTS "testimonials_public_read" ON public.testimonials;
CREATE POLICY "testimonials_public_read" ON public.testimonials
FOR SELECT TO anon, authenticated USING (is_published OR public.is_admin());

DROP POLICY IF EXISTS "transformations_public_read" ON public.transformations;
CREATE POLICY "transformations_public_read" ON public.transformations
FOR SELECT TO anon, authenticated USING (is_published OR public.is_admin());

-- Edge functions use the service role.
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;

