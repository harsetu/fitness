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
