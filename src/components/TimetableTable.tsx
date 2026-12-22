import type { TimetableEntry } from '../types';

export function TimetableTable({ entries }: { entries: TimetableEntry[] }) {
  if (entries.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-[#464554] bg-white rounded-xl border border-[#D5D9E4]">
        No classes scheduled.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-[#D5D9E4] shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F3F6FC] border-b border-[#D5D9E4] text-xs font-semibold uppercase tracking-wider text-[#464554]">
              <th className="py-3.5 px-5">Time</th>
              <th className="py-3.5 px-5">Class</th>
              <th className="py-3.5 px-5">Subject</th>
              <th className="py-3.5 px-5">Faculty</th>
              <th className="py-3.5 px-5">Room</th>
              <th className="py-3.5 px-5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D5D9E4] text-sm">
            {entries.map((row) => {
              const isModified = row.status === 'modified';
              return (
                <tr
                  key={row.id}
                  className={
                    isModified
                      ? 'bg-[#EEF2FF]/70 hover:bg-[#EEF2FF] transition-colors'
                      : 'hover:bg-[#F3F6FC]/60 transition-colors'
                  }
                >
                  <td className="py-3.5 px-5 font-mono-code font-medium text-[#0B1C30]">
                    {row.time_slot}
                    {row.original_time_slot && row.original_time_slot !== row.time_slot && (
                      <span className="block text-xs text-[#464554] line-through">
                        {row.original_time_slot}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 font-semibold text-[#0B1C30]">{row.class_name}</td>
                  <td className="py-3.5 px-5 text-[#0B1C30]">
                    {row.subject}
                    {row.is_lab && (
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[#EBF0FA] text-[#0051D5]">
                        Lab
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-[#0B1C30]">
                    <span className={isModified ? 'font-semibold text-[#2A14B4]' : ''}>
                      {row.teacher_name}
                    </span>
                    {row.original_teacher_name && row.original_teacher_name !== row.teacher_name && (
                      <span className="block text-xs text-[#464554] line-through">
                        {row.original_teacher_name}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 font-mono-code text-[#0B1C30]">
                    <span className={isModified ? 'font-semibold text-[#2A14B4]' : ''}>
                      {row.room_name}
                    </span>
                    {row.original_room_name && row.original_room_name !== row.room_name && (
                      <span className="block text-xs text-[#464554] line-through">
                        {row.original_room_name}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-5">
                    {isModified ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#E3DFFF] text-[#1F00A4]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2A14B4]" />
                        Modified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#DCFCE7] text-[#14532D]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
                        Scheduled
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
