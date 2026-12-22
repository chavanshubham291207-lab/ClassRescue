import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({
      error: 'Supabase server credentials are not configured.',
      mode: 'demo_fallback',
    });
  }

  const {
    timetableId,
    expectedVersion,
    newTimeSlot,
    newTeacher,
    newRoom,
    disruptionId,
    appliedBy,
    reason,
    announcementText,
  } = req.body || {};

  if (!timetableId || !newTimeSlot || !newTeacher || !newRoom) {
    return res.status(400).json({ error: 'Missing required schedule change fields.' });
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceKey);

  const { data, error } = await supabaseAdmin.rpc('apply_schedule_change', {
    p_timetable_id: timetableId,
    p_expected_version: expectedVersion ?? 1,
    p_new_time_slot: newTimeSlot,
    p_new_teacher: newTeacher,
    p_new_room: newRoom,
    p_disruption_id: disruptionId || null,
    p_applied_by: appliedBy || null,
    p_reason: reason || 'Coordinator approved AI rescue',
    p_announcement_text: announcementText || '',
  });

  if (error) {
    return res.status(400).json({ error: error.message });
  }

  return res.status(200).json({ success: true, result: data });
}
