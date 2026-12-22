import React, { createContext, useContext, useEffect, useState } from 'react';
import { INITIAL_ROOMS, INITIAL_TEACHERS, INITIAL_TIMETABLE } from '../lib/demoData';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  DisruptionRecord,
  ProposedChange,
  Room,
  ScheduleChangeRecord,
  Teacher,
  TimetableEntry,
} from '../types';
import { useAuth } from './AuthContext';

interface TimetableContextType {
  timetable: TimetableEntry[];
  teachers: Teacher[];
  rooms: Room[];
  disruptions: DisruptionRecord[];
  changeHistory: ScheduleChangeRecord[];
  loading: boolean;
  refreshData: () => Promise<void>;
  applyChanges: (
    changes: ProposedChange[],
    disruptionId: string | null,
    customAnnouncements?: Record<string, string>
  ) => Promise<{ success: boolean; error?: string }>;
  recordDisruption: (d: Omit<DisruptionRecord, 'id' | 'created_at'>) => Promise<string>;
  resetDemoData: () => void;
}

const TimetableContext = createContext<TimetableContextType | undefined>(undefined);

export function TimetableProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [timetable, setTimetable] = useState<TimetableEntry[]>(INITIAL_TIMETABLE);
  const [teachers, setTeachers] = useState<Teacher[]>(INITIAL_TEACHERS);
  const [rooms, setRooms] = useState<Room[]>(INITIAL_ROOMS);
  const [disruptions, setDisruptions] = useState<DisruptionRecord[]>([]);
  const [changeHistory, setChangeHistory] = useState<ScheduleChangeRecord[]>([]);
  const [loading, setLoading] = useState(false);

  async function refreshData() {
    if (!isSupabaseConfigured || !supabase || !user) return;
    setLoading(true);
    try {
      const [ttRes, tRes, rRes, dRes, chRes] = await Promise.all([
        supabase.from('timetable').select('*').order('time_slot'),
        supabase.from('teachers').select('*').order('name'),
        supabase.from('rooms').select('*').order('name'),
        supabase.from('disruptions').select('*').order('created_at', { ascending: false }),
        supabase.from('schedule_changes').select('*').order('created_at', { ascending: false }),
      ]);
      if (ttRes.data && ttRes.data.length > 0) setTimetable(ttRes.data);
      if (tRes.data && tRes.data.length > 0) setTeachers(tRes.data);
      if (rRes.data && rRes.data.length > 0) setRooms(rRes.data);
      if (dRes.data) setDisruptions(dRes.data);
      if (chRes.data) setChangeHistory(chRes.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshData();
  }, [user]);

  async function recordDisruption(d: Omit<DisruptionRecord, 'id' | 'created_at'>): Promise<string> {
    if (isSupabaseConfigured && supabase && user) {
      const { data, error } = await supabase
        .from('disruptions')
        .insert({ ...d, reported_by: user.id })
        .select('id')
        .single();
      if (!error && data) {
        await refreshData();
        return data.id;
      }
    }
    const localId = `disp-${Date.now()}`;
    setDisruptions((prev) => [
      { ...d, id: localId, created_at: new Date().toISOString() },
      ...prev,
    ]);
    return localId;
  }

  async function applyChanges(
    changes: ProposedChange[],
    disruptionId: string | null,
    customAnnouncements?: Record<string, string>
  ): Promise<{ success: boolean; error?: string }> {
    if (isSupabaseConfigured && supabase && user) {
      for (const ch of changes) {
        const announcementText = customAnnouncements?.[ch.timetableId] ?? ch.announcement;
        const resp = await fetch('/api/apply-change', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            timetableId: ch.timetableId,
            expectedVersion: ch.version,
            newTimeSlot: ch.newTimeSlot,
            newTeacher: ch.newTeacher,
            newRoom: ch.newRoom,
            disruptionId,
            appliedBy: user.id,
            reason: ch.explanation,
            announcementText,
          }),
        });
        if (!resp.ok) {
          const errData = await resp.json().catch(() => ({}));
          return { success: false, error: errData.error || 'Failed to apply schedule change.' };
        }
      }
      await refreshData();
      return { success: true };
    }

    // Local demo mode state update
    setTimetable((prev) =>
      prev.map((entry) => {
        const match = changes.find((c) => c.timetableId === entry.id);
        if (!match) return entry;
        return {
          ...entry,
          time_slot: match.newTimeSlot,
          teacher_name: match.newTeacher,
          room_name: match.newRoom,
          status: 'modified',
          original_teacher_name: entry.original_teacher_name || entry.teacher_name,
          original_room_name: entry.original_room_name || entry.room_name,
          original_time_slot: entry.original_time_slot || entry.time_slot,
          version: entry.version + 1,
        };
      })
    );

    const newHistory: ScheduleChangeRecord[] = changes.map((ch) => ({
      id: `chg-${Date.now()}-${ch.timetableId}`,
      disruption_id: disruptionId,
      timetable_id: ch.timetableId,
      class_name: ch.className,
      subject: ch.subject,
      old_time_slot: ch.oldTimeSlot,
      new_time_slot: ch.newTimeSlot,
      old_teacher: ch.oldTeacher,
      new_teacher: ch.newTeacher,
      old_room: ch.oldRoom,
      new_room: ch.newRoom,
      reason: ch.explanation,
      announcement_text: customAnnouncements?.[ch.timetableId] ?? ch.announcement,
      created_at: new Date().toISOString(),
    }));

    setChangeHistory((prev) => [...newHistory, ...prev]);
    if (disruptionId) {
      setDisruptions((prev) =>
        prev.map((d) => (d.id === disruptionId ? { ...d, status: 'resolved' } : d))
      );
    }

    return { success: true };
  }

  function resetDemoData() {
    setTimetable(INITIAL_TIMETABLE);
    setTeachers(INITIAL_TEACHERS);
    setRooms(INITIAL_ROOMS);
    setDisruptions([]);
    setChangeHistory([]);
  }

  return (
    <TimetableContext.Provider
      value={{
        timetable,
        teachers,
        rooms,
        disruptions,
        changeHistory,
        loading,
        refreshData,
        applyChanges,
        recordDisruption,
        resetDemoData,
      }}
    >
      {children}
    </TimetableContext.Provider>
  );
}

export function useTimetable() {
  const ctx = useContext(TimetableContext);
  if (!ctx) throw new Error('useTimetable must be used within TimetableProvider');
  return ctx;
}
