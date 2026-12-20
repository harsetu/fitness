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
