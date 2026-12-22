import type {
  ClashCheckResult,
  ParsedDisruption,
  ProposedChange,
  Room,
  SchedulingResult,
  Teacher,
  TimetableEntry,
} from '../types';

const TIME_SLOTS = ['10-11', '11-12', '12-1'] as const;

function parseSlotStart(slot: string): number {
  const start = parseInt(slot.split('-')[0], 10);
  // Convert 12-hour afternoon slots (1, 2, 3) to 13, 14, 15 for ordering
  return start < 8 ? start + 12 : start;
}

function normalizeHour(timeStr: string): number {
  const match = timeStr.match(/(\d{1,2})/);
  if (!match) return 0;
  const h = parseInt(match[1], 10);
  return h < 8 ? h + 12 : h;
}

export function isSlotInDisruptionWindow(
  slot: string,
  startTime: string,
  endTime: string | null
): boolean {
  const slotStart = parseSlotStart(slot);
  const dispStart = normalizeHour(startTime);
  if (!endTime) {
    return slotStart >= dispStart;
  }
  const dispEnd = normalizeHour(endTime);
  return slotStart >= dispStart && slotStart < dispEnd;
}

export function formatSlotForAnnouncement(slot: string): string {
  const map: Record<string, string> = {
    '10-11': '10 AM to 11 AM',
    '11-12': '11 AM to 12 PM',
    '12-1': '12 PM to 1 PM',
  };
  return map[slot] || slot;
}

export function generateAnnouncement(
  className: string,
  subject: string,
  newTimeSlot: string,
  newTeacher: string,
  newRoom: string
): string {
  const formattedTime = formatSlotForAnnouncement(newTimeSlot);
  const roomLabel = newRoom.toLowerCase().includes('lab') ? newRoom : `Room ${newRoom}`;
  return `Notice: ${className} ${subject} lecture from ${formattedTime} will be conducted by ${newTeacher} Sir in ${roomLabel}.`;
}

/**
 * Independently checks all 3 scheduling conflicts against the current timetable:
 * A. Teacher conflict: One teacher cannot teach two classes at the same time.
 * B. Class conflict: One class cannot attend two lectures at the same time.
 * C. Room conflict: One room cannot host two classes at the same time.
 */
export function checkAllConflicts(
  candidate: {
    timetableId: string;
    className: string;
    timeSlot: string;
    teacherName: string;
    roomName: string;
  },
  currentTimetable: TimetableEntry[]
): ClashCheckResult {
  const details: string[] = [];
  let teacherConflict = false;
  let classConflict = false;
  let roomConflict = false;

  for (const entry of currentTimetable) {
    if (entry.id === candidate.timetableId) continue;
    if (entry.status === 'cancelled') continue;
    if (entry.time_slot !== candidate.timeSlot) continue;

    if (entry.teacher_name.toLowerCase() === candidate.teacherName.toLowerCase()) {
      teacherConflict = true;
      details.push(`Teacher conflict: ${candidate.teacherName} is already teaching ${entry.class_name} (${entry.subject}) at ${candidate.timeSlot}.`);
    }
    if (entry.class_name.toLowerCase() === candidate.className.toLowerCase()) {
      classConflict = true;
      details.push(`Class conflict: ${candidate.className} already has ${entry.subject} with ${entry.teacher_name} at ${candidate.timeSlot}.`);
    }
    if (entry.room_name.toLowerCase() === candidate.roomName.toLowerCase()) {
      roomConflict = true;
      details.push(`Room conflict: ${candidate.roomName} is already occupied by ${entry.class_name} (${entry.subject}) at ${candidate.timeSlot}.`);
    }
  }

  return { teacherConflict, classConflict, roomConflict, details };
}

