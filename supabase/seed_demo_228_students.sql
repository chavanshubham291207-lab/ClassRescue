-- Repeatable DEMO Seed: Exactly 228 Fictional Students (76 per Division A, B, C)
-- Safe: Never overwrites or deletes existing real student records.

ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;

DO $$
DECLARE
  v_div TEXT;
  v_idx INTEGER;
  v_roll TEXT;
  v_rbt TEXT;
  v_name TEXT;
  v_phone TEXT;
  v_student_id UUID;
BEGIN
  FOREACH v_div IN ARRAY ARRAY['A', 'B', 'C'] LOOP
    FOR v_idx IN 1..76 LOOP
      v_roll := 'SY' || v_div || '-' || LPAD(v_idx::TEXT, 2, '0');
      v_rbt := 'RBT24' || v_div || LPAD(v_idx::TEXT, 3, '0');
      v_name := 'DEMO Student ' || v_div || LPAD(v_idx::TEXT, 2, '0');
      v_phone := '+91-9000' || CASE v_div WHEN 'A' THEN '10' WHEN 'B' THEN '20' ELSE '30' END || LPAD(v_idx::TEXT, 4, '0');

      INSERT INTO public.students (full_name, roll_number, rbt_number, division, parent_contact, is_demo)
      VALUES (v_name, v_roll, v_rbt, v_div, v_phone, TRUE)
      ON CONFLICT (roll_number) DO NOTHING;

      SELECT id INTO v_student_id FROM public.students WHERE roll_number = v_roll;

      -- Varied attendance for today (leaves ~15% Not Marked)
      IF v_idx % 7 <> 0 THEN
        INSERT INTO public.student_attendance (student_id, division, subject, attendance_date, status, marked_by_name)
        VALUES (
          v_student_id,
          v_div,
          'DSA',
          CURRENT_DATE,
          CASE WHEN v_idx % 5 = 0 THEN 'Absent' ELSE 'Present' END,
          'DEMO Seed'
        )
        ON CONFLICT (student_id, subject, attendance_date) DO NOTHING;
      END IF;

      -- Varied attendance for yesterday
      IF v_idx % 9 <> 0 THEN
        INSERT INTO public.student_attendance (student_id, division, subject, attendance_date, status, marked_by_name)
        VALUES (
          v_student_id,
          v_div,
          'DSA',
          CURRENT_DATE - INTERVAL '1 day',
          CASE WHEN v_idx % 4 = 0 THEN 'Absent' ELSE 'Present' END,
          'DEMO Seed'
        )
        ON CONFLICT (student_id, subject, attendance_date) DO NOTHING;
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- Verification query (expected: 76, 76, 76, total 228)
SELECT division, COUNT(*) AS enrolled_students
FROM public.students
WHERE is_demo = TRUE
GROUP BY division
ORDER BY division;
