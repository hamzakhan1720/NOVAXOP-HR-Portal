import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, CalendarOff, Clock3, Download, Users } from 'lucide-react';
import { apiRequest, downloadCsvReport } from '../api/client';
import { useToast } from '../context/ToastContext';
import { LoadingState, StatCard } from '../components/UI';

const CHART_TOOLTIP = {
  backgroundColor: '#091024',
  border: '1px solid rgba(59, 130, 246, 0.3)',
  borderRadius: '12px',
  color: '#F1F5F9',
  fontSize: '12px',
};

const PIE_COLORS = ['#3B82F6', '#8B5CF6', '#38BDF8', '#10B981', '#F59E0B'];

export default function AnalyticsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState('');

  const loadAnalytics = useCallback(async () => {
    try {
      const res = await apiRequest('/api/analytics/overview');
      setData(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleDownload = async (type) => {
    setDownloading(type);
    try {
      await downloadCsvReport(type);
      showToast(`Exported novaxop_${type}_report.csv`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setDownloading('');
    }
  };

  if (loading || !data) return <LoadingState message="Computing Workforce Analytics..." />;

  const { summary } = data;

  return (
    <div className="space-y-6">
      {/* CSV Export Bar */}
      <div className="nova-card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="font-display text-lg font-bold text-white">
            Workforce Analytics &amp; CSV Reports
          </h2>
          <p className="text-xs text-slate-400">
            Attendance trends, leave distribution, departmental stats, and downloadable CSV exports.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'attendance', label: 'Attendance CSV' },
            { id: 'leaves', label: 'Leaves CSV' },
            { id: 'timesheets', label: 'Timesheets CSV' },
            { id: 'workforce', label: 'Workforce CSV' },
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => handleDownload(btn.id)}
              disabled={downloading === btn.id}
              className="nova-btn-secondary py-2 text-xs"
            >
              <Download className="h-3.5 w-3.5 text-sky-400" />
              {downloading === btn.id ? 'Exporting...' : btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Scoped Headcount"
          value={summary.scoped_headcount}
          subtitle="Active workforce in your scope"
          icon={Users}
          accent="blue"
        />
        <StatCard
          title="Total Leave Requests"
          value={summary.total_leave_requests}
          subtitle="Historical & pending leave volume"
          icon={CalendarOff}
          accent="amber"
        />
        <StatCard
          title="Logged Timesheet Hours"
          value={`${summary.total_timesheet_hours}h`}
          subtitle="Cumulative tracked project hours"
          icon={Clock3}
          accent="violet"
        />
        <StatCard
          title="Approved Timesheets"
          value={summary.approved_timesheets}
          subtitle="Manager-verified weekly sheets"
          icon={BarChart3}
          accent="emerald"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="nova-card p-6 lg:col-span-7">
          <h3 className="font-display text-base font-bold text-white">
            6-Month Workforce Attendance &amp; Leave Trends
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Monthly present check-ins, late arrivals, and approved leaves
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.monthly_trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="month" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip contentStyle={CHART_TOOLTIP} />
                <Line
                  type="monotone"
                  dataKey="present"
                  name="Present Records"
                  stroke="#3B82F6"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="late"
                  name="Late Records"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="leaves"
                  name="Approved Leaves"
                  stroke="#38BDF8"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="nova-card p-6 lg:col-span-5">
          <h3 className="font-display text-base font-bold text-white">
            Leave Requests by Category
          </h3>
          <p className="mb-4 text-xs text-slate-400">Distribution across leave types</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.leave_by_type}
                  dataKey="count"
                  nameKey="type"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={4}
                  label={({ type, count }) => `${type}: ${count}`}
                >
                  {data.leave_by_type.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={CHART_TOOLTIP} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Department Stats Bar Chart + Table */}
      <div className="nova-card p-6">
        <h3 className="font-display text-base font-bold text-white">
          Department-Wise Workforce Statistics
        </h3>
        <p className="mb-4 text-xs text-slate-400">
          Headcount, 30-day average daily working hours, and approved leaves per department
        </p>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-64 lg:col-span-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.department_stats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="code" stroke="#64748B" fontSize={11} />
                <YAxis stroke="#64748B" fontSize={11} />
                <Tooltip contentStyle={CHART_TOOLTIP} />
                <Bar dataKey="headcount" name="Headcount" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                <Bar
                  dataKey="avg_daily_hours"
                  name="Avg Daily Hrs"
                  fill="#8B5CF6"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="overflow-x-auto lg:col-span-6">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2.5 font-medium">Department</th>
                  <th className="pb-2.5 font-medium">Headcount</th>
                  <th className="pb-2.5 font-medium">Avg Daily Hrs</th>
                  <th className="pb-2.5 font-medium">Approved Leaves</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data.department_stats.map((d) => (
                  <tr key={d.code}>
                    <td className="py-2.5 font-semibold text-white">
                      {d.department}{' '}
                      <span className="font-mono text-[10px] text-slate-400">({d.code})</span>
                    </td>
                    <td className="py-2.5 font-mono text-slate-200">{d.headcount}</td>
                    <td className="py-2.5 font-mono text-sky-300">{d.avg_daily_hours}h</td>
                    <td className="py-2.5 font-mono text-violet-300">{d.approved_leaves}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
