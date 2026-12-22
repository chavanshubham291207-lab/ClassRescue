import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  Users,
  DoorOpen,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Bell,
  BarChart3,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTimetable } from '../context/TimetableContext';
import { TimetableTable } from '../components/TimetableTable';

type DivisionKey = 'A' | 'B' | 'C';
const DIVISIONS: { key: DivisionKey; label: string; aliases: string[] }[] = [
  { key: 'A', label: 'Division A', aliases: ['sy-a', 'a', 'div a', 'division a'] },
  { key: 'B', label: 'Division B', aliases: ['sy-b', 'b', 'div b', 'division b'] },
  { key: 'C', label: 'Division C', aliases: ['sy-c', 'c', 'div c', 'division c'] },
];

export function DashboardPage() {
  const { profile } = useAuth();
  const { timetable, teachers, rooms, disruptions, changeHistory } = useTimetable();
  const [activeDivision, setActiveDivision] = useState<DivisionKey>('A');

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const isFaculty = profile?.role === 'faculty';
  const isStudent = profile?.role === 'student';
  const facultyIdentity = profile?.linkedTeacherName || profile?.full_name || '';

  const activeDisruptions = disruptions.filter(
    (d) => d.status === 'pending' || d.status === 'no_solution'
  );
  const availableRooms = rooms.filter((r) => r.is_available);
  const activeTeachers = teachers.filter((t) => t.is_active);

  const currentDiv = DIVISIONS.find((d) => d.key === activeDivision)!;
  const visibleTimetable = isFaculty
    ? timetable.filter((t) => t.teacher_name.toLowerCase() === facultyIdentity.toLowerCase())
    : isStudent && profile?.division
    ? timetable.filter((t) => t.class_name.toLowerCase() === profile.division!.toLowerCase())
    : timetable.filter((t) => currentDiv.aliases.includes(t.class_name.trim().toLowerCase()));

  const timetableHeading = isFaculty
    ? "My Today's Lectures"
    : isStudent
    ? `My Division Timetable (${profile?.division || 'All'})`
    : `${currentDiv.label} — Today's Timetable`;

  const metrics = [
    {
      label: isFaculty ? 'My Lectures Today' : 'Scheduled Lectures',
      value: isFaculty ? visibleTimetable.length : timetable.length,
      icon: CalendarDays,
      color: 'bg-[#EEF2FF] text-[#2A14B4]',
    },
    {
      label: 'Active Faculty',
      value: activeTeachers.length,
      icon: Users,
      color: 'bg-[#DBE1FF] text-[#0051D5]',
    },
    {
      label: 'Available Rooms & Labs',
      value: availableRooms.length,
      icon: DoorOpen,
      color: 'bg-[#DCFCE7] text-[#15803D]',
    },
    {
      label: 'Active Disruptions',
      value: activeDisruptions.length,
      icon: AlertTriangle,
      color: activeDisruptions.length > 0 ? 'bg-[#FEF3C7] text-[#B45309]' : 'bg-[#F3F6FC] text-[#464554]',
    },
  ];

  return (
    <div className="space-y-7">
      {/* Command Center Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#464554]">
              {todayFormatted}
            </p>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize bg-[#EEF2FF] text-[#2A14B4]">
              {profile?.role || 'coordinator'}
              {profile?.division ? ` • ${profile.division}` : ''}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1C30]">
            Welcome back, {profile?.full_name || 'Coordinator'}
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/disruptions"
            className="relative p-2.5 rounded-lg bg-white border border-[#D5D9E4] text-[#464554] hover:bg-[#F3F6FC]"
            title="Notifications & Disruptions"
          >
            <Bell className="w-4 h-4" />
            {activeDisruptions.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#BA1A1A] text-white text-[10px] font-bold flex items-center justify-center">
                {activeDisruptions.length}
              </span>
            )}
          </Link>
          <Link
            to="/assistant"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2A14B4] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors shadow-sm"
          >
            <Sparkles className="w-4 h-4" />
            <span>Open AI Assistant</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Live Metrics */}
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

      {/* AI Command Center + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-xl border border-[#D5D9E4] p-5 shadow-sm flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#2A14B4]">
                AI Command Center
              </span>
              <h2 className="font-display text-lg font-semibold text-[#0B1C30] mt-0.5">
                {activeDisruptions.length > 0
                  ? `${activeDisruptions.length} Active Disruption(s) Need Attention`
                  : 'All Schedules Conflict-Free'}
              </h2>
              <p className="text-sm text-[#464554] mt-1">
                {activeDisruptions.length > 0
                  ? `Latest: "${activeDisruptions[0].raw_message}"`
                  : 'Use the AI Voice & Disruption Assistant to report absences, check room availability, or optimize schedules.'}
              </p>
            </div>
            <Sparkles className="w-6 h-6 text-[#2A14B4] shrink-0" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/assistant"
              className="px-3.5 py-2 rounded-lg bg-[#EEF2FF] text-[#2A14B4] text-xs font-semibold hover:bg-[#E3DFFF]"
            >
              Report Disruption
            </Link>
            <Link
              to="/timetable"
              className="px-3.5 py-2 rounded-lg bg-[#F3F6FC] text-[#0B1C30] text-xs font-semibold hover:bg-[#E2E8F5]"
            >
              View Division Timetables
            </Link>
            <Link
              to="/attendance"
              className="px-3.5 py-2 rounded-lg bg-[#F3F6FC] text-[#0B1C30] text-xs font-semibold hover:bg-[#E2E8F5] inline-flex items-center gap-1"
            >
              <BarChart3 className="w-3.5 h-3.5" /> Check Attendance
            </Link>
          </div>
        </div>

        {/* Recent Activity & Notifications */}
        <div className="bg-white rounded-xl border border-[#D5D9E4] p-5 shadow-sm space-y-3">
          <h2 className="font-display text-base font-semibold text-[#0B1C30]">Recent Activity</h2>
          {changeHistory.length === 0 ? (
            <div className="text-xs text-[#464554] py-4 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
              <span>No recent timetable modifications.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {changeHistory.slice(0, 3).map((ch) => (
                <div key={ch.id} className="text-xs p-2.5 rounded-lg bg-[#F3F6FC] space-y-0.5">
                  <p className="font-semibold text-[#0B1C30]">
                    {ch.class_name} • {ch.subject}
                  </p>
                  <p className="text-[#464554] flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {ch.new_time_slot} • {ch.new_teacher} • {ch.new_room}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Today's Timetable (Division Tabs for Admin/Coordinator) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#0B1C30]">{timetableHeading}</h2>
          {!isFaculty && !isStudent && (
            <div className="flex gap-1.5">
              {DIVISIONS.map((div) => (
                <button
                  key={div.key}
                  type="button"
                  onClick={() => setActiveDivision(div.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    div.key === activeDivision
                      ? 'bg-[#2A14B4] text-white'
                      : 'bg-white text-[#464554] border border-[#D5D9E4] hover:bg-[#F3F6FC]'
                  }`}
                >
                  {div.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <TimetableTable entries={visibleTimetable} />
      </div>
    </div>
  );
}
