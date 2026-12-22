-- Link teachers to authenticated Supabase users and enforce role-based timetable RLS

ALTER TABLE public.teachers
  ADD COLUMN IF NOT EXISTS user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check CHECK (role IN ('coordinator', 'admin', 'faculty', 'student'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS division TEXT;

-- Tighten timetable write policy so only coordinator/admin can directly modify timetable
DROP POLICY IF EXISTS "Authenticated users can manage timetable" ON public.timetable;

CREATE POLICY "Coordinators and admins can manage timetable" ON public.timetable
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('coordinator', 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('coordinator', 'admin')
    )
  );
