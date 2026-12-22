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
  {
    id: 'tt1',
    time_slot: '10-11',
    class_name: 'SY-A',
    subject: 'DSA',
    is_lab: false,
    teacher_name: 'Patil',
    room_name: '301',
    status: 'scheduled',
    version: 1,
  },
  {
    id: 'tt2',
    time_slot: '11-12',
    class_name: 'SY-A',
    subject: 'DBMS Lab',
    is_lab: true,
    teacher_name: 'Kulkarni',
    room_name: 'Lab 2',
    status: 'scheduled',
    version: 1,
  },
  {
    id: 'tt3',
    time_slot: '11-12',
    class_name: 'SY-B',
    subject: 'DSA',
    is_lab: false,
    teacher_name: 'Patil',
    room_name: '302',
    status: 'scheduled',
    version: 1,
  },
  {
    id: 'tt4',
    time_slot: '12-1',
    class_name: 'SY-B',
    subject: 'Maths',
    is_lab: false,
    teacher_name: 'Joshi',
    room_name: '302',
    status: 'scheduled',
    version: 1,
  },
];
