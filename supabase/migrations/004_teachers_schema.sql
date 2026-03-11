-- ============================================================
-- Migration 004: Teachers Table & Schema Refactoring
-- School Dashboard — PostgreSQL / Supabase
-- ============================================================

-- 1. Create a dedicated teachers table
CREATE TABLE IF NOT EXISTS public.teachers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id    UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  department    TEXT,
  bio           TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;

-- 2. Migrate existing teacher data
INSERT INTO public.teachers (profile_id)
SELECT id FROM public.profiles
WHERE role = 'teacher'
ON CONFLICT (profile_id) DO NOTHING;

-- 3. Handle dependencies for column update
-- Drop dependent objects first
DROP VIEW IF EXISTS public.analytics;
DROP POLICY IF EXISTS "classrooms: select" ON public.classrooms;

-- 4. Update classrooms to reference teachers instead of profiles
ALTER TABLE public.classrooms ADD COLUMN temp_teacher_id UUID;

UPDATE public.classrooms c
SET temp_teacher_id = t.id
FROM public.teachers t
WHERE c.teacher_id = t.profile_id;

-- Drop old FK and column, then rename and set new FK
ALTER TABLE public.classrooms DROP CONSTRAINT IF EXISTS classrooms_teacher_id_fkey;
ALTER TABLE public.classrooms DROP COLUMN teacher_id;
ALTER TABLE public.classrooms RENAME COLUMN temp_teacher_id TO teacher_id;
ALTER TABLE public.classrooms ALTER COLUMN teacher_id SET NOT NULL;
ALTER TABLE public.classrooms ADD CONSTRAINT classrooms_teacher_id_fkey 
  FOREIGN KEY (teacher_id) REFERENCES public.teachers(id) ON DELETE RESTRICT;

-- 5. Recreate dependent objects
-- Recreate the policy
CREATE POLICY "classrooms: select"
  ON public.classrooms
  FOR SELECT
  USING (
    public.is_admin()
    OR teacher_id IN (SELECT id FROM public.teachers WHERE profile_id = auth.uid())
    OR id IN (
      SELECT classroom_id
      FROM public.students
      WHERE profile_id = auth.uid()
    )
  );

-- Recreate the view
CREATE OR REPLACE VIEW public.analytics AS
SELECT
  cl.id                                   AS classroom_id,
  cl.name                                 AS classroom_name,
  cl.teacher_id,
  p.full_name                             AS teacher_name,
  COUNT(DISTINCT s.id)                    AS student_count,
  COUNT(DISTINCT g.id)                    AS grade_count,
  ROUND(AVG(g.score), 2)                  AS avg_score,
  ROUND(MAX(g.score), 2)                  AS max_score,
  ROUND(MIN(g.score), 2)                  AS min_score
FROM public.classrooms cl
INNER JOIN public.teachers t ON cl.teacher_id = t.id
LEFT JOIN public.profiles  p ON p.id = t.profile_id
LEFT JOIN public.students  s ON s.classroom_id = cl.id
LEFT JOIN public.grades    g ON g.student_id   = s.id
GROUP BY cl.id, cl.name, cl.teacher_id, p.full_name;

-- Grant usage so the view is queryable by authenticated users
GRANT SELECT ON public.analytics TO authenticated;

-- 6. RLS Policies for teachers
CREATE POLICY "teachers: select"
  ON public.teachers
  FOR SELECT
  USING (
    public.is_admin()
    OR profile_id = auth.uid()
    OR id IN (
      SELECT teacher_id 
      FROM public.classrooms
      WHERE id IN (
        SELECT classroom_id
        FROM public.students
        WHERE profile_id = auth.uid()
      )
    )
  );

CREATE POLICY "teachers: admin only insert" ON public.teachers FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "teachers: admin only update" ON public.teachers FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "teachers: admin only delete" ON public.teachers FOR DELETE USING (public.is_admin());

-- 7. Trigger for teachers updated_at
CREATE TRIGGER trg_teachers_updated_at
  BEFORE UPDATE ON public.teachers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.teachers TO authenticated;
