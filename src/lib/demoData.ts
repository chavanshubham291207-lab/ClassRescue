import type { Room, Teacher, TimetableEntry } from '../types';

export const INITIAL_TEACHERS: Teacher[] = [
  { id: 't1', name: 'Patil', subjects: ['DSA'], free_periods: [], is_active: true },
  { id: 't2', name: 'Kulkarni', subjects: ['DBMS Lab', 'DBMS', 'DSA'], free_periods: ['12-1'], is_active: true },
  { id: 't3', name: 'Joshi', subjects: ['Maths', 'DSA'], free_periods: ['10-11', '11-12'], is_active: true },
  { id: 't4', name: 'Deshmukh', subjects: ['DSA', 'OS'], free_periods: ['11-12', '12-1'], is_active: true },
];

export const INITIAL_ROOMS: Room[] = [
  { id: 'r1', name: '301', room_type: 'classroom', capacity: 60, free_periods: [], is_available: true },
  { id: 'r2', name: '302', room_type: 'classroom', capacity: 60, free_periods: [], is_available: true },
  { id: 'r3', name: '303', room_type: 'classroom', capacity: 60, free_periods: ['10-11', '11-12', '12-1'], is_available: true },
  { id: 'r4', name: 'Lab 1', room_type: 'laboratory', capacity: 30, free_periods: ['12-1'], is_available: true },
  { id: 'r5', name: 'Lab 2', room_type: 'laboratory', capacity: 30, free_periods: [], is_available: true },
];

export const INITIAL_TIMETABLE: TimetableEntry[] = [
  // Division A (SY-A): 5 theory + 1 Practical Lab (2 consecutive periods: 11-1) = 7 hours
  { id: 'a-1', time_slot: '9-10', class_name: 'SY-A', subject: 'DSA', is_lab: false, teacher_name: 'Patil', room_name: '301', status: 'scheduled', version: 1 },
  { id: 'a-2', time_slot: '10-11', class_name: 'SY-A', subject: 'FLAT', is_lab: false, teacher_name: 'Joshi', room_name: '301', status: 'scheduled', version: 1 },
  { id: 'a-3', time_slot: '11-1', class_name: 'SY-A', subject: 'Practical Lab', is_lab: true, teacher_name: 'Kulkarni', room_name: 'Lab 2', status: 'scheduled', version: 1 },
  { id: 'a-4', time_slot: '1-2', class_name: 'SY-A', subject: 'SEQA', is_lab: false, teacher_name: 'Patil', room_name: '301', status: 'scheduled', version: 1 },
  { id: 'a-5', time_slot: '2-3', class_name: 'SY-A', subject: 'UHV', is_lab: false, teacher_name: 'Joshi', room_name: '301', status: 'scheduled', version: 1 },
  { id: 'a-6', time_slot: '3-4', class_name: 'SY-A', subject: 'CN', is_lab: false, teacher_name: 'Deshmukh', room_name: '301', status: 'scheduled', version: 1 },

  // Division B (SY-B): 5 theory + 1 Practical Lab (2 consecutive periods: 9-11) = 7 hours
  { id: 'b-1', time_slot: '9-11', class_name: 'SY-B', subject: 'Practical Lab', is_lab: true, teacher_name: 'Kulkarni', room_name: 'Lab 2', status: 'scheduled', version: 1 },
  { id: 'b-2', time_slot: '11-12', class_name: 'SY-B', subject: 'DSA', is_lab: false, teacher_name: 'Patil', room_name: '302', status: 'scheduled', version: 1 },
  { id: 'b-3', time_slot: '12-1', class_name: 'SY-B', subject: 'CN', is_lab: false, teacher_name: 'Deshmukh', room_name: '302', status: 'scheduled', version: 1 },
  { id: 'b-4', time_slot: '1-2', class_name: 'SY-B', subject: 'UHV', is_lab: false, teacher_name: 'Joshi', room_name: '302', status: 'scheduled', version: 1 },
  { id: 'b-5', time_slot: '2-3', class_name: 'SY-B', subject: 'FLAT', is_lab: false, teacher_name: 'Patil', room_name: '302', status: 'scheduled', version: 1 },
  { id: 'b-6', time_slot: '3-4', class_name: 'SY-B', subject: 'SEQA', is_lab: false, teacher_name: 'Joshi', room_name: '302', status: 'scheduled', version: 1 },

  // Division C (SY-C): 5 theory + 1 Practical Lab (2 consecutive periods: 2-4) = 7 hours
  { id: 'c-1', time_slot: '9-10', class_name: 'SY-C', subject: 'UHV', is_lab: false, teacher_name: 'Deshmukh', room_name: '303', status: 'scheduled', version: 1 },
  { id: 'c-2', time_slot: '10-11', class_name: 'SY-C', subject: 'CN', is_lab: false, teacher_name: 'Deshmukh', room_name: '303', status: 'scheduled', version: 1 },
  { id: 'c-3', time_slot: '11-12', class_name: 'SY-C', subject: 'FLAT', is_lab: false, teacher_name: 'Joshi', room_name: '303', status: 'scheduled', version: 1 },
  { id: 'c-4', time_slot: '12-1', class_name: 'SY-C', subject: 'SEQA', is_lab: false, teacher_name: 'Patil', room_name: '303', status: 'scheduled', version: 1 },
  { id: 'c-5', time_slot: '1-2', class_name: 'SY-C', subject: 'DSA', is_lab: false, teacher_name: 'Deshmukh', room_name: '303', status: 'scheduled', version: 1 },
  { id: 'c-6', time_slot: '2-4', class_name: 'SY-C', subject: 'Practical Lab', is_lab: true, teacher_name: 'Kulkarni', room_name: 'Lab 1', status: 'scheduled', version: 1 },
];
