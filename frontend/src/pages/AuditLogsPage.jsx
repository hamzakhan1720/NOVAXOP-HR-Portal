import React, { useCallback, useEffect, useState } from 'react';
import { Search, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { EmptyState, LoadingState, Pagination, RoleBadge } from '../components/UI';

export default function AuditLogsPage() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '15' });
      if (search.trim()) params.set('search', search.trim());
      if (actionFilter) params.set('action', actionFilter);
      const res = await apiRequest(`/api/audit-logs?${params.toString()}`);
      setLogs(res.logs || []);
      setPagination(res.pagination);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, actionFilter, showToast]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  if (loading) return <LoadingState message="Loading Security Audit Trail..." />;

  return (
    <div className="nova-card p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Security &amp; Compliance Audit Trail
          </h2>
          <p className="text-xs text-slate-400">
            Immutable log of authentication, role edits, leave approvals, timesheets, and exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search actor or details..."
              className="nova-input w-52 py-2 pl-8 text-xs"
            />
          </div>
          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            className="nova-input w-44 py-2 text-xs"
          >
            <option value="">All Event Types</option>
            <option value="LOGIN">Login Events</option>
            <option value="LEAVE">Leave Decisions</option>
            <option value="TIMESHEET">Timesheet Events</option>
            <option value="ATTENDANCE">Attendance Events</option>
            <option value="EMPLOYEE">Employee Changes</option>
            <option value="REPORT">Report Exports</option>
          </select>
        </div>
      </div>

      {logs.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No audit events match your filter"
          description="Try clearing your search query or action filter."
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-3 font-medium">Timestamp</th>
                  <th className="pb-3 font-medium">Actor</th>
                  <th className="pb-3 font-medium">Role</th>
                  <th className="pb-3 font-medium">Action</th>
                  <th className="pb-3 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-900/40">
                    <td className="py-3 font-mono text-[11px] text-slate-400">
                      {log.created_at ? new Date(log.created_at).toLocaleString() : '—'}
                    </td>
                    <td className="py-3 font-semibold text-white">{log.actor_name}</td>
                    <td className="py-3">
                      <RoleBadge role={log.actor_role} />
                    </td>
                    <td className="py-3">
                      <span className="rounded-md border border-blue-500/25 bg-blue-500/10 px-2 py-0.5 font-mono text-[11px] text-sky-300">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 text-slate-300">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
