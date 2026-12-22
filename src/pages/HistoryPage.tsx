import { useState } from 'react';
import { History, Copy, Check } from 'lucide-react';
import { useTimetable } from '../context/TimetableContext';

export function HistoryPage() {
  const { changeHistory } = useTimetable();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function handleCopy(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#0B1C30]">Change History</h1>
        <p className="text-sm text-[#464554] mt-1">
          Audit trail of approved timetable rescues and student announcements.
        </p>
      </div>

      {changeHistory.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#D5D9E4] p-10 text-center text-sm text-[#464554]">
          <History className="w-8 h-8 text-[#777586] mx-auto mb-2" />
          No schedule changes applied yet.
        </div>
      ) : (
        <div className="space-y-4">
          {changeHistory.map((ch) => (
            <div
              key={ch.id}
              className="bg-white rounded-xl border border-[#D5D9E4] p-5 shadow-sm space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <h3 className="font-display font-semibold text-base text-[#0B1C30]">
                  {ch.class_name} — {ch.subject}
                </h3>
                <span className="text-xs text-[#464554]">
                  {new Date(ch.created_at).toLocaleString()}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-[#F3F6FC] p-3 rounded-lg">
                <div>
                  <span className="text-[#464554]">Time:</span>{' '}
                  <span className="line-through text-[#464554]">{ch.old_time_slot}</span> →{' '}
                  <span className="font-mono-code font-semibold text-[#2A14B4]">{ch.new_time_slot}</span>
                </div>
                <div>
                  <span className="text-[#464554]">Faculty:</span>{' '}
                  <span className="line-through text-[#464554]">{ch.old_teacher}</span> →{' '}
                  <span className="font-semibold text-[#2A14B4]">{ch.new_teacher}</span>
                </div>
                <div>
                  <span className="text-[#464554]">Room:</span>{' '}
                  <span className="line-through text-[#464554]">{ch.old_room}</span> →{' '}
                  <span className="font-mono-code font-semibold text-[#2A14B4]">{ch.new_room}</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#D5D9E4]">
                <p className="text-sm text-[#0B1C30]">{ch.announcement_text}</p>
                <button
                  type="button"
                  onClick={() => handleCopy(ch.id, ch.announcement_text)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0051D5] hover:underline shrink-0"
                >
                  {copiedId === ch.id ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy Notice
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
