import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  CalendarCheck2,
  Clock3,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import NovaxopLogo from '../components/NovaxopLogo';

const CAPABILITIES = [
  {
    icon: Clock3,
    title: 'Smart Attendance Engine',
    desc: 'Instant check-in & check-out with hybrid/remote mode tracking, automatic working-hour calculations, and transparent daily logs.',
    accent: 'text-sky-400 border-sky-500/25 bg-sky-500/10',
  },
  {
    icon: CalendarCheck2,
    title: 'Overlap-Aware Leave Workflow',
    desc: 'Employees submit structured requests with live staffing-overlap advisories—keeping managers in full control without auto-rejections.',
    accent: 'text-blue-400 border-blue-500/25 bg-blue-500/10',
  },
  {
    icon: BarChart3,
    title: 'Timesheets & CSV Analytics',
    desc: 'Daily task logging, weekly manager sign-offs, interactive Recharts workforce visuals, and one-click CSV report exports.',
    accent: 'text-violet-400 border-violet-500/25 bg-violet-500/10',
  },
  {
    icon: Award,
    title: 'Peer & Manager Recognition',
    desc: 'Celebrate excellence, teamwork, and innovation on a dedicated Recognition Wall synced with real-time notifications.',
    accent: 'text-emerald-400 border-emerald-500/25 bg-emerald-500/10',
  },
  {
    icon: Users,
    title: 'Role-Scoped Workforce Hub',
    desc: 'Purpose-built command centers for Employees, Managers, and HR Administrators with strict API-level access control.',
    accent: 'text-indigo-400 border-indigo-500/25 bg-indigo-500/10',
  },
  {
    icon: ShieldCheck,
    title: 'Immutable Security & Audit Trail',
    desc: 'PBKDF2-SHA256 password hashing, JWT authentication, minimal data collection, and traceable audit logs for HR governance.',
    accent: 'text-amber-400 border-amber-500/25 bg-amber-500/10',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#03050C] text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-[#03050C]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <NovaxopLogo showTagline />
          <div className="flex items-center gap-3">
            <Link to="/login" className="nova-btn-secondary px-4 py-2 text-xs sm:text-sm">
              Sign In
            </Link>
            <Link to="/register" className="nova-btn-primary px-4 py-2 text-xs sm:text-sm">
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden px-4 pb-20 pt-16 sm:px-6 lg:pt-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-medium text-blue-300">
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
              Intelligent Workforce Management System
            </div>

            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              People.{' '}
              <span className="bg-gradient-to-r from-sky-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                Performance.
              </span>{' '}
              Progress.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              NOVAXOP unifies smart attendance tracking, overlap-aware leave workflows, weekly
              timesheets, recognition culture, and MySQL-backed workforce analytics inside a
              privacy-first SaaS command center.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to="/login" className="nova-btn-primary px-6 py-3 text-sm">
                Launch Live Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/register" className="nova-btn-secondary px-6 py-3 text-sm">
                Create New Account
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-slate-800/80 pt-8 sm:max-w-lg">
              <div>
                <p className="font-display text-2xl font-bold text-white">3 Roles</p>
                <p className="text-xs text-slate-400">Strict RBAC Dashboards</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-sky-400">9 Modules</p>
                <p className="text-xs text-slate-400">End-to-End HR Suite</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-violet-400">100%</p>
                <p className="text-xs text-slate-400">Human-Led Decisions</p>
              </div>
            </div>
          </div>

          {/* Futuristic Command Preview Card */}
          <div className="lg:col-span-5">
            <div className="nova-card relative overflow-hidden border-slate-700/80 p-6 shadow-glow">
              <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-blue-600/20 blur-3xl" />
              <div className="absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-violet-600/20 blur-3xl" />

              <div className="relative space-y-5">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <p className="text-xs font-medium text-slate-400">WORKFORCE COMMAND</p>
                    <p className="font-display text-lg font-bold text-white">
                      Role-Aware Architecture
                    </p>
                  </div>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] text-emerald-300">
                    LIVE MYSQL + FLASK
                  </span>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      role: 'Employee Portal',
                      desc: 'Check-in/out, leave balances, weekly timesheets & recognition',
                      badge: 'Self-Service',
                      color: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
                    },
                    {
                      role: 'Manager Hub',
                      desc: 'Team attendance, overlap-advised leave approvals & timesheet reviews',
                      badge: 'Team Lead',
                      color: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
                    },
                    {
                      role: 'HR Administrator',
                      desc: 'Org-wide command center, employee CRUD, CSV reports & audit trail',
                      badge: 'Full Governance',
                      color: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
                    },
                  ].map((item) => (
                    <div
                      key={item.role}
                      className="rounded-xl border border-slate-800/90 bg-[#050917]/90 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-semibold text-white">
                          {item.role}
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${item.color}`}>
                          {item.badge}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{item.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-950/25 px-3.5 py-2.5 text-xs text-emerald-200">
                  <Lock className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    Advisory analytics only—managers retain full authority over leave &amp; work approvals.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="border-t border-slate-800/70 bg-[#050816]/60 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.2em] text-blue-400 uppercase">
              Platform Capabilities
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white">
              Everything modern HR teams need in one unified workspace
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="nova-card p-6 transition hover:-translate-y-0.5 hover:border-slate-700"
                >
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${cap.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-white">{cap.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{cap.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Responsible Data Use Banner */}
      <section className="px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="nova-card flex flex-col items-start justify-between gap-6 border-violet-500/25 bg-gradient-to-r from-[#091024] via-[#0B132B] to-[#120F2E] p-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-violet-300 uppercase">
                <UserCheck className="h-4 w-4" />
                Privacy, Fairness &amp; Responsible Governance
              </div>
              <h3 className="mt-2 font-display text-2xl font-bold text-white">
                Built for transparency—never automated judgment.
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                NOVAXOP collects only essential employment fields, restricts sensitive records by role,
                avoids automated employee scoring, and uses staffing-overlap checks strictly as helpful
                manager advisories.
              </p>
            </div>
            <Link to="/login" className="nova-btn-primary shrink-0 px-6 py-3">
              Explore Demo Accounts
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-800/70 px-4 py-8 text-center text-xs text-slate-500 sm:px-6">
        NOVAXOP Intelligent Workforce Management System • People. Performance. Progress.
      </footer>
    </div>
  );
}
