import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Lock, Mail, ShieldAlert, UserCheck } from 'lucide-react';
import NovaxopLogo from '../components/NovaxopLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEMO_ACCOUNTS = [
  {
    roleLabel: 'Employee',
    name: 'Aria Patel',
    email: 'aria.patel@novaxop.io',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
  {
    roleLabel: 'Manager',
    name: 'Marcus Chen',
    email: 'marcus.chen@novaxop.io',
    badge: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  },
  {
    roleLabel: 'HR Admin',
    name: 'Elena Rostova',
    email: 'elena.rostova@novaxop.io',
    badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your work email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      showToast(`Welcome back, ${user.full_name}!`);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAccount = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Novaxop@2026');
    setError('');
  };

  return (
    <div className="flex min-h-screen flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-800/80 bg-[#070C1E]/90 shadow-2xl backdrop-blur-xl lg:grid-cols-12">
        {/* Brand & Demo Panel */}
        <div className="flex flex-col justify-between border-b border-slate-800/80 bg-gradient-to-br from-[#0A1330] via-[#070D21] to-[#110C2B] p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div>
            <Link to="/">
              <NovaxopLogo showTagline />
            </Link>
            <h2 className="mt-8 font-display text-2xl font-bold text-white">
              Secure Workforce Access
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Sign in to access your role-specific dashboard for attendance, leave management,
              timesheets, and workforce intelligence.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <p className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
              <KeyRound className="h-3.5 w-3.5 text-blue-400" />
              Quick-Fill Demo Accounts
            </p>
            <p className="text-[11px] text-slate-400">
              Password for all seeded demo accounts:{' '}
              <code className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-sky-300">
                Novaxop@2026
              </code>
            </p>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => fillDemoAccount(acc.email)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-800 bg-[#050917]/80 px-3.5 py-2.5 text-left transition hover:border-blue-500/40 hover:bg-slate-900"
                >
                  <div>
                    <p className="text-xs font-semibold text-white">{acc.name}</p>
                    <p className="font-mono text-[11px] text-slate-400">{acc.email}</p>
                  </div>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${acc.badge}`}>
                    {acc.roleLabel}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Sign In Form */}
        <div className="flex flex-col justify-center p-8 sm:p-10 lg:col-span-7">
          <div className="mx-auto w-full max-w-md">
            <h1 className="font-display text-2xl font-bold text-white">Sign in to NOVAXOP</h1>
            <p className="mt-1 text-sm text-slate-400">
              Enter your credentials or select a demo role on the left.
            </p>

            {error && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-3 text-sm text-rose-200">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@novaxop.io"
                    className="nova-input pl-10"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="nova-input pl-10"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="nova-btn-primary w-full py-3"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    <UserCheck className="h-4 w-4" />
                    Sign In
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-slate-800/80 pt-5 text-xs text-slate-400">
              <span>Need a new workspace account?</span>
              <Link to="/register" className="font-semibold text-blue-400 hover:text-blue-300">
                Create Account →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
