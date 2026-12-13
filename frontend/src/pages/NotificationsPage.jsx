import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Bell, CalendarClock, CalendarOff, CheckCheck, Clock3, Info } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EmptyState, LoadingState } from '../components/UI';

const TYPE_ICON = {
  leave: CalendarOff,
  timesheet: CalendarClock,
  attendance: Clock3,
  recognition: Award,
  system: Info,
};

export default function NotificationsPage() {
  const { setUnreadCount } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (typeFilter) params.set('type', typeFilter);
      const res = await apiRequest(`/api/notifications?${params.toString()}`);
      setItems(res.notifications || []);
      setUnreadCount(res.unread_count || 0);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, setUnreadCount, showToast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await apiRequest(`/api/notifications/${id}/read`, { method: 'POST' });
      loadNotifications();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await apiRequest('/api/notifications/read-all', { method: 'POST' });
      showToast(res.message);
      loadNotifications();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingState message="Loading Notification Center..." />;

  return (
    <div className="space-y-6">
      <div className="nova-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: '', label: 'All Alerts' },
            { id: 'leave', label: 'Leave Updates' },
            { id: 'timesheet', label: 'Timesheets' },
            { id: 'attendance', label: 'Attendance' },
            { id: 'recognition', label: 'Recognition' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTypeFilter(tab.id)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                typeFilter === tab.id
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-800 bg-slate-900/70 text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button onClick={handleMarkAllRead} className="nova-btn-secondary py-2 text-xs">
          <CheckCheck className="h-4 w-4 text-emerald-400" />
          Mark All as Read
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="All caught up!"
          description="You have no notifications in this category right now."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => {
            const Icon = TYPE_ICON[n.type] || Bell;
            return (
              <div
                key={n.id}
                className={`nova-card flex flex-wrap items-start justify-between gap-4 p-4 transition ${
                  n.is_read ? 'opacity-75' : 'border-blue-500/35 bg-[#0C1634]/85'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                      n.is_read
                        ? 'border-slate-800 bg-slate-900 text-slate-400'
                        : 'border-blue-500/30 bg-blue-500/15 text-blue-400'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-white">{n.title}</h3>
                      {!n.is_read && (
                        <span className="h-2 w-2 rounded-full bg-blue-400" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{n.message}</p>
                    <p className="mt-1.5 font-mono text-[11px] text-slate-500">
                      {n.created_at ? new Date(n.created_at).toLocaleString() : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {n.link && (
                    <Link to={n.link} className="nova-btn-secondary px-3 py-1.5 text-xs">
                      Open
                    </Link>
                  )}
                  {!n.is_read && (
                    <button
                      onClick={() => handleMarkRead(n.id)}
                      className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:border-blue-500/40 hover:text-white"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
