-- Division-wise Student Attendance Management System Migration
-- Uses auth.uid() / auth.users directly (no dependency on public.profiles)

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  roll_number TEXT NOT NULL UNIQUE,
  rbt_number TEXT NOT NULL UNIQUE,
  division TEXT NOT NULL CHECK (division IN ('A', 'B', 'C')),
  parent_contact TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_students_division ON public.students(division);

CREATE TABLE IF NOT EXISTS public.student_attendance (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  division TEXT NOT NULL CHECK (division IN ('A', 'B', 'C')),
  subject TEXT NOT NULL,
  attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL CHECK (status IN ('Present', 'Absent')),
  marked_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  marked_by_name TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, subject, attendance_date)
);

CREATE TABLE IF NOT EXISTS public.attendance_audit (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attendance_id UUID REFERENCES public.student_attendance(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  old_status TEXT,
  new_status TEXT NOT NULL,
  modified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  modified_by_name TEXT NOT NULL,
  modified_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_audit ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Role-based student access" ON public.students;
CREATE POLICY "Role-based student access" ON public.students
  FOR SELECT TO authenticated USING (
    auth.uid() = user_id OR
    COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'coordinator') IN ('coordinator', 'admin', 'faculty')
  );

DROP POLICY IF EXISTS "Admins manage students" ON public.students;
CREATE POLICY "Admins manage students" ON public.students
  FOR ALL TO authenticated USING (
    COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'coordinator') IN ('coordinator', 'admin')
  ) WITH CHECK (
    COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'coordinator') IN ('coordinator', 'admin')
  );

DROP POLICY IF EXISTS "Authenticated read attendance" ON public.student_attendance;
CREATE POLICY "Authenticated read attendance" ON public.student_attendance
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.students s
      WHERE s.id = student_id AND (
        s.user_id = auth.uid() OR
        COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'coordinator') IN ('coordinator', 'admin', 'faculty')
      )
    )
  );

DROP POLICY IF EXISTS "Faculty and admins mark attendance" ON public.student_attendance;
CREATE POLICY "Faculty and admins mark attendance" ON public.student_attendance
  FOR ALL TO authenticated USING (
    COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'coordinator') IN ('coordinator', 'admin', 'faculty')
  ) WITH CHECK (
    COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'coordinator') IN ('coordinator', 'admin', 'faculty')
  );

DROP POLICY IF EXISTS "Faculty and admins read audit" ON public.attendance_audit;
CREATE POLICY "Faculty and admins read audit" ON public.attendance_audit
  FOR SELECT TO authenticated USING (
    COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'coordinator') IN ('coordinator', 'admin', 'faculty')
  );

DROP POLICY IF EXISTS "Faculty and admins insert audit" ON public.attendance_audit;
CREATE POLICY "Faculty and admins insert audit" ON public.attendance_audit
  FOR INSERT TO authenticated WITH CHECK (
    COALESCE(auth.jwt() -> 'user_metadata' ->> 'role', 'coordinator') IN ('coordinator', 'admin', 'faculty')
  );

NOTIFY pgrst, 'reload schema';
