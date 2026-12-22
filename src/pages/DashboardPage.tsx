import { Link } from 'react-router-dom';
import { CalendarDays, Users, DoorOpen, AlertTriangle, Sparkles, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTimetable } from '../context/TimetableContext';
import { TimetableTable } from '../components/TimetableTable';

export function DashboardPage() {
  const { profile } = useAuth();
  const { timetable, teachers, rooms, disruptions } = useTimetable();

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const activeDisruptions = disruptions.filter((d) => d.status === 'pending' || d.status === 'no_solution').length;
  const availableRooms = rooms.filter((r) => r.is_available).length;

  const metrics = [
    {
      label: 'Total Scheduled Classes',
      value: timetable.length,
      icon: CalendarDays,
      color: 'bg-[#EEF2FF] text-[#2A14B4]',
    },
    {
      label: 'Total Teachers',
      value: teachers.length,
      icon: Users,
      color: 'bg-[#DBE1FF] text-[#0051D5]',
    },
    {
      label: 'Available Rooms',
      value: availableRooms,
      icon: DoorOpen,
      color: 'bg-[#DCFCE7] text-[#15803D]',
    },
    {
      label: 'Active Disruptions',
      value: activeDisruptions,
      icon: AlertTriangle,
      color: activeDisruptions > 0 ? 'bg-[#FEF3C7] text-[#B45309]' : 'bg-[#F3F6FC] text-[#464554]',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#464554] mb-1">
            {todayFormatted}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1C30]">
            Welcome back, {profile?.full_name || 'Coordinator'}
          </h1>
        </div>

        <Link
          to="/assistant"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2A14B4] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors shadow-sm"
        >
          <Sparkles className="w-4 h-4" />
          <span>Report Disruption</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.label}
              className="bg-white rounded-xl border border-[#D5D9E4] p-5 shadow-sm flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-[#464554] mb-1">{m.label}</p>
                <p className="font-display text-3xl font-semibold text-[#0B1C30] tabular-nums">
                  {m.value}
                </p>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${m.color}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Today's Timetable */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[#0B1C30]">Today's Timetable</h2>
          <Link to="/timetable" className="text-sm font-semibold text-[#0051D5] hover:underline">
            View full schedule
          </Link>
        </div>
        <TimetableTable entries={timetable} />
      </div>
    </div>
  );
}
