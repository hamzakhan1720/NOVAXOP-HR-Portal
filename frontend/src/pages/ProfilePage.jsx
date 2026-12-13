import React, { useState } from 'react';
import { KeyRound, Lock, ShieldCheck, UserCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { RoleBadge, StatusBadge } from '../components/UI';

export default function ProfilePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwords.new_password.length < 6) {
      showToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (passwords.new_password !== passwords.confirm_password) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: {
          current_password: passwords.current_password,
          new_password: passwords.new_password,
        },
      });
      showToast(res.message);
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="nova-card p-6 lg:col-span-7">
        <div className="flex items-center gap-4 border-b border-slate-800 pb-5">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 font-display text-xl font-bold text-white">
            <UserCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-white">{user?.full_name}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <RoleBadge role={user?.role} />
              <StatusBadge status={user?.status} />
            </div>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 text-xs sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-[#050917] p-3.5">
            <dt className="text-slate-400">Employee ID</dt>
            <dd className="mt-1 font-mono text-sm font-semibold text-sky-300">
              {user?.employee_code}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#050917] p-3.5">
            <dt className="text-slate-400">Work Email</dt>
            <dd className="mt-1 text-sm font-medium text-white">{user?.email}</dd>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#050917] p-3.5">
            <dt className="text-slate-400">Department</dt>
            <dd className="mt-1 text-sm font-medium text-white">
              {user?.department_name || 'Unassigned'}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#050917] p-3.5">
            <dt className="text-slate-400">Designation</dt>
            <dd className="mt-1 text-sm font-medium text-white">{user?.designation}</dd>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#050917] p-3.5">
            <dt className="text-slate-400">Reporting Manager</dt>
            <dd className="mt-1 text-sm font-medium text-white">
              {user?.manager_name || 'Executive / Self'}
            </dd>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#050917] p-3.5">
            <dt className="text-slate-400">Joining Date</dt>
            <dd className="mt-1 font-mono text-sm font-medium text-white">
              {user?.joining_date}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-3.5 text-xs text-emerald-200">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            Privacy Notice: NOVAXOP stores only minimal professional records required for
            attendance, leave coordination, and timesheet governance.
          </span>
        </div>
      </div>

      <div className="nova-card p-6 lg:col-span-5">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-4">
          <KeyRound className="h-5 w-5 text-blue-400" />
          <h3 className="font-display text-base font-bold text-white">Update Password</h3>
        </div>

        <form onSubmit={handlePasswordChange} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Current Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type="password"
                value={passwords.current_password}
                onChange={(e) =>
                  setPasswords({ ...passwords, current_password: e.target.value })
                }
                className="nova-input pl-10"
                required
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              New Password
            </label>
            <input
              type="password"
              value={passwords.new_password}
              onChange={(e) =>
                setPasswords({ ...passwords, new_password: e.target.value })
              }
              className="nova-input"
              required
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Confirm New Password
            </label>
            <input
              type="password"
              value={passwords.confirm_password}
              onChange={(e) =>
                setPasswords({ ...passwords, confirm_password: e.target.value })
              }
              className="nova-input"
              required
            />
          </div>
          <button type="submit" disabled={saving} className="nova-btn-primary w-full">
            {saving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
