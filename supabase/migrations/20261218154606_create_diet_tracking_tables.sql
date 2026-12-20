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
