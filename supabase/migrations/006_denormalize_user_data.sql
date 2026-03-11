-- ============================================================
-- Migration 006: Denormalize Profile Data into Role Tables
-- School Dashboard — PostgreSQL / Supabase
-- ============================================================

-- 1. Add columns to teachers and students
ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS full_name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '';

ALTER TABLE public.students ADD COLUMN IF NOT EXISTS full_name TEXT NOT NULL DEFAULT '';
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '';

-- 2. Populate initial data
UPDATE public.teachers t
SET full_name = p.full_name,
    email = p.email
FROM public.profiles p
WHERE t.profile_id = p.id;

UPDATE public.students s
SET full_name = p.full_name,
    email = p.email
FROM public.profiles p
WHERE s.profile_id = p.id;

-- 3. Create synchronization trigger function
CREATE OR REPLACE FUNCTION public.sync_profile_to_role_tables()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update teachers table if it exists for this user
  UPDATE public.teachers
  SET full_name = NEW.full_name,
      email = NEW.email
  WHERE profile_id = NEW.id;

  -- Update students table if it exists for this user
  UPDATE public.students
  SET full_name = NEW.full_name,
      email = NEW.email
  WHERE profile_id = NEW.id;

  RETURN NEW;
END;
$$;

-- 4. Attach trigger to profiles table
DROP TRIGGER IF EXISTS trg_sync_profile_data ON public.profiles;
CREATE TRIGGER trg_sync_profile_data
  AFTER UPDATE OF full_name, email ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_profile_to_role_tables();

-- 5. Update handle_new_user to populate role tables directly too
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  assigned_role public.user_role;
  v_full_name TEXT;
  v_email TEXT;
BEGIN
  -- Extract metadata
  v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', '');
  v_email := COALESCE(NEW.email, '');
  assigned_role := COALESCE(
    (NEW.raw_user_meta_data->>'role')::public.user_role,
    'student'::public.user_role
  );

  -- Create profile
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (NEW.id, v_full_name, v_email, assigned_role)
  ON CONFLICT (id) DO UPDATE 
  SET full_name = EXCLUDED.full_name, email = EXCLUDED.email, role = EXCLUDED.role;

  -- If role is teacher, create teacher record with name/email
  IF assigned_role = 'teacher' THEN
    INSERT INTO public.teachers (profile_id, full_name, email)
    VALUES (NEW.id, v_full_name, v_email)
    ON CONFLICT (profile_id) DO UPDATE
    SET full_name = EXCLUDED.full_name, email = EXCLUDED.email;
  END IF;

  -- (Extension point: in our system, students are currently inserted manually via admin, 
  -- but we'll include it here for completeness if you ever add student signup)
  IF assigned_role = 'student' THEN
    -- If students table has the row, update it (it might not exist yet if they need classroom assignment)
    UPDATE public.students 
    SET full_name = v_full_name, email = v_email
    WHERE profile_id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;
