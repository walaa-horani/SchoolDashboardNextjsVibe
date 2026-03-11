-- ============================================================
-- Migration 007: Student Personal Schedules
-- School Dashboard — PostgreSQL / Supabase
-- ============================================================

CREATE TABLE IF NOT EXISTS public.student_schedules (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id    UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT,
  scheduled_at  TIMESTAMPTZ NOT NULL,
  color         TEXT DEFAULT 'neon-cyan',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for efficient querying by student
CREATE INDEX idx_student_schedules_student_id ON public.student_schedules(student_id);
CREATE INDEX idx_student_schedules_scheduled_at ON public.student_schedules(scheduled_at);

-- Trigger for updated_at
CREATE TRIGGER trg_student_schedules_updated_at
  BEFORE UPDATE ON public.student_schedules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- RLS Policies
ALTER TABLE public.student_schedules ENABLE ROW LEVEL SECURITY;

-- Allow admins to see/manage all, otherwise allow student to see/manage theirs
CREATE POLICY "student_schedules: select"
  ON public.student_schedules
  FOR SELECT
  USING (
    public.is_admin()
    OR student_id IN (SELECT id FROM public.students WHERE profile_id = auth.uid())
  );

CREATE POLICY "student_schedules: insert"
  ON public.student_schedules
  FOR INSERT
  WITH CHECK (
    student_id IN (SELECT id FROM public.students WHERE profile_id = auth.uid())
  );

CREATE POLICY "student_schedules: update"
  ON public.student_schedules
  FOR UPDATE
  USING (
    student_id IN (SELECT id FROM public.students WHERE profile_id = auth.uid())
  )
  WITH CHECK (
    student_id IN (SELECT id FROM public.students WHERE profile_id = auth.uid())
  );

CREATE POLICY "student_schedules: delete"
  ON public.student_schedules
  FOR DELETE
  USING (
    student_id IN (SELECT id FROM public.students WHERE profile_id = auth.uid())
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_schedules TO authenticated;
