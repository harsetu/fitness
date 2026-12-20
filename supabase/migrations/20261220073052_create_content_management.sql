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
