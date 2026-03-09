-- ============================================================
-- Migration 001: Core Schema
-- School Dashboard — PostgreSQL / Supabase
-- ============================================================

-- ----------------------------------------------------------------
-- 1. ROLE ENUM
-- ----------------------------------------------------------------
CREATE TYPE public.user_role AS ENUM ('admin', 'teacher', 'student');

-- ----------------------------------------------------------------
-- 2. PROFILES TABLE
--    One row per authenticated user (mirrors auth.users).
--    id = auth.uid() so RLS policies can use it directly.
-- ----------------------------------------------------------------
CREATE TABLE public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name   TEXT NOT NULL DEFAULT '',
  email       TEXT NOT NULL DEFAULT '',
  role        public.user_role NOT NULL DEFAULT 'student',
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_role ON public.profiles(role);

-- ----------------------------------------------------------------
-- 3. CLASSROOMS TABLE
--    Each classroom is assigned to exactly one teacher.
-- ----------------------------------------------------------------
CREATE TABLE public.classrooms (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  teacher_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_classrooms_teacher_id ON public.classrooms(teacher_id);

-- ----------------------------------------------------------------
-- 4. STUDENTS TABLE
--    Links a user profile (with role='student') to a classroom.
--    profile_id is UNIQUE: one student profile → one student record.
-- ----------------------------------------------------------------
CREATE TABLE public.students (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id    UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  classroom_id  UUID NOT NULL REFERENCES public.classrooms(id) ON DELETE RESTRICT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_students_classroom_id ON public.students(classroom_id);
CREATE INDEX idx_students_profile_id   ON public.students(profile_id);

-- ----------------------------------------------------------------
-- 5. LESSONS TABLE
--    A lesson belongs to one classroom (schedule per class).
-- ----------------------------------------------------------------
CREATE TABLE public.lessons (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title         TEXT NOT NULL,
  description   TEXT,
  classroom_id  UUID NOT NULL REFERENCES public.classrooms(id) ON DELETE CASCADE,
  scheduled_at  TIMESTAMPTZ NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_lessons_classroom_id  ON public.lessons(classroom_id);
CREATE INDEX idx_lessons_scheduled_at  ON public.lessons(scheduled_at);

-- ----------------------------------------------------------------
-- 6. GRADES TABLE
--    A grade ties one student to one lesson with a numeric score.
--    Unique constraint: one score per student per lesson.
-- ----------------------------------------------------------------
CREATE TABLE public.grades (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id  UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  lesson_id   UUID NOT NULL REFERENCES public.lessons(id)  ON DELETE CASCADE,
  score       NUMERIC(5, 2) NOT NULL CHECK (score >= 0 AND score <= 100),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, lesson_id)
);

CREATE INDEX idx_grades_student_id ON public.grades(student_id);
CREATE INDEX idx_grades_lesson_id  ON public.grades(lesson_id);

-- ----------------------------------------------------------------
-- 7. ANALYTICS VIEW
--    Aggregates per-classroom statistics for reporting.
--    Admin sees all rows; teacher RLS filters to their classroom.
-- ----------------------------------------------------------------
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
LEFT JOIN public.profiles  p ON p.id = cl.teacher_id
LEFT JOIN public.students  s ON s.classroom_id = cl.id
LEFT JOIN public.grades    g ON g.student_id   = s.id
GROUP BY cl.id, cl.name, cl.teacher_id, p.full_name;

-- ----------------------------------------------------------------
-- 8. UPDATED_AT TRIGGER (auto-update updated_at on every row change)
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_classrooms_updated_at
  BEFORE UPDATE ON public.classrooms
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_lessons_updated_at
  BEFORE UPDATE ON public.lessons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_grades_updated_at
  BEFORE UPDATE ON public.grades
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
