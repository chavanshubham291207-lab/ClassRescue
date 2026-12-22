import { RotateCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTimetable } from '../context/TimetableContext';
import { isSupabaseConfigured } from '../lib/supabase';

export function SettingsPage() {
  const { profile, isDemoMode } = useAuth();
  const { resetDemoData } = useTimetable();

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#0B1C30]">Settings</h1>
        <p className="text-sm text-[#464554] mt-1">
          Coordinator profile and system configuration status.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-[#D5D9E4] p-6 shadow-sm space-y-4">
        <h2 className="font-display font-semibold text-base text-[#0B1C30]">Coordinator Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-[#464554]">Name</p>
            <p className="font-semibold">{profile?.full_name || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-[#464554]">Email</p>
            <p className="font-semibold">{profile?.email || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-[#464554]">Role</p>
            <p className="font-semibold capitalize">{profile?.role || 'coordinator'}</p>
          </div>
          <div>
            <p className="text-xs text-[#464554]">Department</p>
            <p className="font-semibold">{profile?.department || 'Computer Science & Engineering'}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-[#D5D9E4] p-6 shadow-sm space-y-4">
        <h2 className="font-display font-semibold text-base text-[#0B1C30]">System Status</h2>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-[#464554]">Supabase Database & Auth</span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                isSupabaseConfigured
                  ? 'bg-[#DCFCE7] text-[#14532D]'
                  : 'bg-[#FEF3C7] text-[#78350F]'
              }`}
            >
              {isSupabaseConfigured ? 'Connected' : 'Demo Mode (Local)'}
            </span>
          </div>
        </div>

        {isDemoMode && (
          <div className="pt-3 border-t border-[#D5D9E4]">
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F3F6FC] hover:bg-[#E2E8F5] text-[#0B1C30] text-sm font-semibold transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Demo Timetable</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
