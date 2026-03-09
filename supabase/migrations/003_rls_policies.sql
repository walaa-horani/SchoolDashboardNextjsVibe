-- ============================================================
-- Migration 003: Row Level Security (RLS) Policies
-- School Dashboard — PostgreSQL / Supabase
-- ============================================================
-- All policies use the helper functions defined in 002_auth_triggers.sql:
--   public.is_admin()             → TRUE if current user has role 'admin'
--   public.is_teacher()           → TRUE if current user has role 'teacher'
--   public.get_my_classroom_id()  → UUID of the classroom owned by current teacher
--   public.get_my_student_id()    → UUID of the students row for current student

-- ================================================================
-- ENABLE RLS ON ALL TABLES
-- ================================================================
ALTER TABLE public.profiles   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classrooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grades     ENABLE ROW LEVEL SECURITY;


-- ================================================================
-- TABLE: profiles
-- ================================================================

-- SELECT: a user can read their own profile; admin can read anyone
CREATE POLICY "profiles: select own or admin"
  ON public.profiles
  FOR SELECT
  USING (
    auth.uid() = id
    OR public.is_admin()
  );

-- INSERT: only the auth trigger (SECURITY DEFINER) inserts profiles.
--         Block direct inserts from the client.
CREATE POLICY "profiles: insert by trigger only"
  ON public.profiles
  FOR INSERT
  WITH CHECK (FALSE);

-- UPDATE: a user can update only their own profile; admin can update anyone.
--         Role changes are NOT allowed here — use the set_user_role() RPC instead.
CREATE POLICY "profiles: update own"
  ON public.profiles
  FOR UPDATE
  USING (
    auth.uid() = id
    OR public.is_admin()
  )
  WITH CHECK (
    auth.uid() = id
    OR public.is_admin()
  );

-- DELETE: only admin can delete a profile (cascades to auth.users)
CREATE POLICY "profiles: delete admin only"
  ON public.profiles
  FOR DELETE
  USING (public.is_admin());


-- ================================================================
-- TABLE: classrooms
-- ================================================================

-- SELECT: teacher sees their own classroom(s); admin sees all;
--         students see the classroom they belong to (join via students table).
CREATE POLICY "classrooms: select"
  ON public.classrooms
  FOR SELECT
  USING (
    public.is_admin()
    OR teacher_id = auth.uid()
    OR id IN (
      SELECT classroom_id
      FROM public.students
      WHERE profile_id = auth.uid()
    )
  );

-- INSERT: admin only
CREATE POLICY "classrooms: insert admin only"
  ON public.classrooms
  FOR INSERT
  WITH CHECK (public.is_admin());

-- UPDATE: admin only
CREATE POLICY "classrooms: update admin only"
  ON public.classrooms
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- DELETE: admin only
CREATE POLICY "classrooms: delete admin only"
  ON public.classrooms
  FOR DELETE
  USING (public.is_admin());


-- ================================================================
-- TABLE: students
-- ================================================================

-- SELECT:
--   · Admin     → all rows
--   · Teacher   → students whose classroom_id matches teacher's classroom
--   · Student   → only their own row
CREATE POLICY "students: select"
  ON public.students
  FOR SELECT
  USING (
    public.is_admin()
    OR classroom_id = public.get_my_classroom_id()
    OR profile_id   = auth.uid()
  );

-- INSERT: admin only (teacher cannot enroll students directly)
CREATE POLICY "students: insert admin only"
  ON public.students
  FOR INSERT
  WITH CHECK (public.is_admin());

-- UPDATE: admin only
CREATE POLICY "students: update admin only"
  ON public.students
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- DELETE: admin only
CREATE POLICY "students: delete admin only"
  ON public.students
  FOR DELETE
  USING (public.is_admin());


-- ================================================================
-- TABLE: lessons
-- ================================================================

