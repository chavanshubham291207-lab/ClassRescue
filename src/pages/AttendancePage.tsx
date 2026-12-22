import { useState } from 'react';
import { BarChart3, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

interface SubjectAttendance {
  id: string;
  subject: string;
  className: string;
  attended: number;
  total: number;
  remaining: number;
  threshold: number;
}

const INITIAL_ATTENDANCE: SubjectAttendance[] = [
  { id: 'a1', subject: 'DSA', className: 'SY-A', attended: 26, total: 32, remaining: 8, threshold: 75 },
  { id: 'a2', subject: 'DBMS Lab', className: 'SY-A', attended: 10, total: 16, remaining: 4, threshold: 75 },
  { id: 'a3', subject: 'Maths', className: 'SY-B', attended: 18, total: 28, remaining: 10, threshold: 75 },
  { id: 'a4', subject: 'OS', className: 'SY-B', attended: 22, total: 26, remaining: 6, threshold: 75 },
];

export function AttendancePage() {
  const [records, setRecords] = useState<SubjectAttendance[]>(INITIAL_ATTENDANCE);
  const [threshold, setThreshold] = useState(75);

  function markPresent(id: string) {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === id && r.remaining > 0
          ? { ...r, attended: r.attended + 1, total: r.total + 1, remaining: r.remaining - 1 }
          : r
      )
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#0B1C30]">
            Predictive Attendance Intelligence
          </h1>
          <p className="text-sm text-[#464554] mt-1">
            Subject-wise attendance analytics and shortage risk forecasts based on remaining scheduled lectures.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-lg border border-[#D5D9E4]">
          <label className="text-xs font-semibold text-[#464554]">Threshold:</label>
          <select
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="text-xs font-semibold text-[#2A14B4] bg-transparent focus:outline-none"
          >
            <option value={70}>70%</option>
            <option value={75}>75%</option>
            <option value={80}>80%</option>
          </select>
        </div>
      </div>

      <div className="p-3.5 rounded-xl bg-[#EEF2FF] border border-[#C3C0FF] text-xs text-[#1E1B4B] flex items-center gap-2">
        <Info className="w-4 h-4 shrink-0 text-[#2A14B4]" />
        <span>
          Predictions are statistical estimates based on current attendance and remaining scheduled lectures—not guaranteed outcomes.
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {records.map((r) => {
          const currentPct = r.total > 0 ? Math.round((r.attended / r.total) * 100) : 0;
          const maxPossiblePct = Math.round(((r.attended + r.remaining) / (r.total + r.remaining)) * 100);
          const neededToMeet = Math.max(
            0,
            Math.ceil((threshold / 100) * (r.total + r.remaining)) - r.attended
          );
          const atRisk = currentPct < threshold;
          const impossible = maxPossiblePct < threshold;

          return (
            <div key={r.id} className="bg-white rounded-xl border border-[#D5D9E4] p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display font-semibold text-base text-[#0B1C30]">
                    {r.subject} ({r.className})
                  </h3>
                  <p className="text-xs text-[#464554]">
                    Attended {r.attended}/{r.total} • {r.remaining} lectures remaining
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    impossible
                      ? 'bg-[#FFDAD6] text-[#93000A]'
                      : atRisk
                      ? 'bg-[#FEF3C7] text-[#78350F]'
                      : 'bg-[#DCFCE7] text-[#14532D]'
                  }`}
                >
                  {atRisk ? <AlertTriangle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  {currentPct}%
                </span>
              </div>

              <div className="w-full h-2.5 bg-[#F3F6FC] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    impossible ? 'bg-[#BA1A1A]' : atRisk ? 'bg-[#B45309]' : 'bg-[#15803D]'
                  }`}
                  style={{ width: `${Math.min(100, currentPct)}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-[#464554] flex items-center gap-1">
                  <BarChart3 className="w-3.5 h-3.5 text-[#2A14B4]" />
                  {impossible
                    ? `Max reachable: ${maxPossiblePct}% (below ${threshold}%)`
                    : neededToMeet > 0
                    ? `Need ${neededToMeet} of ${r.remaining} remaining to reach ${threshold}%`
                    : `On track (max reachable: ${maxPossiblePct}%)`}
                </span>
                <button
                  type="button"
                  onClick={() => markPresent(r.id)}
                  disabled={r.remaining === 0}
                  className="text-xs font-semibold text-[#0051D5] hover:underline disabled:opacity-40"
                >
                  + Simulate Present
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
