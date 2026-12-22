import { useState } from 'react';
import { useTimetable } from '../context/TimetableContext';
import { TimetableTable } from '../components/TimetableTable';

type DivisionKey = 'A' | 'B' | 'C';

const DIVISIONS: { key: DivisionKey; label: string; aliases: string[] }[] = [
  { key: 'A', label: 'Division A', aliases: ['sy-a', 'a', 'div a', 'division a'] },
  { key: 'B', label: 'Division B', aliases: ['sy-b', 'b', 'div b', 'division b'] },
  { key: 'C', label: 'Division C', aliases: ['sy-c', 'c', 'div c', 'division c'] },
];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function TimetablePage() {
  const { timetable } = useTimetable();
  const [activeDivision, setActiveDivision] = useState<DivisionKey>('A');

  const currentDiv = DIVISIONS.find((d) => d.key === activeDivision)!;
  const divisionEntries = timetable.filter((entry) =>
    currentDiv.aliases.includes(entry.class_name.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#0B1C30]">
          {currentDiv.label} Timetable
        </h1>
        <p className="text-sm text-[#464554] mt-1">
          Independent Monday–Saturday schedule for {currentDiv.label}. Modified lectures are highlighted.
        </p>
      </div>

      {/* Division Tabs (No All Divisions combined view) */}
      <div className="flex flex-wrap gap-2 border-b border-[#D5D9E4] pb-3">
        {DIVISIONS.map((div) => {
          const isActive = div.key === activeDivision;
          return (
            <button
              key={div.key}
              type="button"
              onClick={() => setActiveDivision(div.key)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-[#2A14B4] text-white'
                  : 'bg-white text-[#464554] border border-[#D5D9E4] hover:bg-[#F3F6FC]'
              }`}
            >
              {div.label}
            </button>
          );
        })}
      </div>

      {/* Monday–Saturday Schedule Table */}
      <div className="space-y-4">
        <TimetableTable entries={divisionEntries} />

        {divisionEntries.length > 0 && (
          <div className="bg-white rounded-xl border border-[#D5D9E4] p-5 shadow-sm">
            <h2 className="font-display text-sm font-semibold text-[#0B1C30] mb-3">
              {currentDiv.label} — Monday to Saturday Overview
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {DAYS.map((day) => (
                <div key={day} className="p-3 rounded-lg bg-[#F3F6FC] border border-[#D5D9E4] space-y-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#2A14B4]">{day}</p>
                  {divisionEntries.map((e) => (
                    <div key={`${day}-${e.id}`} className="text-xs text-[#0B1C30]">
                      <span className="font-mono-code font-semibold">{e.time_slot}</span> • {e.subject} ({e.teacher_name}, {e.room_name})
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
