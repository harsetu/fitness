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
