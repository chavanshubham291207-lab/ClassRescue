import { MapPin, DoorOpen, FlaskConical } from 'lucide-react';
import { useTimetable } from '../context/TimetableContext';

const ROOM_LOCATIONS: Record<string, { building: string; floor: string }> = {
  '301': { building: 'Academic Block A', floor: '3rd Floor, East Wing' },
  '302': { building: 'Academic Block A', floor: '3rd Floor, West Wing' },
  '303': { building: 'Academic Block A', floor: '3rd Floor, Center' },
  'Lab 1': { building: 'IT & Computing Wing', floor: '1st Floor, North' },
  'Lab 2': { building: 'IT & Computing Wing', floor: '1st Floor, South' },
};

export function CampusMapPage() {
  const { rooms, timetable } = useTimetable();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#0B1C30]">Smart Campus Map</h1>
        <p className="text-sm text-[#464554] mt-1">
          Interactive building, classroom, and laboratory directory with live schedule status.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rooms.map((r) => {
          const loc = ROOM_LOCATIONS[r.name] || { building: 'Main Campus', floor: 'Ground Floor' };
          const activeClasses = timetable.filter(
            (t) => t.room_name.toLowerCase() === r.name.toLowerCase()
          );

          return (
            <div key={r.id} className="bg-white rounded-xl border border-[#D5D9E4] p-5 shadow-sm space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#EEF2FF] text-[#2A14B4] flex items-center justify-center">
                    {r.room_type === 'laboratory' ? (
                      <FlaskConical className="w-4 h-4" />
                    ) : (
                      <DoorOpen className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-display font-semibold text-base text-[#0B1C30]">{r.name}</h3>
                    <p className="text-xs text-[#464554] capitalize">
                      {r.room_type} • Cap {r.capacity}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    r.is_available ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-[#FFDAD6] text-[#93000A]'
                  }`}
                >
                  {r.is_available ? 'Operational' : 'Unavailable'}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-[#464554]">
                <MapPin className="w-3.5 h-3.5 text-[#0051D5]" />
                <span>
                  {loc.building} — {loc.floor}
                </span>
              </div>

              <div className="pt-2 border-t border-[#D5D9E4] text-xs space-y-1">
                <p className="font-semibold text-[#0B1C30]">
                  Free Slots:{' '}
                  <span className="font-mono-code text-[#2A14B4]">
                    {r.free_periods.length > 0 ? r.free_periods.join(', ') : 'None'}
                  </span>
                </p>
                <p className="text-[#464554]">
                  Scheduled Today: {activeClasses.length > 0 ? activeClasses.map((c) => `${c.time_slot} (${c.class_name})`).join(', ') : 'No classes'}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
