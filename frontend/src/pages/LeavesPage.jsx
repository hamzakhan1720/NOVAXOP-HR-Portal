import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarOff,
  Check,
  Plus,
  Search,
  Send,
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
  StatusBadge,
} from '../components/UI';

export default function LeavesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isReviewer = user?.role === 'manager' || user?.role === 'hr_admin';

  const [leaves, setLeaves] = useState([]);
  const [balances, setBalances] = useState({});
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [scope, setScope] = useState(isReviewer ? 'accessible' : 'mine');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // New leave modal
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    leave_type: 'Annual',
    start_date: '',
    end_date: '',
    reason: '',
  });
  const [overlapPreview, setOverlapPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Review note modal
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewerNote, setReviewerNote] = useState('');

  const loadLeaves = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: String(page),
        per_page: '10',
        scope,
      });
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest(`/api/leaves?${params.toString()}`);
      setLeaves(res.leaves || []);
      setBalances(res.leave_balances || {});
      setPagination(res.pagination);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, scope, statusFilter, search, showToast]);

  useEffect(() => {
    loadLeaves();
  }, [loadLeaves]);

  // Live staffing-overlap advisory check whenever dates change
  useEffect(() => {
    if (!form.start_date || !form.end_date || form.end_date < form.start_date) {
      setOverlapPreview(null);
      return;
    }
    const timer = setTimeout(() => {
      apiRequest(
        `/api/leaves/overlap-check?start_date=${form.start_date}&end_date=${form.end_date}`
      )
        .then(setOverlapPreview)
        .catch(() => setOverlapPreview(null));
    }, 250);
    return () => clearTimeout(timer);
  }, [form.start_date, form.end_date]);

  const handleSubmitLeave = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest('/api/leaves', {
        method: 'POST',
        body: form,
      });
      showToast(res.message);
      setModalOpen(false);
      setForm({ leave_type: 'Annual', start_date: '', end_date: '', reason: '' });
      setOverlapPreview(null);
      loadLeaves();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewSubmit = async (action) => {
    if (!reviewTarget) return;
    try {
      const res = await apiRequest(`/api/leaves/${reviewTarget.id}/review`, {
        method: 'POST',
        body: { action, reviewer_note: reviewerNote },
      });
      showToast(res.message);
      setReviewTarget(null);
      setReviewerNote('');
      loadLeaves();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingState message="Loading Smart Leave Management..." />;

  return (
    <div className="space-y-6">
      {/* Top Leave Balance Summary + Action */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Annual Balance', val: balances.Annual ?? 0, color: 'text-blue-400' },
          { label: 'Sick Balance', val: balances.Sick ?? 0, color: 'text-emerald-400' },
          { label: 'Casual Balance', val: balances.Casual ?? 0, color: 'text-violet-400' },
        ].map((b) => (
          <div key={b.label} className="nova-card p-5">
            <p className="text-xs font-medium text-slate-400 uppercase">{b.label}</p>
            <p className={`mt-2 font-display text-3xl font-bold ${b.color}`}>{b.val} days</p>
          </div>
        ))}
        <div className="nova-card flex flex-col justify-between p-5">
          <p className="text-xs text-slate-400">
            Overlap checks are advisory—managers always make the final decision.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="nova-btn-primary mt-3 w-full text-xs"
          >
            <Plus className="h-4 w-4" />
            Apply for Leave
          </button>
        </div>
      </div>

      {/* Filters & Scope */}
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
                  {user.role === 'hr_admin' ? 'All Organization Leaves' : 'Team & My Leaves'}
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
                  My Requests Only
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isReviewer && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search employee or reason..."
                  className="nova-input w-52 py-2 pl-8 text-xs"
                />
              </div>
            )}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="nova-input w-36 py-2 text-xs"
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {leaves.length === 0 ? (
          <EmptyState
            icon={CalendarOff}
            title="No leave requests match this view"
            description="Submit a new leave request or clear your current filters."
          />
        ) : (
          <>
            <div className="space-y-3">
              {leaves.map((lr) => (
                <div
                  key={lr.id}
                  className="rounded-2xl border border-slate-800/90 bg-[#050917]/80 p-4 transition hover:border-slate-700"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-white">
                          {lr.employee_name}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {lr.employee_code}
                        </span>
                        <span className="rounded-md border border-blue-500/25 bg-blue-500/10 px-2 py-0.5 text-[11px] font-semibold text-blue-300">
                          {lr.leave_type}
                        </span>
                        <StatusBadge status={lr.status} />
                      </div>
                      <p className="font-mono text-xs text-slate-300">
                        {lr.start_date} → {lr.end_date}{' '}
                        <span className="text-sky-400">({lr.total_days} weekday(s))</span> •{' '}
                        {lr.department_name}
                      </p>
                      <p className="text-xs text-slate-300">{lr.reason}</p>
                      {lr.reviewer_note && (
                        <p className="text-[11px] text-slate-400">
                          Reviewer ({lr.reviewer_name}): &ldquo;{lr.reviewer_note}&rdquo;
                        </p>
                      )}
                    </div>

                    {isReviewer && lr.status === 'pending' && lr.user_id !== user.id && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setReviewTarget({ ...lr, defaultAction: 'approve' });
                            setReviewerNote('');
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Review / Approve
                        </button>
                      </div>
                    )}
                  </div>

                  {lr.overlap_warning && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-200">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <span>{lr.overlap_warning}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Submit Leave Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Submit Leave Request"
        subtitle="Requests remain pending until your manager reviews them."
      >
        <form onSubmit={handleSubmitLeave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Leave Type</label>
            <select
              value={form.leave_type}
              onChange={(e) => setForm({ ...form, leave_type: e.target.value })}
              className="nova-input"
            >
              <option value="Annual">Annual Leave ({balances.Annual ?? 0}d left)</option>
              <option value="Sick">Sick Leave ({balances.Sick ?? 0}d left)</option>
              <option value="Casual">Casual Leave ({balances.Casual ?? 0}d left)</option>
              <option value="Parental">Parental Leave</option>
              <option value="Unpaid">Unpaid Leave</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Start Date
              </label>
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                className="nova-input"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">End Date</label>
              <input
                type="date"
                value={form.end_date}
                min={form.start_date || undefined}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                className="nova-input"
                required
              />
            </div>
          </div>

          {overlapPreview && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                overlapPreview.has_overlap
                  ? 'border-amber-500/40 bg-amber-950/35 text-amber-200'
                  : 'border-emerald-500/30 bg-emerald-950/25 text-emerald-200'
              }`}
            >
              {overlapPreview.has_overlap ? (
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <div>
                    <p className="font-semibold">
                      {overlapPreview.total_days} working day(s) • Overlap Advisory
                    </p>
                    <p className="mt-0.5">{overlapPreview.warning_message}</p>
                    <p className="mt-1 text-[11px] text-amber-300/90">
                      You can still submit this request—it will not be auto-rejected.
                    </p>
                  </div>
                </div>
              ) : (
                <span>
                  {overlapPreview.total_days} working day(s) • No department staffing overlaps detected.
                </span>
              )}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Reason</label>
            <textarea
              rows={3}
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              placeholder="Briefly explain your leave request and handoff plan..."
              className="nova-input"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="nova-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="nova-btn-primary">
              <Send className="h-4 w-4" />
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Manager Review Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title="Manager Leave Decision"
        subtitle={
          reviewTarget
            ? `${reviewTarget.employee_name} • ${reviewTarget.leave_type} (${reviewTarget.total_days}d)`
            : ''
        }
      >
        {reviewTarget && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-[#050917] p-3.5 text-xs text-slate-300">
              <p className="font-mono text-slate-400">
                {reviewTarget.start_date} → {reviewTarget.end_date}
              </p>
              <p className="mt-1">{reviewTarget.reason}</p>
            </div>
            {reviewTarget.overlap_warning && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-950/35 p-3 text-xs text-amber-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{reviewTarget.overlap_warning}</span>
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Decision Note (optional)
              </label>
              <textarea
                rows={2}
                value={reviewerNote}
                onChange={(e) => setReviewerNote(e.target.value)}
                placeholder="Add guidance or coverage notes for the employee..."
                className="nova-input"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => handleReviewSubmit('reject')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/25"
              >
                <X className="h-4 w-4" />
                Reject Request
              </button>
              <button
                onClick={() => handleReviewSubmit('approve')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Check className="h-4 w-4" />
                Approve Request
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
