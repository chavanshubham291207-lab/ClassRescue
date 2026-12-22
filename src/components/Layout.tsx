import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  Sparkles,
  AlertTriangle,
  History,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  BarChart3,
  DoorOpen,
  MessageSquareWarning,
  MapPin,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/timetable', label: "Today's Timetable", icon: CalendarDays },
  { to: '/assistant', label: 'AI Assistant', icon: Sparkles },
  { to: '/attendance', label: 'Attendance', icon: BarChart3 },
  { to: '/bookings', label: 'Room Bookings', icon: DoorOpen },
  { to: '/campus-map', label: 'Campus Map', icon: MapPin },
  { to: '/grievances', label: 'Grievances', icon: MessageSquareWarning },
  { to: '/disruptions', label: 'Disruptions', icon: AlertTriangle },
  { to: '/history', label: 'Change History', icon: History },
  { to: '/resources', label: 'Teachers & Rooms', icon: Users },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { profile, signOut, isDemoMode } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await signOut();
    navigate('/login');
  }

  return (
    <div className="min-h-screen flex bg-[#F8F9FF] text-[#0B1C30]">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-30 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* 256px Persistent Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-[#D5D9E4] flex flex-col transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-6 flex items-center justify-between border-b border-[#D5D9E4]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#2A14B4] flex items-center justify-center text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-semibold text-lg tracking-tight text-[#0B1C30]">
                ClassRescue
              </span>
            </div>
          </div>
          <button
            className="lg:hidden p-1 text-[#464554]"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isDemoMode && (
          <div className="mx-4 mt-4 px-3 py-2 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] text-[#78350F] text-xs font-medium">
            Demo Mode Active (Local Sample Data)
          </div>
        )}

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#EEF2FF] text-[#2A14B4] font-semibold'
                      : 'text-[#464554] hover:bg-[#F3F6FC] hover:text-[#0B1C30]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#D5D9E4]">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-[#E3DFFF] text-[#2A14B4] flex items-center justify-center font-semibold text-sm">
              {profile?.full_name?.charAt(0) || 'C'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#0B1C30] truncate">
                {profile?.full_name || 'Coordinator'}
              </p>
              <p className="text-xs text-[#464554] truncate">{profile?.email}</p>
            </div>
          </div>
          <button
            onClick={toggleTheme}
            className="w-full mb-2 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#464554] hover:bg-[#F3F6FC] transition-colors border border-[#D5D9E4]"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{theme === 'dark' ? 'Light Theme' : 'Dark Theme'}</span>
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-[#464554] hover:bg-[#FFDAD6]/40 hover:text-[#BA1A1A] transition-colors border border-[#D5D9E4]"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden h-14 bg-white border-b border-[#D5D9E4] px-4 flex items-center justify-between">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-lg text-[#464554] hover:bg-[#F3F6FC]"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-display font-semibold text-base text-[#0B1C30]">ClassRescue</span>
          <div className="w-9" />
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
