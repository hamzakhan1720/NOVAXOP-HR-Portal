import React, { useCallback, useEffect, useState } from 'react';
import {
  CalendarClock,
  Check,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  EmptyState,
  LoadingState,
  Modal,
  Pagination,
  StatCard,
  StatusBadge,
} from '../components/UI';

export default function TimesheetsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isReviewer = user?.role === 'manager' || user?.role === 'hr_admin';

  const [timesheets, setTimesheets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [scope, setScope] = useState(isReviewer ? 'accessible' : 'mine');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [entryModal, setEntryModal] = useState(false);
  const [entryForm, setEntryForm] = useState({
    work_date: new Date().toISOString().slice(0, 10),
    project_name: 'NOVAXOP Platform',
    task_description: '',
    hours_worked: '8',
  });
  const [submitting, setSubmitting] = useState(false);

  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewerNote, setReviewerNote] = useState('');

  const loadData = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: String(page),
        per_page: '8',
        scope,
      });
      if (statusFilter) params.set('status', statusFilter);
      const [tsRes, sumRes] = await Promise.all([
        apiRequest(`/api/timesheets?${params.toString()}`),
        apiRequest('/api/timesheets/summary'),
      ]);
      setTimesheets(tsRes.timesheets || []);
      setPagination(tsRes.pagination);
      setSummary(sumRes);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, scope, statusFilter, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddEntry = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/timesheets/entries', {
        method: 'POST',
        body: {
          ...entryForm,
          hours_worked: Number(entryForm.hours_worked),
        },
      });
      showToast(res.message);
      setEntryModal(false);
      setEntryForm((prev) => ({ ...prev, task_description: '' }));
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEntry = async (entryId) => {
    try {
      const res = await apiRequest(`/api/timesheets/entries/${entryId}`, {
        method: 'DELETE',
      });
      showToast(res.message);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSubmitTimesheet = async (tsId) => {
    try {
      const res = await apiRequest(`/api/timesheets/${tsId}/submit`, {
        method: 'POST',
      });
      showToast(res.message);
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReviewTimesheet = async (action) => {
    if (!reviewTarget) return;
    try {
      const res = await apiRequest(`/api/timesheets/${reviewTarget.id}/review`, {
        method: 'POST',
        body: { action, reviewer_note: reviewerNote },
      });
      showToast(res.message);
      setReviewTarget(null);
      setReviewerNote('');
      loadData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingState message="Loading Timesheet Management..." />;

  return (
    <div className="space-y-6">
      {/* Weekly & Monthly Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Current Week Hours"
          value={`${summary?.current_week?.hours ?? 0}h`}
          subtitle={`${summary?.current_week?.week_start} → ${summary?.current_week?.week_end}`}
          icon={CalendarClock}
          accent="blue"
        />
        <StatCard
          title="Monthly Work Summary"
          value={`${summary?.current_month?.hours ?? 0}h`}
          subtitle={`${summary?.current_month?.month} (${summary?.current_month?.entries ?? 0} entries)`}
          icon={CalendarClock}
          accent="violet"
        />
        <div className="nova-card flex flex-col justify-between p-5">
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase">Daily Work Logging</p>
            <p className="mt-1 text-xs text-slate-300">
              Record daily tasks and submit your weekly sheet for manager sign-off.
            </p>
          </div>
          <button onClick={() => setEntryModal(true)} className="nova-btn-primary mt-3 w-full text-xs">
            <Plus className="h-4 w-4" />
            Add Daily Work Entry
          </button>
        </div>
      </div>

      {/* Timesheets List */}
      <div className="nova-card p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {isReviewer && (
              <>
                <button
                  onClick={() => {
                    setScope('accessible');
                    setPage(1);
                  }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    scope === 'accessible'
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-800 bg-slate-900/70 text-slate-300'
                  }`}
                >
                  {user.role === 'hr_admin' ? 'All Timesheets' : 'Team & My Timesheets'}
                </button>
                <button
                  onClick={() => {
                    setScope('mine');
                    setPage(1);
                  }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    scope === 'mine'
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-800 bg-slate-900/70 text-slate-300'
                  }`}
                >
                  My Timesheets
                </button>
              </>
            )}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="nova-input w-40 py-2 text-xs"
          >
            <option value="">All Status</option>
            <option value="draft">Draft</option>
            <option value="submitted">Submitted</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {timesheets.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="No timesheets yet"
            description="Add a daily work entry to automatically create this week's timesheet."
          />
        ) : (
          <>
            <div className="space-y-4">
              {timesheets.map((ts) => (
                <div
                  key={ts.id}
                  className="rounded-2xl border border-slate-800 bg-[#050917]/80 p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-display text-sm font-bold text-white">
                          {ts.employee_name}
                        </span>
                        <span className="font-mono text-xs text-slate-400">
                          Week: {ts.week_start_date} → {ts.week_end_date}
                        </span>
                        <StatusBadge status={ts.status} />
                      </div>
                      <p className="mt-1 font-mono text-xs text-sky-400">
                        Total: {ts.total_hours.toFixed(2)} hrs ({ts.entry_count} entries)
                      </p>
                      {ts.reviewer_note && (
                        <p className="mt-1 text-[11px] text-slate-400">
                          Reviewer ({ts.reviewer_name}): &ldquo;{ts.reviewer_note}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {ts.user_id === user.id &&
                        (ts.status === 'draft' || ts.status === 'rejected') && (
                          <button
                            onClick={() => handleSubmitTimesheet(ts.id)}
                            className="nova-btn-primary py-2 text-xs"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Submit Weekly Timesheet
                          </button>
                        )}

                      {isReviewer &&
                        ts.status === 'submitted' &&
                        ts.user_id !== user.id && (
                          <button
                            onClick={() => {
                              setReviewTarget(ts);
                              setReviewerNote('');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Review &amp; Approve
                          </button>
                        )}
                    </div>
                  </div>

                  {/* Entries table */}
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="text-slate-500">
                          <th className="pb-2 font-medium">Date</th>
                          <th className="pb-2 font-medium">Project / Stream</th>
                          <th className="pb-2 font-medium">Task Description</th>
                          <th className="pb-2 font-medium text-right">Hours</th>
                          <th className="pb-2 font-medium text-right"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/50">
                        {(ts.entries || []).map((entry) => (
                          <tr key={entry.id}>
                            <td className="py-2 font-mono text-slate-300">{entry.work_date}</td>
                            <td className="py-2 text-blue-300">{entry.project_name}</td>
                            <td className="py-2 text-slate-300">{entry.task_description}</td>
                            <td className="py-2 text-right font-mono font-semibold text-white">
                              {entry.hours_worked.toFixed(2)}h
                            </td>
                            <td className="py-2 text-right">
                              {ts.user_id === user.id &&
                                (ts.status === 'draft' || ts.status === 'rejected') && (
                                  <button
                                    onClick={() => handleDeleteEntry(entry.id)}
                                    className="rounded p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400"
                                    title="Remove entry"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Add Daily Work Entry Modal */}
      <Modal
        open={entryModal}
        onClose={() => setEntryModal(false)}
        title="Add Daily Work Entry"
        subtitle="Automatically groups into the matching Monday–Sunday weekly timesheet."
      >
        <form onSubmit={handleAddEntry} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">Work Date</label>
              <input
                type="date"
                value={entryForm.work_date}
                onChange={(e) => setEntryForm({ ...entryForm, work_date: e.target.value })}
                className="nova-input"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Hours Worked
              </label>
              <input
                type="number"
                step="0.25"
                min="0.25"
                max="16"
                value={entryForm.hours_worked}
                onChange={(e) => setEntryForm({ ...entryForm, hours_worked: e.target.value })}
                className="nova-input"
                required
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Project / Workstream
            </label>
            <input
              type="text"
              value={entryForm.project_name}
              onChange={(e) => setEntryForm({ ...entryForm, project_name: e.target.value })}
              placeholder="e.g., NOVAXOP Platform"
              className="nova-input"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Task Description
            </label>
            <textarea
              rows={3}
              value={entryForm.task_description}
              onChange={(e) => setEntryForm({ ...entryForm, task_description: e.target.value })}
              placeholder="Describe deliverables completed..."
              className="nova-input"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEntryModal(false)}
              className="nova-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="nova-btn-primary">
              <Plus className="h-4 w-4" />
              {submitting ? 'Saving...' : 'Save Entry'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Timesheet Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title="Review Weekly Timesheet"
        subtitle={
          reviewTarget
            ? `${reviewTarget.employee_name} • Week ${reviewTarget.week_start_date} (${reviewTarget.total_hours}h)`
            : ''
        }
      >
        {reviewTarget && (
          <div className="space-y-4">
            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-800 bg-[#050917] p-3 text-xs">
              {(reviewTarget.entries || []).map((e) => (
                <div key={e.id} className="border-b border-slate-800/60 py-2 last:border-0">
                  <div className="flex justify-between font-mono text-slate-400">
                    <span>
                      {e.work_date} • {e.project_name}
                    </span>
                    <span className="text-sky-300">{e.hours_worked}h</span>
                  </div>
                  <p className="mt-0.5 text-slate-200">{e.task_description}</p>
                </div>
              ))}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Reviewer Feedback (optional)
              </label>
              <textarea
                rows={2}
                value={reviewerNote}
                onChange={(e) => setReviewerNote(e.target.value)}
                placeholder="Notes for employee..."
                className="nova-input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => handleReviewTimesheet('reject')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
              >
                <X className="h-4 w-4" />
                Request Revision
              </button>
              <button
                onClick={() => handleReviewTimesheet('approve')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Check className="h-4 w-4" />
                Approve Timesheet
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
