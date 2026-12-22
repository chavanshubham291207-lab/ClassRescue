-- ClassRescue Database Schema & RLS Policies
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Profiles (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'coordinator' CHECK (role IN ('coordinator', 'admin')),
  department TEXT DEFAULT 'Computer Science & Engineering',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Teachers
CREATE TABLE IF NOT EXISTS public.teachers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  subjects TEXT[] NOT NULL DEFAULT '{}',
  free_periods TEXT[] NOT NULL DEFAULT '{}', -- e.g. ['10-11', '11-12']
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Rooms
CREATE TABLE IF NOT EXISTS public.rooms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  room_type TEXT NOT NULL CHECK (room_type IN ('classroom', 'laboratory')),
  capacity INTEGER NOT NULL DEFAULT 60,
  free_periods TEXT[] NOT NULL DEFAULT '{}', -- e.g. ['10-11', '11-12', '12-1']
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Timetable
CREATE TABLE IF NOT EXISTS public.timetable (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  time_slot TEXT NOT NULL, -- '10-11', '11-12', '12-1'
  class_name TEXT NOT NULL, -- 'SY-A', 'SY-B'
  subject TEXT NOT NULL,
  is_lab BOOLEAN NOT NULL DEFAULT FALSE,
  teacher_name TEXT NOT NULL,
  room_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'modified', 'disrupted', 'cancelled')),
  original_teacher_name TEXT,
  original_room_name TEXT,
  original_time_slot TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_timetable_time_slot ON public.timetable(time_slot);
CREATE INDEX IF NOT EXISTS idx_timetable_teacher ON public.timetable(teacher_name);
CREATE INDEX IF NOT EXISTS idx_timetable_room ON public.timetable(room_name);
CREATE INDEX IF NOT EXISTS idx_timetable_class ON public.timetable(class_name);

-- 5. Disruptions
CREATE TABLE IF NOT EXISTS public.disruptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reported_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  raw_message TEXT NOT NULL,
  resource_type TEXT NOT NULL CHECK (resource_type IN ('teacher', 'room', 'unknown')),
  resource_name TEXT NOT NULL,
  disruption_type TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT,
  affected_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved', 'no_solution', 'clarification_needed')),
  ai_parsed_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Schedule Changes (Audit Trail)
CREATE TABLE IF NOT EXISTS public.schedule_changes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  disruption_id UUID REFERENCES public.disruptions(id) ON DELETE SET NULL,
  timetable_id UUID REFERENCES public.timetable(id) ON DELETE CASCADE,
  applied_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  class_name TEXT NOT NULL,
  subject TEXT NOT NULL,
  old_time_slot TEXT NOT NULL,
  new_time_slot TEXT NOT NULL,
  old_teacher TEXT NOT NULL,
  new_teacher TEXT NOT NULL,
  old_room TEXT NOT NULL,
  new_room TEXT NOT NULL,
  reason TEXT NOT NULL,
  announcement_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disruptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_changes ENABLE ROW LEVEL SECURITY;

-- Profiles: users can view and update their own profile
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Authenticated coordinators can read/write operational tables
CREATE POLICY "Authenticated users can read teachers" ON public.teachers
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage teachers" ON public.teachers
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can read rooms" ON public.rooms
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage rooms" ON public.rooms
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can read timetable" ON public.timetable
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage timetable" ON public.timetable
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can read disruptions" ON public.disruptions
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can manage disruptions" ON public.disruptions
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can read schedule_changes" ON public.schedule_changes
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert schedule_changes" ON public.schedule_changes
  FOR INSERT TO authenticated WITH CHECK (true);

-- Atomic RPC for applying a schedule change safely (prevents partial updates & race conditions)
CREATE OR REPLACE FUNCTION public.apply_schedule_change(
  p_timetable_id UUID,
  p_expected_version INTEGER,
  p_new_time_slot TEXT,
  p_new_teacher TEXT,
  p_new_room TEXT,
  p_disruption_id UUID,
  p_applied_by UUID,
  p_reason TEXT,
  p_announcement_text TEXT
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_row public.timetable%ROWTYPE;
BEGIN
  SELECT * INTO v_row FROM public.timetable WHERE id = p_timetable_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Timetable entry not found';
  END IF;

  IF v_row.version <> p_expected_version THEN
    RAISE EXCEPTION 'Concurrent modification detected. Please refresh and retry.';
  END IF;

  UPDATE public.timetable
  SET
    time_slot = p_new_time_slot,
    teacher_name = p_new_teacher,
    room_name = p_new_room,
    status = 'modified',
    original_teacher_name = COALESCE(original_teacher_name, v_row.teacher_name),
    original_room_name = COALESCE(original_room_name, v_row.room_name),
    original_time_slot = COALESCE(original_time_slot, v_row.time_slot),
    version = v_row.version + 1,
    updated_at = NOW()
  WHERE id = p_timetable_id;

  INSERT INTO public.schedule_changes (
    disruption_id, timetable_id, applied_by, class_name, subject,
    old_time_slot, new_time_slot, old_teacher, new_teacher, old_room, new_room,
    reason, announcement_text
  ) VALUES (
    p_disruption_id, p_timetable_id, p_applied_by, v_row.class_name, v_row.subject,
    v_row.time_slot, p_new_time_slot, v_row.teacher_name, p_new_teacher, v_row.room_name, p_new_room,
    p_reason, p_announcement_text
  );

  IF p_disruption_id IS NOT NULL THEN
    UPDATE public.disruptions SET status = 'resolved', updated_at = NOW() WHERE id = p_disruption_id;
  END IF;

  RETURN jsonb_build_object('success', true, 'new_version', v_row.version + 1);
END;
$$;
