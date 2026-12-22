export type TimeSlot = '10-11' | '11-12' | '12-1';

export interface Teacher {
  id: string;
  name: string;
  subjects: string[];
  free_periods: string[];
  is_active: boolean;
}

export interface Room {
  id: string;
  name: string;
  room_type: 'classroom' | 'laboratory';
  capacity: number;
  free_periods: string[];
  is_available: boolean;
}

export interface TimetableEntry {
  id: string;
  time_slot: string;
  class_name: string;
  subject: string;
  is_lab: boolean;
  teacher_name: string;
  room_name: string;
  status: 'scheduled' | 'modified' | 'disrupted' | 'cancelled';
  original_teacher_name?: string | null;
  original_room_name?: string | null;
  original_time_slot?: string | null;
  version: number;
}

export interface ParsedDisruption {
  resource_type: 'teacher' | 'room' | 'unknown';
  resource_name: string;
  disruption_type: string;
  start_time: string;
  end_time: string | null;
  affected_date: string;
  confidence: 'high' | 'medium' | 'low';
  clarification_needed: boolean;
  clarification_question?: string;
}

export interface ClashCheckResult {
  teacherConflict: boolean;
  classConflict: boolean;
  roomConflict: boolean;
  details: string[];
}

export interface ProposedChange {
  timetableId: string;
  version: number;
  className: string;
  subject: string;
  isLab: boolean;
  oldTimeSlot: string;
  newTimeSlot: string;
  oldTeacher: string;
  newTeacher: string;
  oldRoom: string;
  newRoom: string;
  explanation: string;
  validation: ClashCheckResult;
  announcement: string;
}

export interface SchedulingResult {
  status: 'SOLUTION_FOUND' | 'NO_VALID_SOLUTION' | 'NO_AFFECTED_CLASSES' | 'CLARIFICATION_NEEDED';
  affectedEntries: TimetableEntry[];
  proposedChanges: ProposedChange[];
  unresolvableEntries: { entry: TimetableEntry; reason: string }[];
  message: string;
}

export interface DisruptionRecord {
  id: string;
  raw_message: string;
  resource_type: string;
  resource_name: string;
  disruption_type: string;
  start_time: string;
  end_time: string | null;
  affected_date: string;
  status: 'pending' | 'resolved' | 'no_solution' | 'clarification_needed';
  created_at: string;
}

export interface ScheduleChangeRecord {
  id: string;
  disruption_id: string | null;
  timetable_id: string;
  class_name: string;
  subject: string;
  old_time_slot: string;
  new_time_slot: string;
  old_teacher: string;
  new_teacher: string;
  old_room: string;
  new_room: string;
  reason: string;
  announcement_text: string;
  created_at: string;
}
