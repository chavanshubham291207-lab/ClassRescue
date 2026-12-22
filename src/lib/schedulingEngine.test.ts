import assert from 'node:assert/strict';
import { resolveDisruption } from './schedulingEngine';
import type { Room, Teacher, TimetableEntry } from '../types';

const sampleTeachers: Teacher[] = [
  { id: 't1', name: 'Patil', subjects: ['DSA'], free_periods: [], is_active: true },
  { id: 't2', name: 'Kulkarni', subjects: ['DBMS Lab', 'DBMS', 'DSA'], free_periods: ['12-1'], is_active: true },
  { id: 't3', name: 'Joshi', subjects: ['Maths', 'DSA'], free_periods: ['10-11', '11-12'], is_active: true },
  { id: 't4', name: 'Deshmukh', subjects: ['DSA', 'OS'], free_periods: ['11-12', '12-1'], is_active: true },
];

const sampleRooms: Room[] = [
  { id: 'r1', name: '301', room_type: 'classroom', capacity: 60, free_periods: [], is_available: true },
  { id: 'r2', name: '302', room_type: 'classroom', capacity: 60, free_periods: [], is_available: true },
  { id: 'r3', name: '303', room_type: 'classroom', capacity: 60, free_periods: ['10-11', '11-12', '12-1'], is_available: true },
  { id: 'r4', name: 'Lab 1', room_type: 'laboratory', capacity: 30, free_periods: ['12-1'], is_available: true },
  { id: 'r5', name: 'Lab 2', room_type: 'laboratory', capacity: 30, free_periods: [], is_available: true },
];

const sampleTimetable: TimetableEntry[] = [
  { id: 'tt1', time_slot: '10-11', class_name: 'SY-A', subject: 'DSA', is_lab: false, teacher_name: 'Patil', room_name: '301', status: 'scheduled', version: 1 },
  { id: 'tt2', time_slot: '11-12', class_name: 'SY-A', subject: 'DBMS Lab', is_lab: true, teacher_name: 'Kulkarni', room_name: 'Lab 2', status: 'scheduled', version: 1 },
  { id: 'tt3', time_slot: '11-12', class_name: 'SY-B', subject: 'DSA', is_lab: false, teacher_name: 'Patil', room_name: '302', status: 'scheduled', version: 1 },
  { id: 'tt4', time_slot: '12-1', class_name: 'SY-B', subject: 'Maths', is_lab: false, teacher_name: 'Joshi', room_name: '302', status: 'scheduled', version: 1 },
];

// Scenario A: Patil sir is on leave after 11
const resA = resolveDisruption(
  {
    resource_type: 'teacher',
    resource_name: 'Patil',
    disruption_type: 'leave',
    start_time: '11',
    end_time: null,
    affected_date: '2026-12-22',
    confidence: 'high',
    clarification_needed: false,
  },
  sampleTimetable,
  sampleTeachers,
  sampleRooms
);
assert.equal(resA.status, 'SOLUTION_FOUND');
assert.equal(resA.proposedChanges.length, 1);
assert.equal(resA.proposedChanges[0].className, 'SY-B');
assert.equal(resA.proposedChanges[0].newTeacher, 'Joshi');
console.log('Scenario A passed:', resA.proposedChanges[0].announcement);

// Scenario B: Lab 2 PCs are down today (evaluated against updated timetable from Scenario A)
const updatedTimetable = sampleTimetable.map((e) =>
  e.id === resA.proposedChanges[0].timetableId
    ? { ...e, teacher_name: resA.proposedChanges[0].newTeacher, status: 'modified' as const }
    : e
);
const resB = resolveDisruption(
  {
    resource_type: 'room',
    resource_name: 'Lab 2',
    disruption_type: 'equipment_failure',
    start_time: '10',
    end_time: null,
    affected_date: '2026-12-22',
    confidence: 'high',
    clarification_needed: false,
  },
  updatedTimetable,
  sampleTeachers,
  sampleRooms
);
assert.equal(resB.status, 'SOLUTION_FOUND');
assert.equal(resB.proposedChanges[0].newRoom, 'Lab 1');
assert.equal(resB.proposedChanges[0].newTimeSlot, '12-1');
console.log('Scenario B passed:', resB.proposedChanges[0].announcement);

// Scenario C: No teacher or room is available
const resC = resolveDisruption(
  {
    resource_type: 'teacher',
    resource_name: 'Joshi',
    disruption_type: 'leave',
    start_time: '12',
    end_time: null,
    affected_date: '2026-12-22',
    confidence: 'high',
    clarification_needed: false,
  },
  sampleTimetable,
  sampleTeachers.filter((t) => t.name === 'Joshi'),
  sampleRooms
);
assert.equal(resC.status, 'NO_VALID_SOLUTION');
console.log('Scenario C passed: NO_VALID_SOLUTION');

// Scenario D: Unclear disruption message
const resD = resolveDisruption(
  {
    resource_type: 'unknown',
    resource_name: '',
    disruption_type: 'unknown',
    start_time: '',
    end_time: null,
    affected_date: '2026-12-22',
    confidence: 'low',
    clarification_needed: true,
    clarification_question: 'Which teacher or room is unavailable, and from what time?',
  },
  sampleTimetable,
  sampleTeachers,
  sampleRooms
);
assert.equal(resD.status, 'CLARIFICATION_NEEDED');
console.log('Scenario D passed: CLARIFICATION_NEEDED');