export function resolveDisruption(
  disruption: ParsedDisruption,
  timetable: TimetableEntry[],
  teachers: Teacher[],
  rooms: Room[]
): SchedulingResult {
  if (disruption.clarification_needed || disruption.resource_type === 'unknown') {
    return {
      status: 'CLARIFICATION_NEEDED',
      affectedEntries: [],
      proposedChanges: [],
      unresolvableEntries: [],
      message: disruption.clarification_question || 'Please clarify which teacher or room is affected and from what time.',
    };
  }

  // 1. Identify affected timetable entries
  const affectedEntries = timetable.filter((entry) => {
    if (entry.status === 'cancelled') return false;
    const inWindow = isSlotInDisruptionWindow(entry.time_slot, disruption.start_time, disruption.end_time);
    if (!inWindow) return false;

    if (disruption.resource_type === 'teacher') {
      return entry.teacher_name.toLowerCase() === disruption.resource_name.toLowerCase();
    }
    if (disruption.resource_type === 'room') {
      return entry.room_name.toLowerCase() === disruption.resource_name.toLowerCase();
    }
    return false;
  });

  if (affectedEntries.length === 0) {
    return {
      status: 'NO_AFFECTED_CLASSES',
      affectedEntries: [],
      proposedChanges: [],
      unresolvableEntries: [],
      message: `No scheduled classes are affected for ${disruption.resource_name} starting at ${disruption.start_time}.`,
    };
  }

  const proposedChanges: ProposedChange[] = [];
  const unresolvableEntries: { entry: TimetableEntry; reason: string }[] = [];
  // Track simulated timetable state so multiple affected entries don't collide with each other
  const simulatedTimetable = timetable.map((e) => ({ ...e }));

  for (const entry of affectedEntries) {
    let foundChange: ProposedChange | null = null;

    if (disruption.resource_type === 'teacher') {
      // Teacher is unavailable: try to find a replacement teacher in the same slot & room
      const candidateTeachers = teachers.filter(
        (t) =>
          t.is_active &&
          t.name.toLowerCase() !== entry.teacher_name.toLowerCase() &&
          t.free_periods.includes(entry.time_slot)
      );

      for (const candidate of candidateTeachers) {
        const clash = checkAllConflicts(
          {
            timetableId: entry.id,
            className: entry.class_name,
            timeSlot: entry.time_slot,
            teacherName: candidate.name,
            roomName: entry.room_name,
          },
          simulatedTimetable
        );

        if (!clash.teacherConflict && !clash.classConflict && !clash.roomConflict) {
          foundChange = {
            timetableId: entry.id,
            version: entry.version,
            className: entry.class_name,
            subject: entry.subject,
            isLab: entry.is_lab,
            oldTimeSlot: entry.time_slot,
            newTimeSlot: entry.time_slot,
            oldTeacher: entry.teacher_name,
            newTeacher: candidate.name,
            oldRoom: entry.room_name,
            newRoom: entry.room_name,
            explanation: `${candidate.name} is free during ${entry.time_slot} and passes all teacher, class, and room conflict checks.`,
            validation: clash,
            announcement: generateAnnouncement(entry.class_name, entry.subject, entry.time_slot, candidate.name, entry.room_name),
          };
          break;
        }
      }

      if (!foundChange) {
        unresolvableEntries.push({
          entry,
          reason: `No available replacement teacher found for ${entry.class_name} (${entry.subject}) at ${entry.time_slot} without causing a scheduling conflict.`,
        });
      }
    } else if (disruption.resource_type === 'room') {
      // Room is unavailable: try same slot with another valid room first, then other slots
      const requiredRoomType = entry.is_lab ? 'laboratory' : 'classroom';
      const candidateRooms = rooms.filter(
        (r) =>
          r.is_available &&
          r.name.toLowerCase() !== entry.room_name.toLowerCase() &&
          r.room_type === requiredRoomType
      );

      const slotsToTry = [entry.time_slot, ...TIME_SLOTS.filter((s) => s !== entry.time_slot)];

      for (const slot of slotsToTry) {
        if (foundChange) break;

        // If moving to a different slot, check if the teacher is free or already teaching this entry
        const teacherObj = teachers.find((t) => t.name.toLowerCase() === entry.teacher_name.toLowerCase());
        const teacherAvailableInSlot =
          slot === entry.time_slot || (teacherObj ? teacherObj.free_periods.includes(slot) : false);

        if (!teacherAvailableInSlot) continue;

        for (const room of candidateRooms) {
          if (!room.free_periods.includes(slot)) continue;

          const clash = checkAllConflicts(
            {
              timetableId: entry.id,
              className: entry.class_name,
              timeSlot: slot,
              teacherName: entry.teacher_name,
              roomName: room.name,
            },
            simulatedTimetable
          );

          if (!clash.teacherConflict && !clash.classConflict && !clash.roomConflict) {
            foundChange = {
              timetableId: entry.id,
              version: entry.version,
              className: entry.class_name,
              subject: entry.subject,
              isLab: entry.is_lab,
              oldTimeSlot: entry.time_slot,
              newTimeSlot: slot,
              oldTeacher: entry.teacher_name,
              newTeacher: entry.teacher_name,
              oldRoom: entry.room_name,
              newRoom: room.name,
              explanation: `${room.name} (${room.room_type}) and ${entry.teacher_name} are both free at ${slot}, with zero teacher, class, or room conflicts.`,
              validation: clash,
              announcement: generateAnnouncement(entry.class_name, entry.subject, slot, entry.teacher_name, room.name),
            };
            break;
          }
        }
      }

      if (!foundChange) {
        unresolvableEntries.push({
          entry,
          reason: `No valid ${requiredRoomType} and time slot available for ${entry.class_name} (${entry.subject}) without causing a conflict.`,
        });
      }
    }

    if (foundChange) {
      proposedChanges.push(foundChange);
      const idx = simulatedTimetable.findIndex((e) => e.id === entry.id);
      if (idx !== -1) {
        simulatedTimetable[idx] = {
          ...simulatedTimetable[idx],
          time_slot: foundChange.newTimeSlot,
          teacher_name: foundChange.newTeacher,
          room_name: foundChange.newRoom,
          status: 'modified',
        };
      }
    }
  }

  if (proposedChanges.length === 0) {
    return {
      status: 'NO_VALID_SOLUTION',
      affectedEntries,
      proposedChanges: [],
      unresolvableEntries,
      message: 'NO VALID SOLUTION: Scheduling constraints prevent a conflict-free reassignment.',
    };
  }

  return {
    status: 'SOLUTION_FOUND',
    affectedEntries,
    proposedChanges,
    unresolvableEntries,
    message: `Found ${proposedChanges.length} conflict-free schedule ${proposedChanges.length === 1 ? 'rescue' : 'rescues'}.`,
  };
}
