-- ============================================================
-- Migration 002: Auth Triggers & Database Functions
-- School Dashboard — PostgreSQL / Supabase
-- ============================================================

-- ----------------------------------------------------------------
-- 1. HANDLE_NEW_USER
--    Fires after every INSERT into auth.users (i.e. every sign-up).
--    Automatically creates a matching row in public.profiles.
--    Default role is 'student'; admin can promote later via set_user_role().
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER            -- runs with the privileges of the function owner (postgres)
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.email, ''),
    COALESCE(
      (NEW.raw_user_meta_data->>'role')::public.user_role,
      'student'::public.user_role
    )
  )
  ON CONFLICT (id) DO NOTHING;   -- idempotent: safe to re-run
  RETURN NEW;
END;
$$;

-- Attach trigger to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ----------------------------------------------------------------
-- 2. GET_USER_ROLE
--    Lightweight helper used inside RLS policies to avoid repeated
--    sub-queries. Returns the role of the currently authenticated user.
--    Returns NULL if the user is not in profiles (e.g. anon).
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE           -- result is stable within a transaction (good for RLS)
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.profiles
  WHERE id = auth.uid()
  LIMIT 1;
$$;


-- ----------------------------------------------------------------
-- 3. IS_ADMIN
--    Convenience boolean helper for RLS policies.
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id   = auth.uid()
      AND role = 'admin'
  );
$$;


-- ----------------------------------------------------------------
-- 4. IS_TEACHER
--    Convenience boolean helper for RLS policies.
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_teacher()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id   = auth.uid()
      AND role = 'teacher'
  );
$$;


-- ----------------------------------------------------------------
-- 5. GET_MY_CLASSROOM_ID
--    For a logged-in TEACHER: returns the classroom they own.
--    For use inside RLS policies on classrooms/students/lessons/grades.
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_my_classroom_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id
  FROM public.classrooms
  WHERE teacher_id = auth.uid()
  LIMIT 1;
$$;


-- ----------------------------------------------------------------
-- 6. GET_MY_STUDENT_ID
--    For a logged-in STUDENT: returns their students.id PK.
--    Used in RLS on grades table.
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_my_student_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id
  FROM public.students
  WHERE profile_id = auth.uid()
  LIMIT 1;
$$;


-- ----------------------------------------------------------------
-- 7. SET_USER_ROLE  (Admin-Only RPC)
--    Allows an admin to change any user's role.
--    Called from the frontend via supabase.rpc('set_user_role', {...}).
--    Raises an exception if the caller is not an admin.
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_user_role(
  target_user_id UUID,
  new_role        public.user_role
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Authorization check: only admins may call this function
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Permission denied: only admins can change roles'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.profiles
  SET    role = new_role
  WHERE  id   = target_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User % not found in profiles', target_user_id
      USING ERRCODE = 'P0002';
  END IF;
END;
$$;

-- Grant execute on the RPC functions to authenticated users
GRANT EXECUTE ON FUNCTION public.get_user_role()      TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin()           TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_teacher()         TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_classroom_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_student_id()  TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_user_role(UUID, public.user_role) TO authenticated;
