import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock3, Filter, LogIn, LogOut, Search } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EmptyState, LoadingState, Pagination, StatusBadge } from '../components/UI';

export default function AttendancePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isReviewer = user?.role === 'manager' || user?.role === 'hr_admin';

  const [tab, setTab] = useState('mine');
  const [statusInfo, setStatusInfo] = useState(null);
  const [workMode, setWorkMode] = useState('hybrid');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const [myRecords, setMyRecords] = useState([]);
  const [myPagination, setMyPagination] = useState(null);
  const [myPage, setMyPage] = useState(1);
  const [myStatusFilter, setMyStatusFilter] = useState('');

  const [orgRecords, setOrgRecords] = useState([]);
  const [orgPagination, setOrgPagination] = useState(null);
  const [orgPage, setOrgPage] = useState(1);
  const [search, setSearch] = useState('');
  const [orgStatusFilter, setOrgStatusFilter] = useState('');
  const [orgDate, setOrgDate] = useState('');
  const [loading, setLoading] = useState(true);

  const loadPersonal = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(myPage), per_page: '10' });
      if (myStatusFilter) params.set('status', myStatusFilter);
      const [st, hist] = await Promise.all([
        apiRequest('/api/attendance/status'),
        apiRequest(`/api/attendance/history?${params.toString()}`),
      ]);
      setStatusInfo(st);
      setMyRecords(hist.records || []);
      setMyPagination(hist.pagination);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [myPage, myStatusFilter, showToast]);

  const loadOrgRecords = useCallback(async () => {
    if (!isReviewer) return;
    try {
      const params = new URLSearchParams({ page: String(orgPage), per_page: '12' });
      if (search.trim()) params.set('search', search.trim());
      if (orgStatusFilter) params.set('status', orgStatusFilter);
      if (orgDate) params.set('date', orgDate);
      const res = await apiRequest(`/api/attendance/records?${params.toString()}`);
      setOrgRecords(res.records || []);
      setOrgPagination(res.pagination);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }, [isReviewer, orgPage, search, orgStatusFilter, orgDate, showToast]);

  useEffect(() => {
    loadPersonal();
  }, [loadPersonal]);

  useEffect(() => {
    if (tab === 'org' && isReviewer) {
      loadOrgRecords();
    }
  }, [tab, isReviewer, loadOrgRecords]);

  const handleCheckIn = async () => {
    setBusy(true);
    try {
      const res = await apiRequest('/api/attendance/check-in', {
        method: 'POST',
        body: { work_mode: workMode, notes },
      });
      showToast(res.message);
      setNotes('');
      await loadPersonal();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCheckOut = async () => {
    setBusy(true);
    try {
      const res = await apiRequest('/api/attendance/check-out', {
        method: 'POST',
      });
      showToast(res.message);
      await loadPersonal();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState message="Loading Smart Attendance..." />;

  const state = statusInfo?.state || 'not_checked_in';
  const todayRec = statusInfo?.record;

  return (
    <div className="space-y-6">
      {/* Live Check-in / Check-out Panel */}
      <div className="nova-card p-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold tracking-wider text-blue-400 uppercase">
                Today&apos;s Shift Monitor
              </span>
              <StatusBadge status={state} />
            </div>
            <h2 className="font-display text-2xl font-bold text-white">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </h2>
            {todayRec ? (
              <p className="font-mono text-xs text-slate-300">
                Check-In:{' '}
                <span className="text-sky-300">
                  {todayRec.check_in
                    ? new Date(todayRec.check_in).toLocaleTimeString()
                    : '—'}
                </span>{' '}
                • Check-Out:{' '}
                <span className="text-violet-300">
                  {todayRec.check_out
                    ? new Date(todayRec.check_out).toLocaleTimeString()
                    : 'Active'}
                </span>{' '}
                • Logged Hours:{' '}
                <span className="text-emerald-300">{todayRec.working_hours}h</span>
              </p>
            ) : (
              <p className="text-xs text-slate-400">
                Select your work mode and check in to begin tracking today&apos;s working hours.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {state === 'not_checked_in' && (
              <>
                <select
                  value={workMode}
                  onChange={(e) => setWorkMode(e.target.value)}
                  className="nova-input w-32"
                >
                  <option value="hybrid">Hybrid</option>
                  <option value="onsite">Onsite</option>
                  <option value="remote">Remote</option>
                </select>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional shift note..."
                  className="nova-input w-48"
                />
                <button onClick={handleCheckIn} disabled={busy} className="nova-btn-primary">
                  <LogIn className="h-4 w-4" />
                  Check In Now
                </button>
              </>
            )}

            {state === 'checked_in' && (
              <button
                onClick={handleCheckOut}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-600 to-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:brightness-110"
              >
                <LogOut className="h-4 w-4" />
                Check Out &amp; Calculate Hours
              </button>
            )}

            {state === 'checked_out' && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Attendance Completed ({todayRec?.working_hours} hrs)
              </div>
            )}
          </div>
        </div>
      </div>

      {/* View Switcher for Manager / HR */}
      {isReviewer && (
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab('mine')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === 'mine'
                ? 'bg-blue-600 text-white'
                : 'border border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white'
            }`}
          >
            My Attendance History
          </button>
          <button
            onClick={() => setTab('org')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === 'org'
                ? 'bg-blue-600 text-white'
                : 'border border-slate-800 bg-slate-900/70 text-slate-300 hover:text-white'
            }`}
          >
            {user.role === 'hr_admin' ? 'All Organization Records' : 'Team Attendance Monitor'}
          </button>
        </div>
      )}

      {/* Personal History Table */}
      {tab === 'mine' && (
        <div className="nova-card p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Personal Attendance Log
              </h3>
              <p className="text-xs text-slate-400">Transparent record of your shifts and hours</p>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-500" />
              <select
                value={myStatusFilter}
                onChange={(e) => {
                  setMyStatusFilter(e.target.value);
                  setMyPage(1);
                }}
                className="nova-input w-40 py-2 text-xs"
              >
                <option value="">All Statuses</option>
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="half_day">Half Day</option>
              </select>
            </div>
          </div>

          {myRecords.length === 0 ? (
            <EmptyState
              icon={Clock3}
              title="No attendance records found"
              description="Use Check In above to start recording your daily attendance."
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="pb-3 font-medium">Date</th>
                      <th className="pb-3 font-medium">Check In</th>
                      <th className="pb-3 font-medium">Check Out</th>
                      <th className="pb-3 font-medium">Working Hours</th>
                      <th className="pb-3 font-medium">Work Mode</th>
                      <th className="pb-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {myRecords.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-900/40">
                        <td className="py-3 font-mono text-slate-200">{r.attendance_date}</td>
                        <td className="py-3 font-mono text-slate-300">
                          {r.check_in ? new Date(r.check_in).toLocaleTimeString() : '—'}
                        </td>
                        <td className="py-3 font-mono text-slate-300">
                          {r.check_out ? new Date(r.check_out).toLocaleTimeString() : '—'}
                        </td>
                        <td className="py-3 font-mono font-semibold text-sky-300">
                          {r.working_hours ? `${r.working_hours.toFixed(2)} hrs` : '—'}
                        </td>
                        <td className="py-3 capitalize text-slate-300">{r.work_mode}</td>
                        <td className="py-3">
                          <StatusBadge status={r.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination pagination={myPagination} onPageChange={setMyPage} />
            </>
          )}
        </div>
      )}

      {/* Manager / HR Organization Records */}
      {tab === 'org' && isReviewer && (
        <div className="nova-card p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                {user.role === 'hr_admin' ? 'Workforce Attendance Monitor' : 'Team Attendance Records'}
              </h3>
              <p className="text-xs text-slate-400">Search and filter attendance logs across your scope</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setOrgPage(1);
                  }}
                  placeholder="Search employee..."
                  className="nova-input w-48 py-2 pl-8 text-xs"
                />
              </div>
              <input
                type="date"
                value={orgDate}
                onChange={(e) => {
                  setOrgDate(e.target.value);
                  setOrgPage(1);
                }}
                className="nova-input w-40 py-2 text-xs"
              />
              <select
                value={orgStatusFilter}
                onChange={(e) => {
                  setOrgStatusFilter(e.target.value);
                  setOrgPage(1);
                }}
                className="nova-input w-36 py-2 text-xs"
              >
                <option value="">All Status</option>
                <option value="present">Present</option>
                <option value="late">Late</option>
                <option value="half_day">Half Day</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-3 font-medium">Employee</th>
                  <th className="pb-3 font-medium">Department</th>
                  <th className="pb-3 font-medium">Date</th>
                  <th className="pb-3 font-medium">Check In</th>
                  <th className="pb-3 font-medium">Check Out</th>
                  <th className="pb-3 font-medium">Hours</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {orgRecords.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-900/40">
                    <td className="py-3">
                      <p className="font-semibold text-white">{r.employee_name}</p>
                      <p className="font-mono text-[10px] text-slate-400">{r.employee_code}</p>
                    </td>
                    <td className="py-3 text-slate-300">{r.department_name || '—'}</td>
                    <td className="py-3 font-mono text-slate-300">{r.attendance_date}</td>
                    <td className="py-3 font-mono text-slate-300">
                      {r.check_in ? new Date(r.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                    </td>
                    <td className="py-3 font-mono text-slate-300">
                      {r.check_out ? new Date(r.check_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                    </td>
                    <td className="py-3 font-mono font-semibold text-sky-300">
                      {r.working_hours ? `${r.working_hours.toFixed(2)}h` : '—'}
                    </td>
                    <td className="py-3">
                      <StatusBadge status={r.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={orgPagination} onPageChange={setOrgPage} />
        </div>
      )}
    </div>
  );
}
