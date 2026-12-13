import React, { useCallback, useEffect, useState } from 'react';
import { Award, Plus, Sparkles } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { EmptyState, LoadingState, Modal } from '../components/UI';

const CATEGORIES = ['Excellence', 'Teamwork', 'Innovation', 'Leadership', 'Customer Impact'];

export default function RecognitionPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canPost = user?.role === 'manager' || user?.role === 'hr_admin';

  const [items, setItems] = useState([]);
  const [directory, setDirectory] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [mineOnly, setMineOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    recipient_id: '',
    category: 'Excellence',
    title: '',
    message: '',
  });
  const [saving, setSaving] = useState(false);

  const loadWall = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (categoryFilter) params.set('category', categoryFilter);
      if (mineOnly) params.set('mine', 'true');
      const res = await apiRequest(`/api/recognitions?${params.toString()}`);
      setItems(res.recognitions || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, mineOnly, showToast]);

  useEffect(() => {
    loadWall();
  }, [loadWall]);

  useEffect(() => {
    if (canPost) {
      apiRequest('/api/employees/directory')
        .then((res) => {
          const list = res.directory || [];
          setDirectory(list);
          if (list.length > 0) {
            setForm((prev) => ({ ...prev, recipient_id: String(list[0].id) }));
          }
        })
        .catch(() => {});
    }
  }, [canPost]);

  const handlePublish = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiRequest('/api/recognitions', {
        method: 'POST',
        body: {
          ...form,
          recipient_id: Number(form.recipient_id),
        },
      });
      showToast(res.message);
      setModalOpen(false);
      setForm((prev) => ({ ...prev, title: '', message: '' }));
      loadWall();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading Recognition Wall..." />;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="nova-card flex flex-wrap items-center justify-between gap-4 border-violet-500/25 bg-gradient-to-r from-[#0B122B] via-[#091024] to-[#150E2F] p-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-300 uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Culture &amp; Appreciation
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            NOVAXOP Recognition Wall
          </h2>
          <p className="mt-1 text-xs text-slate-300">
            Celebrating meaningful contributions, collaboration, and engineering craft across teams.
          </p>
        </div>

        {canPost && (
          <button onClick={() => setModalOpen(true)} className="nova-btn-primary text-xs">
            <Plus className="h-4 w-4" />
            Appreciate an Employee
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setCategoryFilter('')}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
              categoryFilter === ''
                ? 'bg-blue-600 text-white'
                : 'border border-slate-800 bg-slate-900/70 text-slate-300'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                categoryFilter === cat
                  ? 'bg-violet-600 text-white'
                  : 'border border-slate-800 bg-slate-900/70 text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          onClick={() => setMineOnly((v) => !v)}
          className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
            mineOnly
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-slate-800 bg-slate-900/70 text-slate-300'
          }`}
        >
          {mineOnly ? 'Showing: Recognized Me' : 'Filter: My Recognitions'}
        </button>
      </div>

      {/* Recognition Feed */}
      {items.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No recognitions found"
          description="Try selecting another category or check back soon for team highlights."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {items.map((rec) => (
            <div
              key={rec.id}
              className="nova-card relative overflow-hidden p-6 transition hover:border-violet-500/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/25 to-violet-600/25 border border-violet-500/30 text-violet-300">
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      {rec.recipient_name}
                    </h3>
                    <p className="text-xs text-slate-400">
                      {rec.recipient_designation} • {rec.recipient_department || 'NOVAXOP'}
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-violet-500/35 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-violet-300">
                  {rec.category}
                </span>
              </div>

              <div className="mt-4 rounded-xl border border-slate-800/80 bg-[#050917]/80 p-4">
                <p className="text-sm font-semibold text-sky-300">{rec.title}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{rec.message}</p>
              </div>

              <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  Recognized by <strong className="text-slate-200">{rec.sender_name}</strong>
                </span>
                <span className="font-mono">
                  {rec.created_at ? new Date(rec.created_at).toLocaleDateString() : ''}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Post Recognition Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Recognize an Employee"
        subtitle="Publishes directly to the Recognition Wall and notifies the recipient."
      >
        <form onSubmit={handlePublish} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Recipient</label>
            <select
              value={form.recipient_id}
              onChange={(e) => setForm({ ...form, recipient_id: e.target.value })}
              className="nova-input"
              required
            >
              {directory.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name} ({emp.employee_code} • {emp.department_name || 'Org'})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Recognition Badge
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="nova-input"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Achievement Headline
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Outstanding Sprint Delivery"
              className="nova-input"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Appreciation Message
            </label>
            <textarea
              rows={3}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Share specific impact and gratitude..."
              className="nova-input"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="nova-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="nova-btn-primary">
              {saving ? 'Publishing...' : 'Publish Recognition'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
