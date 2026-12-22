import { useEffect, useState } from 'react';
import { Search, UserCheck, UserX, Users, X, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { DEMO_STUDENTS, type DivisionKey } from '../lib/demoAttendanceData';

type AttendanceStatus = 'Present' | 'Absent';

interface StudentRow {
  id: string;
  full_name: string;
  roll_number: string;
  rbt_number: string;
  division: DivisionKey;
  parent_contact: string;
}

interface AttendanceRecord {
  id: string;
  student_id: string;
  status: AttendanceStatus;
  marked_by_name: string;
  updated_at: string;
}

const PAGE_SIZE = 15;

export function AttendancePage() {
  const { profile, user } = useAuth();
  const [division, setDivision] = useState<DivisionKey>('A');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedSubject, setSelectedSubject] = useState('DSA');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | AttendanceStatus>('All');
  const [page, setPage] = useState(1);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceRecord>>({});
  const [isDemoFallback, setIsDemoFallback] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentRow | null>(null);

  const canViewParentContact = profile?.role !== 'student';

  function loadDemoDivision(div: DivisionKey) {
    const divStudents = DEMO_STUDENTS.filter((s) => s.division === div);
    setStudents(divStudents);
    const map: Record<string, AttendanceRecord> = {};
    for (const s of divStudents) {
      map[s.id] = {
        id: `att-${s.id}`,
        student_id: s.id,
        status: s.defaultStatus,
        marked_by_name: 'Demo Coordinator',
        updated_at: new Date().toISOString(),
      };
    }
    setAttendanceMap(map);
    setIsDemoFallback(true);
  }

  useEffect(() => {
    setPage(1);
    async function loadDivisionData() {
      if (!isSupabaseConfigured || !supabase || !user) {
        loadDemoDivision(division);
        return;
      }
      setLoading(true);
      try {
        const { data: studData, error } = await supabase
          .from('students')
          .select('*')
          .eq('division', division)
          .order('roll_number');

        if (error || !studData || studData.length === 0) {
          loadDemoDivision(division);
          return;
        }

        const { data: attData } = await supabase
          .from('student_attendance')
          .select('*')
          .eq('division', division)
          .eq('attendance_date', selectedDate)
          .eq('subject', selectedSubject);

        setStudents(studData as StudentRow[]);
        const map: Record<string, AttendanceRecord> = {};
        for (const row of (attData as AttendanceRecord[]) || []) {
          map[row.student_id] = row;
        }
        setAttendanceMap(map);
        setIsDemoFallback(false);
      } finally {
        setLoading(false);
      }
    }
    loadDivisionData();
  }, [division, selectedDate, selectedSubject, user]);

  const filteredStudents = students.filter((s) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      s.full_name.toLowerCase().includes(q) ||
      s.roll_number.toLowerCase().includes(q) ||
      s.rbt_number.toLowerCase().includes(q);
    const currentStatus: AttendanceStatus = attendanceMap[s.id]?.status || 'Present';
    const matchesStatus = statusFilter === 'All' || currentStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const paginatedStudents = filteredStudents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const divisionTotal = students.length;
  const presentCount = students.filter((s) => attendanceMap[s.id]?.status === 'Present').length;
  const absentCount = students.filter((s) => attendanceMap[s.id]?.status === 'Absent').length;
  const attendancePct = divisionTotal > 0 ? Math.round((presentCount / divisionTotal) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-semibold text-[#0B1C30]">
              Division-Wise Student Attendance
            </h1>
            {isDemoFallback && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FEF3C7] text-[#78350F]">
                DEMO MODE (228 Students)
              </span>
            )}
          </div>
          <p className="text-sm text-[#464554] mt-1">
            Total Enrolled: {isDemoFallback ? 228 : divisionTotal} • Division {division}: {divisionTotal} students
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#D5D9E4] bg-white text-xs font-semibold"
          />
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#D5D9E4] bg-white text-xs font-semibold"
          >
            <option value="DSA">DSA</option>
            <option value="FLAT">FLAT</option>
            <option value="SEQA">SEQA</option>
            <option value="UHV">UHV</option>
            <option value="CN">CN</option>
            <option value="Practical Lab">Practical Lab</option>
          </select>
        </div>
      </div>

      {/* Division Tabs */}
      <div className="flex gap-2 border-b border-[#D5D9E4] pb-3">
        {(['A', 'B', 'C'] as DivisionKey[]).map((div) => (
          <button
            key={div}
            type="button"
            onClick={() => setDivision(div)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              division === div
                ? 'bg-[#2A14B4] text-white'
                : 'bg-white text-[#464554] border border-[#D5D9E4] hover:bg-[#F3F6FC]'
            }`}
          >
            Division {div} (76)
          </button>
        ))}
      </div>

      {/* Division Overview Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-[#D5D9E4] p-4 shadow-sm">
          <p className="text-xs text-[#464554] flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Division {division}</p>
          <p className="font-display text-2xl font-semibold text-[#0B1C30] mt-1">{divisionTotal}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#D5D9E4] p-4 shadow-sm">
          <p className="text-xs text-[#15803D] flex items-center gap-1"><UserCheck className="w-3.5 h-3.5" /> Present</p>
          <p className="font-display text-2xl font-semibold text-[#15803D] mt-1">{presentCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#D5D9E4] p-4 shadow-sm">
          <p className="text-xs text-[#BA1A1A] flex items-center gap-1"><UserX className="w-3.5 h-3.5" /> Absent</p>
          <p className="font-display text-2xl font-semibold text-[#BA1A1A] mt-1">{absentCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-[#D5D9E4] p-4 shadow-sm">
          <p className="text-xs text-[#2A14B4] font-semibold">Attendance %</p>
          <p className="font-display text-2xl font-semibold text-[#2A14B4] mt-1">{attendancePct}%</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#777586] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by student name, roll number, or RBT number..."
            className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#D5D9E4] bg-white text-sm"
          />
        </div>
        <div className="flex gap-1.5">
          {(['All', 'Present', 'Absent'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-2 rounded-lg text-xs font-semibold ${
                statusFilter === st
                  ? 'bg-[#2A14B4] text-white'
                  : 'bg-white text-[#464554] border border-[#D5D9E4]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-[#D5D9E4] shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#464554] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading Division {division}...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F3F6FC] border-b border-[#D5D9E4] text-xs font-semibold uppercase text-[#464554]">
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4">RBT No</th>
                  <th className="py-3 px-4">Division</th>
                  {canViewParentContact && <th className="py-3 px-4">Parent Mobile</th>}
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5D9E4]">
                {paginatedStudents.map((s) => {
                  const status: AttendanceStatus = attendanceMap[s.id]?.status || 'Present';
                  return (
                    <tr key={s.id} className="hover:bg-[#F3F6FC]/60">
                      <td className="py-3 px-4 font-semibold text-[#0B1C30]">
                        <button type="button" onClick={() => setSelectedStudent(s)} className="hover:underline text-left">
                          {s.full_name}
                        </button>
                      </td>
                      <td className="py-3 px-4 font-mono-code">{s.roll_number}</td>
                      <td className="py-3 px-4 font-mono-code">{s.rbt_number}</td>
                      <td className="py-3 px-4">Div {s.division}</td>
                      {canViewParentContact && <td className="py-3 px-4 font-mono-code text-xs">{s.parent_contact}</td>}
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            status === 'Present' ? 'bg-[#DCFCE7] text-[#14532D]' : 'bg-[#FFDAD6] text-[#93000A]'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-[#D5D9E4] flex items-center justify-between text-xs text-[#464554]">
          <span>
            Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filteredStudents.length)} of {filteredStudents.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="p-1.5 rounded border border-[#D5D9E4] disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 font-semibold">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded border border-[#D5D9E4] disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Student Details Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D5D9E4] max-w-md w-full p-6 space-y-4 shadow-lg">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#0B1C30]">{selectedStudent.full_name}</h3>
              <button type="button" onClick={() => setSelectedStudent(null)}>
                <X className="w-5 h-5 text-[#464554]" />
              </button>
            </div>
            <div className="space-y-2 text-sm">
              <p><span className="text-[#464554]">Roll Number:</span> <span className="font-mono-code font-semibold">{selectedStudent.roll_number}</span></p>
              <p><span className="text-[#464554]">RBT Number:</span> <span className="font-mono-code font-semibold">{selectedStudent.rbt_number}</span></p>
              <p><span className="text-[#464554]">Division:</span> Division {selectedStudent.division}</p>
              {canViewParentContact && (
                <p><span className="text-[#464554]">Parent Mobile:</span> <span className="font-mono-code font-semibold">{selectedStudent.parent_contact}</span></p>
              )}
              <p><span className="text-[#464554]">Status ({selectedDate}):</span> <span className="font-semibold">{attendanceMap[selectedStudent.id]?.status || 'Present'}</span></p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
