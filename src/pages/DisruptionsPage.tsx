import { AlertTriangle } from 'lucide-react';
import { useTimetable } from '../context/TimetableContext';

export function DisruptionsPage() {
  const { disruptions } = useTimetable();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#0B1C30]">Disruptions</h1>
        <p className="text-sm text-[#464554] mt-1">
          Log of all reported faculty and room disruptions.
        </p>
      </div>

      {disruptions.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#D5D9E4] p-10 text-center text-sm text-[#464554]">
          <AlertTriangle className="w-8 h-8 text-[#777586] mx-auto mb-2" />
          No disruptions reported yet. Use the AI Assistant to report one.
        </div>
      ) : (
        <div className="space-y-3">
          {disruptions.map((d) => (
            <div
              key={d.id}
              className="bg-white rounded-xl border border-[#D5D9E4] p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div>
                <p className="text-sm font-semibold text-[#0B1C30]">"{d.raw_message}"</p>
                <p className="text-xs text-[#464554] mt-1">
                  Resource: <span className="font-semibold">{d.resource_name}</span> ({d.resource_type}) • Start:{' '}
                  <span className="font-mono-code">{d.start_time}</span>
                </p>
              </div>
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold capitalize self-start sm:self-center ${
                  d.status === 'resolved'
                    ? 'bg-[#DCFCE7] text-[#14532D]'
                    : d.status === 'no_solution'
                    ? 'bg-[#FFDAD6] text-[#93000A]'
                    : 'bg-[#FEF3C7] text-[#78350F]'
                }`}
              >
                {d.status.replace('_', ' ')}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
