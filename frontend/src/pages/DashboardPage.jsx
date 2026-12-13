import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  Bell,
  CalendarClock,
  CalendarOff,
  CheckCircle2,
  Clock3,
  LogIn,
  LogOut,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingState, StatCard, StatusBadge } from '../components/UI';

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#091024',
  border: '1px solid rgba(59, 130, 246, 0.3)',
  borderRadius: '12px',
  color: '#F1F5F9',
  fontSize: '12px',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [attStatus, setAttStatus] = useState(null);
  const [workMode, setWorkMode] = useState('hybrid');
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(false);

  const fetchOverview = useCallback(async () => {
    try {
      const [ov, status] = await Promise.all([
        apiRequest('/api/dashboard/overview'),
        apiRequest('/api/attendance/status'),
      ]);
      setData(ov);
      setAttStatus(status);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleCheckIn = async () => {
    setBusyAction(true);
    try {
      const res = await apiRequest('/api/attendance/check-in', {
        method: 'POST',
        body: { work_mode: workMode },
      });
      showToast(res.message);
      await fetchOverview();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleCheckOut = async () => {
    setBusyAction(true);
    try {
      const res = await apiRequest('/api/attendance/check-out', {
        method: 'POST',
      });
      showToast(res.message);
      await fetchOverview();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleQuickLeaveReview = async (leaveId, action) => {
    try {
      const res = await apiRequest(`/api/leaves/${leaveId}/review`, {
        method: 'POST',
        body: { action },
      });
      showToast(res.message);
      fetchOverview();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading || !data) {
    return <LoadingState message="Synchronizing NOVAXOP Command Center..." />;
  }

  const { kpis } = data;

  // ============================================================================
  // EMPLOYEE DASHBOARD
  // ============================================================================
  if (user?.role === 'employee') {
    const state = attStatus?.state || 'not_checked_in';
    const todayRec = attStatus?.record;

    return (
      <div className="space-y-6">
        {/* Hero Greeting & Attendance Widget */}
        <div className="nova-card relative overflow-hidden border-blue-500/25 bg-gradient-to-br from-[#0B1433] via-[#091024] to-[#130D2E] p-6">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <p className="text-xs font-semibold tracking-wider text-sky-400 uppercase">
                Employee Command Workspace
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},{' '}
                {user.full_name}
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                {user.department_name} • {user.designation} • ID:{' '}
                <span className="font-mono text-sky-300">{user.employee_code}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-[#050917]/90 p-4">
              <div>
                <p className="text-[11px] font-medium text-slate-400 uppercase">Today&apos;s Status</p>
                <div className="mt-1 flex items-center gap-2">
                  <StatusBadge status={state} />
                  {todayRec?.check_in && (
                    <span className="font-mono text-xs text-slate-300">
                      In: {new Date(todayRec.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                  {todayRec?.working_hours > 0 && (
                    <span className="font-mono text-xs text-emerald-400">
                      ({todayRec.working_hours}h)
                    </span>
                  )}
                </div>
              </div>

              {state === 'not_checked_in' && (
                <div className="flex items-center gap-2">
                  <select
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value)}
                    className="nova-input w-28 py-2 text-xs"
                  >
                    <option value="hybrid">Hybrid</option>
                    <option value="onsite">Onsite</option>
                    <option value="remote">Remote</option>
                  </select>
                  <button
                    onClick={handleCheckIn}
                    disabled={busyAction}
                    className="nova-btn-primary py-2 text-xs"
                  >
                    <LogIn className="h-4 w-4" />
                    Check In
                  </button>
                </div>
              )}

              {state === 'checked_in' && (
                <button
                  onClick={handleCheckOut}
                  disabled={busyAction}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-orange-500 px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110"
                >
                  <LogOut className="h-4 w-4" />
                  Check Out
                </button>
              )}

              {state === 'checked_out' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  Shift Completed
                </span>
              )}
            </div>
          </div>
        </div>

        {/* KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Annual Leave Balance"
            value={`${data.leave_balances?.Annual ?? 0}d`}
            subtitle="Available paid annual days"
            icon={CalendarOff}
            accent="blue"
          />
          <StatCard
            title="Sick & Casual Balance"
            value={`${(data.leave_balances?.Sick ?? 0) + (data.leave_balances?.Casual ?? 0)}d`}
            subtitle={`${data.leave_balances?.Sick ?? 0}d Sick • ${data.leave_balances?.Casual ?? 0}d Casual`}
            icon={CalendarClock}
            accent="violet"
          />
          <StatCard
            title="Pending Requests"
            value={kpis.pending_leaves + kpis.pending_timesheets}
            subtitle={`${kpis.pending_leaves} leaves • ${kpis.pending_timesheets} timesheets`}
            icon={Clock3}
            accent="amber"
          />
          <StatCard
            title="Unread Alerts"
            value={kpis.unread_notifications}
            subtitle="Updates in Notification Center"
            icon={Bell}
            accent="emerald"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Personal Attendance History */}
          <div className="nova-card p-6 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-white">
                  Recent Personal Attendance
                </h3>
                <p className="text-xs text-slate-400">Your latest check-ins and logged hours</p>
              </div>
              <Link to="/attendance" className="text-xs font-semibold text-blue-400 hover:text-blue-300">
                Full History →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-2.5 font-medium">Date</th>
                    <th className="pb-2.5 font-medium">Check In</th>
                    <th className="pb-2.5 font-medium">Check Out</th>
                    <th className="pb-2.5 font-medium">Hours</th>
                    <th className="pb-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {data.my_recent_attendance.map((rec) => (
                    <tr key={rec.id} className="text-slate-200">
                      <td className="py-2.5 font-mono">{rec.attendance_date}</td>
                      <td className="py-2.5 font-mono text-slate-300">
                        {rec.check_in
                          ? new Date(rec.check_in).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </td>
                      <td className="py-2.5 font-mono text-slate-300">
                        {rec.check_out
                          ? new Date(rec.check_out).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '—'}
                      </td>
                      <td className="py-2.5 font-mono text-sky-300">
                        {rec.working_hours ? `${rec.working_hours}h` : '—'}
                      </td>
                      <td className="py-2.5">
                        <StatusBadge status={rec.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recognition Received & Notifications */}
          <div className="space-y-6 lg:col-span-5">
            <div className="nova-card p-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-white">
                  Recognition Received
                </h3>
                <Link to="/recognition" className="text-xs font-semibold text-violet-400 hover:text-violet-300">
                  Wall →
                </Link>
              </div>
              {data.my_recognitions.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No recognitions received yet. Keep up the great momentum!
                </p>
              ) : (
                <div className="space-y-3">
                  {data.my_recognitions.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl border border-violet-500/20 bg-violet-950/20 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300">
                          <Award className="h-3.5 w-3.5" />
                          {rec.title}
                        </span>
                        <span className="rounded-full border border-violet-500/30 px-2 py-0.5 text-[10px] text-violet-200">
                          {rec.category}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-300">{rec.message}</p>
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        From {rec.sender_name}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="nova-card p-6">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-white">Quick Actions</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Link to="/leaves" className="nova-btn-secondary justify-start text-xs">
                  <CalendarOff className="h-4 w-4 text-blue-400" />
                  Request Leave
                </Link>
                <Link to="/timesheets" className="nova-btn-secondary justify-start text-xs">
                  <CalendarClock className="h-4 w-4 text-violet-400" />
                  Log Timesheet
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // MANAGER & HR ADMINISTRATOR COMMAND CENTER
  // ============================================================================
  const isHR = user?.role === 'hr_admin';

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title={isHR ? 'Total Workforce' : 'Direct Team Size'}
          value={kpis.total_employees}
          subtitle={`${kpis.attendance_rate}% active check-in rate today`}
          icon={Users}
          accent="blue"
        />
        <StatCard
          title="Present Today"
          value={kpis.present_employees}
          subtitle="Checked in (onsite / hybrid / remote)"
          icon={UserCheck}
          accent="emerald"
        />
        <StatCard
          title="Absent / Not Checked In"
          value={kpis.absent_employees}
          subtitle={`${kpis.on_leave_today} on approved leave today`}
          icon={UserX}
          accent="amber"
        />
        <StatCard
          title="Pending Leave Requests"
          value={kpis.pending_leaves}
          subtitle={`${kpis.pending_timesheets} timesheets awaiting review`}
          icon={CalendarOff}
          accent="violet"
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="nova-card p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-white">
                7-Day Attendance Overview
              </h3>
              <p className="text-xs text-slate-400">
                Daily check-ins, late arrivals, and absences
              </p>
            </div>
            <Link to="/analytics" className="text-xs font-semibold text-blue-400 hover:text-blue-300">
              Full Analytics →
            </Link>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.attendance_trend}>
                <defs>
                  <linearGradient id="presentGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="lateGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="date" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Area
                  type="monotone"
                  dataKey="present"
                  name="On Time"
                  stroke="#3B82F6"
                  strokeWidth={2}
                  fill="url(#presentGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="late"
                  name="Late"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  fill="url(#lateGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="nova-card p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Department Workforce Stats
              </h3>
              <p className="text-xs text-slate-400">Headcount vs present today</p>
            </div>
            {isHR && (
              <Link to="/departments" className="text-xs font-semibold text-violet-400 hover:text-violet-300">
                Manage →
              </Link>
            )}
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.department_stats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="code" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                <Bar dataKey="employees" name="Total Staff" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                <Bar
                  dataKey="present_today"
                  name="Present Today"
                  fill="#8B5CF6"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Role-Specific Bottom Sections */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Pending Leave Approvals (Manager & HR) */}
        <div className="nova-card p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Pending Leave Approvals
              </h3>
              <p className="text-xs text-slate-400">
                Human managers make final decisions—overlap warnings are advisory
              </p>
            </div>
            <Link to="/leaves" className="text-xs font-semibold text-blue-400 hover:text-blue-300">
              All Leaves →
            </Link>
          </div>

          {data.pending_leave_items.length === 0 ? (
            <p className="rounded-xl border border-slate-800 bg-[#050917] p-6 text-center text-xs text-slate-400">
              No pending leave requests in your queue.
            </p>
          ) : (
            <div className="space-y-3">
              {data.pending_leave_items.map((lr) => (
                <div
                  key={lr.id}
                  className="rounded-xl border border-slate-800 bg-[#050917]/90 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white">
                          {lr.employee_name}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                          {lr.leave_type}
                        </span>
                        <span className="font-mono text-xs text-sky-400">
                          {lr.total_days}d
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-xs text-slate-400">
                        {lr.start_date} → {lr.end_date} • {lr.department_name}
                      </p>
                      <p className="mt-1 text-xs text-slate-300">{lr.reason}</p>
                    </div>

                    {lr.user_id !== user.id && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleQuickLeaveReview(lr.id, 'approve')}
                          className="rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleQuickLeaveReview(lr.id, 'reject')}
                          className="rounded-lg border border-rose-500/30 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>

                  {lr.overlap_warning && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span>{lr.overlap_warning}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Panel: Team Snapshot (Manager) OR Recent Audit Activities (HR) */}
        <div className="nova-card p-6 lg:col-span-5">
          {user?.role === 'manager' ? (
            <>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    Team Attendance Today
                  </h3>
                  <p className="text-xs text-slate-400">Live status of your direct reports</p>
                </div>
                <Link to="/recognition" className="text-xs font-semibold text-violet-400 hover:text-violet-300">
                  Recognize →
                </Link>
              </div>
              <div className="space-y-2.5">
                {data.team_snapshot.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-[#050917]/80 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-xs font-semibold text-white">{member.full_name}</p>
                      <p className="text-[11px] text-slate-400">{member.designation}</p>
                    </div>
                    <StatusBadge status={member.today_status} />
                  </div>
                ))}
              </div>
              {data.pending_timesheet_items.length > 0 && (
                <div className="mt-5 border-t border-slate-800 pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-200">
                      {data.pending_timesheet_items.length} Timesheet(s) Awaiting Review
                    </span>
                    <Link
                      to="/timesheets"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300"
                    >
                      Review <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    Recent Audit Activities
                  </h3>
                  <p className="text-xs text-slate-400">Traceable workforce &amp; security events</p>
                </div>
                <Link to="/audit-logs" className="text-xs font-semibold text-violet-400 hover:text-violet-300">
                  Audit Trail →
                </Link>
              </div>
              <div className="space-y-2.5">
                {data.recent_activities.map((act) => (
                  <div
                    key={act.id}
                    className="flex items-start gap-3 rounded-xl border border-slate-800/80 bg-[#050917]/80 p-3"
                  >
                    <div className="mt-0.5 rounded-lg border border-blue-500/20 bg-blue-500/10 p-1.5 text-blue-400">
                      {act.type === 'auth' ? (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      ) : (
                        <Activity className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white">{act.title}</p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {act.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
