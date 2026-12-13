import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  CalendarOff,
  Clock3,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NovaxopLogo from './NovaxopLogo';
import { RoleBadge } from './UI';

const NAV_ITEMS = [
  {
    to: '/dashboard',
    label: 'Command Center',
    icon: LayoutDashboard,
    roles: ['employee', 'manager', 'hr_admin'],
  },
  {
    to: '/attendance',
    label: 'Smart Attendance',
    icon: Clock3,
    roles: ['employee', 'manager', 'hr_admin'],
  },
  {
    to: '/leaves',
    label: 'Leave Management',
    icon: CalendarOff,
    roles: ['employee', 'manager', 'hr_admin'],
  },
  {
    to: '/timesheets',
    label: 'Timesheets',
    icon: CalendarClock,
    roles: ['employee', 'manager', 'hr_admin'],
  },
  {
    to: '/employees',
    label: 'Employees',
    icon: Users,
    roles: ['manager', 'hr_admin'],
  },
  {
    to: '/departments',
    label: 'Departments',
    icon: Building2,
    roles: ['hr_admin'],
  },
  {
    to: '/recognition',
    label: 'Recognition Wall',
    icon: Award,
    roles: ['employee', 'manager', 'hr_admin'],
  },
  {
    to: '/analytics',
    label: 'Workforce Analytics',
    icon: BarChart3,
    roles: ['manager', 'hr_admin'],
  },
  {
    to: '/notifications',
    label: 'Notification Center',
    icon: Bell,
    roles: ['employee', 'manager', 'hr_admin'],
  },
  {
    to: '/audit-logs',
    label: 'Security & Audit',
    icon: ShieldCheck,
    roles: ['hr_admin'],
  },
  {
    to: '/profile',
    label: 'My Profile',
    icon: UserCircle2,
    roles: ['employee', 'manager', 'hr_admin'],
  },
];

export default function AppShell() {
  const { user, unreadCount, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user?.role));

  const currentItem =
    visibleNav.find((item) => location.pathname.startsWith(item.to)) || visibleNav[0];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between px-4 py-5 border-b border-slate-800/80">
          <NavLink to="/dashboard" onClick={() => setMobileOpen(false)}>
            <NovaxopLogo size="sm" />
          </NavLink>
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-3 py-4">
          <p className="mb-2.5 px-3 text-[10px] font-semibold tracking-[0.18em] text-slate-500 uppercase">
            Workforce Modules
          </p>
          <nav className="space-y-1">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-600/25 via-indigo-600/15 to-violet-600/15 text-white border border-blue-500/30 shadow-sm'
                        : 'text-slate-400 hover:bg-slate-900/70 hover:text-slate-100 border border-transparent'
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </span>
                  {item.to === '/notifications' && unreadCount > 0 && (
                    <span className="rounded-full bg-blue-500 px-2 py-0.5 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="border-t border-slate-800/80 p-3">
        <div className="rounded-xl border border-slate-800 bg-[#050917] p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 font-display text-xs font-bold text-white">
              {user?.full_name
                ?.split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{user?.full_name}</p>
              <p className="truncate font-mono text-[11px] text-slate-400">
                {user?.employee_code}
              </p>
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <RoleBadge role={user?.role} />
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 transition hover:bg-rose-500/10 hover:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              Exit
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#03050C] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-[#060B1A]/95 backdrop-blur-xl lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 border-r border-slate-800 bg-[#060B1A]">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-800/80 bg-[#050816]/80 px-4 py-3.5 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-slate-300 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-display text-lg font-bold tracking-tight text-white">
                {currentItem?.label || 'NOVAXOP'}
              </h1>
              <p className="hidden text-xs text-slate-400 sm:block">
                {user?.department_name || 'Organization'} • {user?.designation}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-slate-800 bg-slate-900/80 px-3 py-1 font-mono text-xs text-slate-300 md:inline-block">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
            <button
              onClick={() => navigate('/notifications')}
              className="relative rounded-xl border border-slate-800 bg-slate-900/70 p-2 text-slate-300 transition hover:border-blue-500/40 hover:text-white"
              title="Notification Center"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
