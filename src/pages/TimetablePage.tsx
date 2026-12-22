import { useTimetable } from '../context/TimetableContext';
import { TimetableTable } from '../components/TimetableTable';

export function TimetablePage() {
  const { timetable } = useTimetable();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#0B1C30]">Today's Timetable</h1>
        <p className="text-sm text-[#464554] mt-1">
          Live academic schedule. Modified classes are highlighted in indigo.
        </p>
      </div>
      <TimetableTable entries={timetable} />
    </div>
  );
}