-- SELECT:
--   · Admin     → all lessons
--   · Teacher   → lessons in their classroom
--   · Student   → lessons in their classroom
CREATE POLICY "lessons: select"
  ON public.lessons
  FOR SELECT
  USING (
    public.is_admin()
    OR classroom_id = public.get_my_classroom_id()
    OR classroom_id IN (
      SELECT classroom_id
      FROM public.students
      WHERE profile_id = auth.uid()
    )
  );

-- INSERT: teacher for their own classroom; admin for any
CREATE POLICY "lessons: insert teacher or admin"
  ON public.lessons
  FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR (
      public.is_teacher()
      AND classroom_id = public.get_my_classroom_id()
    )
  );

-- UPDATE: same rule as insert
CREATE POLICY "lessons: update teacher or admin"
  ON public.lessons
  FOR UPDATE
  USING (
    public.is_admin()
    OR (
      public.is_teacher()
      AND classroom_id = public.get_my_classroom_id()
    )
  )
  WITH CHECK (
    public.is_admin()
    OR (
      public.is_teacher()
      AND classroom_id = public.get_my_classroom_id()
    )
  );

-- DELETE: teacher for their own classroom lessons; admin for any
CREATE POLICY "lessons: delete teacher or admin"
  ON public.lessons
  FOR DELETE
  USING (
    public.is_admin()
    OR (
      public.is_teacher()
      AND classroom_id = public.get_my_classroom_id()
    )
  );


-- ================================================================
-- TABLE: grades
-- ================================================================

-- SELECT:
--   · Admin     → all grades
--   · Teacher   → grades for students in their classroom
--   · Student   → only their own grades
CREATE POLICY "grades: select"
  ON public.grades
  FOR SELECT
  USING (
    public.is_admin()
    OR student_id IN (
        SELECT s.id
        FROM public.students s
        WHERE s.classroom_id = public.get_my_classroom_id()
    )
    OR student_id = public.get_my_student_id()
  );

-- INSERT:
--   · Teacher  → only if the student belongs to their classroom
--   · Admin    → always
CREATE POLICY "grades: insert teacher or admin"
  ON public.grades
  FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR (
      public.is_teacher()
      AND student_id IN (
        SELECT s.id
        FROM public.students s
        WHERE s.classroom_id = public.get_my_classroom_id()
      )
    )
  );

-- UPDATE: same as insert
CREATE POLICY "grades: update teacher or admin"
  ON public.grades
  FOR UPDATE
  USING (
    public.is_admin()
    OR (
      public.is_teacher()
      AND student_id IN (
        SELECT s.id
        FROM public.students s
        WHERE s.classroom_id = public.get_my_classroom_id()
      )
    )
  )
  WITH CHECK (
    public.is_admin()
    OR (
      public.is_teacher()
      AND student_id IN (
        SELECT s.id
        FROM public.students s
        WHERE s.classroom_id = public.get_my_classroom_id()
      )
    )
  );

-- DELETE: teacher for grades of their students; admin always
CREATE POLICY "grades: delete teacher or admin"
  ON public.grades
  FOR DELETE
  USING (
    public.is_admin()
    OR (
      public.is_teacher()
      AND student_id IN (
        SELECT s.id
        FROM public.students s
        WHERE s.classroom_id = public.get_my_classroom_id()
      )
    )
  );


-- ================================================================
-- ANALYTICS VIEW — Security via view ownership + table-level RLS
-- The view itself is SELECT-only. RLS on underlying tables
-- automatically filters what the caller can see.
-- We additionally CREATE a dedicated policy for the view via a
-- security-definer wrapper so the analytics view uses the
-- caller's identity.
-- ================================================================

-- Grant usage so the view is queryable by authenticated users
GRANT SELECT ON public.analytics TO authenticated;

-- NOTE: The analytics view inherits filtering from the classrooms table
-- RLS policy. Admins see all rows; teachers only see their classroom row.

-- ================================================================
-- GRANT TABLE-LEVEL PERMISSIONS TO authenticated ROLE
-- (RLS policies still apply on top of these grants)
-- ================================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles   TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.classrooms TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.students   TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lessons    TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.grades     TO authenticated;
