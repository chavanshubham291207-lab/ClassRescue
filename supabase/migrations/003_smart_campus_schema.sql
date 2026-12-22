-- ClassRescue Smart Campus Management Platform Migration
-- Adds Attendance Intelligence, Smart Room Bookings, and AI Grievance Management

-- 1. Attendance Records
CREATE TABLE IF NOT EXISTS public.attendance_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  class_name TEXT NOT NULL,
  subject TEXT NOT NULL,
  attended_lectures INTEGER NOT NULL DEFAULT 0 CHECK (attended_lectures >= 0),
  total_lectures INTEGER NOT NULL DEFAULT 0 CHECK (total_lectures >= 0),
  remaining_lectures INTEGER NOT NULL DEFAULT 10 CHECK (remaining_lectures >= 0),
  threshold_pct INTEGER NOT NULL DEFAULT 75 CHECK (threshold_pct BETWEEN 50 AND 100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read attendance" ON public.attendance_records
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage attendance" ON public.attendance_records
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 2. Smart Room & Lab Bookings
CREATE TABLE IF NOT EXISTS public.room_bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  room_name TEXT NOT NULL,
  room_type TEXT NOT NULL CHECK (room_type IN ('classroom', 'laboratory')),
  requested_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  requester_name TEXT NOT NULL,
  purpose TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  booking_date DATE NOT NULL DEFAULT CURRENT_DATE,
  attendees_count INTEGER NOT NULL DEFAULT 30 CHECK (attendees_count > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.room_bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read bookings" ON public.room_bookings
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can create bookings" ON public.room_bookings
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update bookings" ON public.room_bookings
  FOR UPDATE TO authenticated USING (true);

-- 3. AI Grievance Management
CREATE TABLE IF NOT EXISTS public.grievances (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  attachment_url TEXT,
  category TEXT NOT NULL DEFAULT 'General',
  urgency TEXT NOT NULL DEFAULT 'Medium' CHECK (urgency IN ('Low', 'Medium', 'High', 'Critical')),
  assigned_department TEXT NOT NULL DEFAULT 'Academic Affairs',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved')),
  admin_response TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.grievances ENABLE ROW LEVEL SECURITY;

-- Students can only view their own private complaints; coordinators/admins can view all
CREATE POLICY "Students view own grievances" ON public.grievances
  FOR SELECT TO authenticated USING (
    auth.uid() = student_id OR
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('coordinator', 'admin'))
  );
CREATE POLICY "Students insert own grievances" ON public.grievances
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = student_id);
CREATE POLICY "Admins update grievances" ON public.grievances
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('coordinator', 'admin'))
  );
