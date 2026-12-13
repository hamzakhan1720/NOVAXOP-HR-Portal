import React from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export function StatCard({ title, value, subtitle, icon: Icon, accent = 'blue' }) {
  const accentMap = {
    blue: 'from-blue-500/20 to-sky-500/5 text-blue-400 border-blue-500/25',
    violet: 'from-violet-500/20 to-fuchsia-500/5 text-violet-400 border-violet-500/25',
    emerald: 'from-emerald-500/20 to-teal-500/5 text-emerald-400 border-emerald-500/25',
    amber: 'from-amber-500/20 to-orange-500/5 text-amber-400 border-amber-500/25',
    rose: 'from-rose-500/20 to-pink-500/5 text-rose-400 border-rose-500/25',
  };

  return (
    <div className="nova-card group relative overflow-hidden p-5 transition duration-300 hover:-translate-y-0.5 hover:border-slate-700">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/40 to-transparent" />
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium tracking-wide text-slate-400 uppercase">{title}</p>
          <p className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
            {value}
          </p>
          {subtitle && <p className="mt-1.5 text-xs text-slate-400">{subtitle}</p>}
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br ${accentMap[accent] || accentMap.blue}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}

export function StatusBadge({ status }) {
  const normalized = (status || '').toLowerCase();
  const styles = {
    approved: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    present: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    active: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    checked_in: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
    pending: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    submitted: 'border-blue-500/30 bg-blue-500/10 text-blue-300',
    late: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    half_day: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
    draft: 'border-slate-600/40 bg-slate-800/60 text-slate-300',
    checked_out: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
    rejected: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
    absent: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
    inactive: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
    on_leave: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
    not_checked_in: 'border-slate-700 bg-slate-800/60 text-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        styles[normalized] || 'border-slate-700 bg-slate-800 text-slate-300'
      }`}
    >
      {normalized.replaceAll('_', ' ')}
    </span>
  );
}

export function RoleBadge({ role }) {
  const map = {
    hr_admin: {
      label: 'HR Administrator',
      cls: 'border-violet-500/40 bg-violet-500/15 text-violet-300',
    },
    manager: {
      label: 'Manager',
      cls: 'border-blue-500/40 bg-blue-500/15 text-blue-300',
    },
    employee: {
      label: 'Employee',
      cls: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
    },
  };
  const info = map[role] || { label: role, cls: 'border-slate-700 bg-slate-800 text-slate-300' };
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${info.cls}`}>
      {info.label}
    </span>
  );
}

export function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages, total } = pagination;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
      <span>
        Showing page <strong className="text-slate-200">{page}</strong> of{' '}
        <strong className="text-slate-200">{pages}</strong> ({total} records)
      </span>
      <div className="flex items-center gap-2">
        <button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="nova-btn-secondary px-2.5 py-1.5 text-xs"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Prev
        </button>
        <button
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
          className="nova-btn-secondary px-2.5 py-1.5 text-xs"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function LoadingState({ message = 'Loading workspace data...' }) {
  return (
    <div className="nova-card flex flex-col items-center justify-center gap-3 p-12 text-center">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-blue-500/30 border-t-blue-400" />
      <p className="text-sm text-slate-400">{message}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="nova-card flex flex-col items-center justify-center gap-2 p-10 text-center">
      {Icon && (
        <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900/80 text-slate-400">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="font-display text-base font-semibold text-slate-200">{title}</h3>
      <p className="max-w-md text-xs text-slate-400">{description}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="nova-card relative max-h-[90vh] w-full max-w-lg overflow-y-auto border-slate-700/80 p-6">
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-white">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
