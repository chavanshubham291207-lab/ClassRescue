-- Fix & harden public.apply_schedule_change RPC and reload PostgREST schema cache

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
SET search_path = public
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

REVOKE ALL ON FUNCTION public.apply_schedule_change(UUID, INTEGER, TEXT, TEXT, TEXT, UUID, UUID, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.apply_schedule_change(UUID, INTEGER, TEXT, TEXT, TEXT, UUID, UUID, TEXT, TEXT) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';
