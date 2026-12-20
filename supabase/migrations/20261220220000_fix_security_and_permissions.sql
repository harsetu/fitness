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
