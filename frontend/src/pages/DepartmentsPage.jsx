import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Edit3, Plus, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../context/ToastContext';
import { LoadingState, Modal } from '../components/UI';

export default function DepartmentsPage() {
  const { showToast } = useToast();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', description: '' });
  const [saving, setSaving] = useState(false);

  const loadDepartments = useCallback(async () => {
    try {
      const res = await apiRequest('/api/departments');
      setDepartments(res.departments || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', code: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditing(dept);
    setForm({
      name: dept.name,
      code: dept.code,
      description: dept.description || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const res = await apiRequest(`/api/departments/${editing.id}`, {
          method: 'PUT',
          body: form,
        });
        showToast(res.message);
      } else {
        const res = await apiRequest('/api/departments', {
          method: 'POST',
          body: form,
        });
        showToast(res.message);
      }
      setModalOpen(false);
      loadDepartments();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading Departments..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-white">Department Architecture</h2>
          <p className="text-xs text-slate-400">
            Organize business units and track departmental headcount
          </p>
        </div>
        <button onClick={openCreate} className="nova-btn-primary text-xs">
          <Plus className="h-4 w-4" />
          New Department
        </button>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {departments.map((dept) => (
          <div key={dept.id} className="nova-card flex flex-col justify-between p-6">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-blue-500/25 bg-blue-500/10 text-blue-400">
                  <Building2 className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 font-mono text-xs text-sky-300">
                  {dept.code}
                </span>
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-white">{dept.name}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                {dept.description || 'No description provided.'}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                <Users className="h-3.5 w-3.5 text-violet-400" />
                {dept.active_count ?? 0} active / {dept.employee_count ?? 0} total
              </span>
              <button
                onClick={() => openEdit(dept)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-blue-500/40 hover:text-white"
              >
                <Edit3 className="h-3 w-3" />
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Department' : 'Create Department'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Department Name
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Data Engineering"
                className="nova-input"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Code</label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="DATA"
                className="nova-input font-mono"
                required
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="nova-input"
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
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Department'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
