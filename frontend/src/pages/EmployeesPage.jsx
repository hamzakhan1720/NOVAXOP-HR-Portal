import React, { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Search, Users } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  EmptyState,
  LoadingState,
  Modal,
  Pagination,
  RoleBadge,
  StatusBadge,
} from '../components/UI';

const BLANK_FORM = {
  employee_code: '',
  full_name: '',
  email: '',
  password: '',
  role: 'employee',
  department_id: '',
  manager_id: '',
  designation: '',
  joining_date: new Date().toISOString().slice(0, 10),
  status: 'active',
};

export default function EmployeesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isHR = user?.role === 'hr_admin';

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [managers, setManagers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(BLANK_FORM);
  const [saving, setSaving] = useState(false);

  const loadMeta = useCallback(async () => {
    try {
      const requests = [apiRequest('/api/departments')];
      if (isHR) requests.push(apiRequest('/api/employees/managers'));
      const [deptRes, mgrRes] = await Promise.all(requests);
      setDepartments(deptRes.departments || []);
      if (mgrRes) setManagers(mgrRes.managers || []);
    } catch {
      // ignore meta failures
    }
  }, [isHR]);

  const loadEmployees = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '10' });
      if (search.trim()) params.set('search', search.trim());
      if (deptFilter) params.set('department_id', deptFilter);
      if (roleFilter) params.set('role', roleFilter);
      if (statusFilter) params.set('status', statusFilter);

      const res = await apiRequest(`/api/employees?${params.toString()}`);
      setEmployees(res.employees || []);
      setPagination(res.pagination);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, deptFilter, roleFilter, statusFilter, showToast]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...BLANK_FORM,
      department_id: departments[0]?.id ? String(departments[0].id) : '',
    });
    setModalOpen(true);
  };

  const openEdit = (emp) => {
    setEditingId(emp.id);
    setForm({
      employee_code: emp.employee_code || '',
      full_name: emp.full_name || '',
      email: emp.email || '',
      password: '',
      role: emp.role || 'employee',
      department_id: emp.department_id ? String(emp.department_id) : '',
      manager_id: emp.manager_id ? String(emp.manager_id) : '',
      designation: emp.designation || '',
      joining_date: emp.joining_date || '',
      status: emp.status || 'active',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        department_id: form.department_id ? Number(form.department_id) : null,
        manager_id: form.manager_id ? Number(form.manager_id) : null,
      };
      if (editingId) {
        const res = await apiRequest(`/api/employees/${editingId}`, {
          method: 'PUT',
          body: payload,
        });
        showToast(res.message);
      } else {
        const res = await apiRequest('/api/employees', {
          method: 'POST',
          body: payload,
        });
        showToast(res.message);
      }
      setModalOpen(false);
      loadEmployees();
      loadMeta();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading Employee Directory..." />;

  return (
    <div className="space-y-6">
      <div className="nova-card p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              {isHR ? 'Organization Employee Directory' : 'My Direct Reports'}
            </h2>
            <p className="text-xs text-slate-400">
              Only essential employment metadata is collected and scoped by role.
            </p>
          </div>
          {isHR && (
            <button onClick={openCreate} className="nova-btn-primary text-xs">
              <Plus className="h-4 w-4" />
              Add Employee
            </button>
          )}
        </div>

        {/* Search & Filters */}
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, ID, email..."
              className="nova-input py-2 pl-9 text-xs"
            />
          </div>
          <select
            value={deptFilter}
            onChange={(e) => {
              setDeptFilter(e.target.value);
              setPage(1);
            }}
            className="nova-input py-2 text-xs"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="nova-input py-2 text-xs"
          >
            <option value="">All Roles</option>
            <option value="employee">Employee</option>
            <option value="manager">Manager</option>
            <option value="hr_admin">HR Admin</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="nova-input py-2 text-xs"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="on_leave">On Leave</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {employees.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No employees match your criteria"
            description="Try clearing your search or filter selections."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="pb-3 font-medium">Employee</th>
                    <th className="pb-3 font-medium">Role</th>
                    <th className="pb-3 font-medium">Department</th>
                    <th className="pb-3 font-medium">Manager</th>
                    <th className="pb-3 font-medium">Joined</th>
                    <th className="pb-3 font-medium">Status</th>
                    {isHR && <th className="pb-3 text-right font-medium">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-900/40">
                      <td className="py-3">
                        <p className="font-semibold text-white">{emp.full_name}</p>
                        <p className="font-mono text-[11px] text-slate-400">
                          {emp.employee_code} • {emp.email}
                        </p>
                      </td>
                      <td className="py-3">
                        <RoleBadge role={emp.role} />
                      </td>
                      <td className="py-3">
                        <p className="text-slate-200">{emp.department_name || '—'}</p>
                        <p className="text-[11px] text-slate-400">{emp.designation}</p>
                      </td>
                      <td className="py-3 text-slate-300">{emp.manager_name || '—'}</td>
                      <td className="py-3 font-mono text-slate-400">{emp.joining_date}</td>
                      <td className="py-3">
                        <StatusBadge status={emp.status} />
                      </td>
                      {isHR && (
                        <td className="py-3 text-right">
                          <button
                            onClick={() => openEdit(emp)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:border-blue-500/40 hover:text-white"
                          >
                            <Edit3 className="h-3 w-3" />
                            Edit
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      {/* Add / Edit Employee Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Employee Profile' : 'Add New Employee'}
        subtitle="Assign department, reporting manager, and role permissions."
      >
        <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Full Name</label>
            <input
              type="text"
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="nova-input"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Employee ID {editingId ? '' : '(auto if blank)'}
            </label>
            <input
              type="text"
              value={form.employee_code}
              onChange={(e) => setForm({ ...form, employee_code: e.target.value })}
              disabled={Boolean(editingId)}
              placeholder="NX-1015"
              className="nova-input font-mono disabled:opacity-60"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Work Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              disabled={Boolean(editingId)}
              className="nova-input disabled:opacity-60"
              required
            />
          </div>
          {!editingId && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Initial Password
              </label>
              <input
                type="text"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Default: Novaxop@2026"
                className="nova-input"
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Role</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="nova-input"
            >
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
              <option value="hr_admin">HR Administrator</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Department</label>
            <select
              value={form.department_id}
              onChange={(e) => setForm({ ...form, department_id: e.target.value })}
              className="nova-input"
            >
              <option value="">Unassigned</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Reporting Manager
            </label>
            <select
              value={form.manager_id}
              onChange={(e) => setForm({ ...form, manager_id: e.target.value })}
              className="nova-input"
            >
              <option value="">None</option>
              {managers
                .filter((m) => m.id !== editingId)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.full_name} ({m.employee_code})
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Designation</label>
            <input
              type="text"
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              className="nova-input"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Joining Date
            </label>
            <input
              type="date"
              value={form.joining_date}
              onChange={(e) => setForm({ ...form, joining_date: e.target.value })}
              className="nova-input"
              required
            />
          </div>
          {editingId && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="nova-input"
              >
                <option value="active">Active</option>
                <option value="on_leave">On Leave</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          )}

          <div className="mt-2 flex justify-end gap-2 sm:col-span-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="nova-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="nova-btn-primary">
              {saving ? 'Saving...' : editingId ? 'Update Employee' : 'Create Employee'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
