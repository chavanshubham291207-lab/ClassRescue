-- Official Hackathon Sample Data Seed Script for ClassRescue

-- Clear existing sample data
TRUNCATE TABLE public.schedule_changes, public.disruptions, public.timetable, public.teachers, public.rooms RESTART IDENTITY CASCADE;

-- Teachers & their official free periods
INSERT INTO public.teachers (name, subjects, free_periods, is_active) VALUES
  ('Patil', ARRAY['DSA'], ARRAY[]::TEXT[], TRUE),
  ('Kulkarni', ARRAY['DBMS Lab', 'DBMS', 'DSA'], ARRAY['12-1'], TRUE),
  ('Joshi', ARRAY['Maths', 'DSA'], ARRAY['10-11', '11-12'], TRUE),
  ('Deshmukh', ARRAY['DSA', 'OS'], ARRAY['11-12', '12-1'], TRUE);

-- Rooms & their official free periods
INSERT INTO public.rooms (name, room_type, capacity, free_periods, is_available) VALUES
  ('301', 'classroom', 60, ARRAY[]::TEXT[], TRUE),
  ('302', 'classroom', 60, ARRAY[]::TEXT[], TRUE),
  ('303', 'classroom', 60, ARRAY['10-11', '11-12', '12-1'], TRUE),
  ('Lab 1', 'laboratory', 30, ARRAY['12-1'], TRUE),
  ('Lab 2', 'laboratory', 30, ARRAY[]::TEXT[], TRUE);

-- Official Hackathon Timetable
INSERT INTO public.timetable (time_slot, class_name, subject, is_lab, teacher_name, room_name, status) VALUES
  ('10-11', 'SY-A', 'DSA', FALSE, 'Patil', '301', 'scheduled'),
  ('11-12', 'SY-A', 'DBMS Lab', TRUE, 'Kulkarni', 'Lab 2', 'scheduled'),
  ('11-12', 'SY-B', 'DSA', FALSE, 'Patil', '302', 'scheduled'),
  ('12-1', 'SY-B', 'Maths', FALSE, 'Joshi', '302', 'scheduled');
