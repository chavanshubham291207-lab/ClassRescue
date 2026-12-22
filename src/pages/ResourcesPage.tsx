import { useTimetable } from '../context/TimetableContext';

export function ResourcesPage() {
  const { teachers, rooms } = useTimetable();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#0B1C30]">Teachers & Rooms</h1>
        <p className="text-sm text-[#464554] mt-1">
          Current faculty and room availability used by the deterministic scheduling engine.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Teachers */}
        <div className="bg-white rounded-xl border border-[#D5D9E4] shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#D5D9E4] bg-[#F3F6FC]">
            <h2 className="font-display font-semibold text-base text-[#0B1C30]">Faculty</h2>
          </div>
          <div className="divide-y divide-[#D5D9E4]">
            {teachers.map((t) => (
              <div key={t.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-[#0B1C30]">{t.name}</p>
                  <p className="text-xs text-[#464554]">Subjects: {t.subjects.join(', ')}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#464554]">Free Periods</p>
                  <p className="font-mono-code text-xs font-semibold text-[#2A14B4]">
                    {t.free_periods.length > 0 ? t.free_periods.join(', ') : 'None'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Rooms */}
        <div className="bg-white rounded-xl border border-[#D5D9E4] shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-[#D5D9E4] bg-[#F3F6FC]">
            <h2 className="font-display font-semibold text-base text-[#0B1C30]">Rooms & Labs</h2>
          </div>
          <div className="divide-y divide-[#D5D9E4]">
            {rooms.map((r) => (
              <div key={r.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm text-[#0B1C30]">{r.name}</p>
                  <p className="text-xs text-[#464554] capitalize">
                    {r.room_type} • Capacity {r.capacity}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#464554]">Free Periods</p>
                  <p className="font-mono-code text-xs font-semibold text-[#2A14B4]">
                    {r.free_periods.length > 0 ? r.free_periods.join(', ') : 'None'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
