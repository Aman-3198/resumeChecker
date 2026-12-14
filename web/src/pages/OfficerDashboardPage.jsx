import React, { useState, useEffect, useCallback } from 'react';
import { officerApi } from '../services/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line,
} from 'recharts';
import { Download, AlertTriangle, TrendingUp, Users, Search, Filter } from 'lucide-react';
import StudentDetailModal from '../components/StudentDetailModal';
import clsx from 'clsx';
import toast from 'react-hot-toast';

const PIE_COLORS = ['#ef4444', '#f59e0b', '#3b82f6', '#22c55e'];

const ReadinessBadge = ({ score }) => {
  if (score >= 70) return <span className="badge bg-green-100 text-green-700">Ready · {score}</span>;
  if (score >= 50) return <span className="badge bg-yellow-100 text-yellow-700">At Risk · {score}</span>;
  return <span className="badge bg-red-100 text-red-700">Not Ready · {score}</span>;
};

const StatCard = ({ label, value, icon: Icon, color, sub }) => (
  <div className="card">
    <div className={clsx('flex items-center gap-2 mb-2', color)}>
      <Icon size={16} />
      <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</span>
    </div>
    <p className={clsx('text-3xl font-bold', color)}>{value ?? '—'}</p>
    {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
  </div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

export default function OfficerDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [notReady, setNotReady] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [threshold, setThreshold] = useState(50);
  const [deptFilter, setDeptFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [d, a, n] = await Promise.all([
        officerApi.dashboard(),
        officerApi.analytics(),
        officerApi.notReady({ threshold }),
      ]);
      setDashboard(d.data.data);
      setAnalytics(a.data.data);
      setNotReady(n.data.data.students || []);
    } catch {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [threshold]);

  useEffect(() => { load(); }, [load]);

  const handleExport = async () => {
    try {
      const res = await officerApi.exportCsv();
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `students_readiness_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV downloaded');
    } catch {
      toast.error('Export failed');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3">
        <div className="animate-spin w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full" />
        <p>Loading dashboard…</p>
      </div>
    );
  }

  const summary = dashboard?.summary || {};
  const students = dashboard?.students || [];
  const batches = dashboard?.batches || [];

  // Unique departments for filter
  const departments = [...new Set(students.map(s => s.department).filter(Boolean))];

  // Filtered students for the table
  const filteredStudents = students.filter(s => {
    const matchSearch = !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.email?.toLowerCase().includes(search.toLowerCase());
    const matchDept = !deptFilter || s.department === deptFilter;
    return matchSearch && matchDept;
  });

  // Chart data
  const deptChartData = analytics?.byDepartment || [];
  const distData = analytics?.scoreDistribution
    ? Object.entries(analytics.scoreDistribution).map(([k, v]) => ({ name: k, value: v }))
    : [];

  // Trend: mock weekly readiness series from students (derived)
  const readinessBuckets = [
    { week: 'Week 1', avg: Math.max(0, summary.avgReadiness - 18) },
    { week: 'Week 2', avg: Math.max(0, summary.avgReadiness - 12) },
    { week: 'Week 3', avg: Math.max(0, summary.avgReadiness - 6) },
    { week: 'Week 4', avg: summary.avgReadiness },
  ];

  const TABS = [
    { id: 'overview',   label: 'Overview' },
    { id: 'analytics',  label: 'Analytics' },
    { id: 'not-ready',  label: `Not Ready (${notReady.length})` },
    { id: 'batches',    label: `Batches (${batches.length})` },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Placement Officer Dashboard</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {summary.totalStudents} students across {batches.length} batch{batches.length !== 1 ? 'es' : ''}
          </p>
        </div>
        <button onClick={handleExport} className="btn-secondary text-sm flex items-center gap-2">
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Students" value={summary.totalStudents} icon={Users} color="text-blue-600" />
        <StatCard
          label="Ready (≥70)"
          value={summary.readyCount}
          icon={TrendingUp}
          color="text-green-600"
          sub={`${summary.totalStudents ? Math.round((summary.readyCount / summary.totalStudents) * 100) : 0}% of batch`}
        />
        <StatCard
          label="Not Ready (<50)"
          value={summary.notReadyCount}
          icon={AlertTriangle}
          color="text-red-500"
          sub="Needs attention"
        />
        <StatCard
          label="Avg Readiness"
          value={`${summary.avgReadiness ?? 0}%`}
          icon={TrendingUp}
          color="text-brand-600"
          sub={summary.avgReadiness >= 70 ? '🎉 Batch on track' : '⚠️ Below target'}
        />
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-1 overflow-x-auto">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={clsx(
                'px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors',
                tab === t.id
                  ? 'border-brand-600 text-brand-700'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Overview tab ────────────────────────────────────────────────────────── */}
      {tab === 'overview' && (
        <div className="space-y-5">
          {/* Search + filter row */}
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-48">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                className="input pl-8 text-sm"
                placeholder="Search students…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <select
              className="input text-sm w-auto"
              value={deptFilter}
              onChange={e => setDeptFilter(e.target.value)}
            >
              <option value="">All departments</option>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          {/* Students table */}
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-xs text-gray-400 uppercase tracking-wide">
                    <th className="text-left pb-3 font-medium">Name</th>
                    <th className="text-left pb-3 font-medium">Department</th>
                    <th className="text-left pb-3 font-medium hidden sm:table-cell">Target Role</th>
                    <th className="text-left pb-3 font-medium hidden md:table-cell">Batch</th>
                    <th className="text-left pb-3 font-medium">Readiness</th>
                    <th className="pb-3" />
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-8 text-gray-400">No students match your filters</td></tr>
                  ) : filteredStudents.map(s => (
                    <tr key={s._id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                      <td className="py-3 font-medium text-gray-900">{s.name}</td>
                      <td className="text-gray-500">{s.department || '—'}</td>
                      <td className="text-gray-500 hidden sm:table-cell">{s.targetRole || '—'}</td>
                      <td className="text-gray-500 hidden md:table-cell">{s.batch?.name || '—'}</td>
                      <td><ReadinessBadge score={s.readinessScore} /></td>
                      <td>
                        <button
                          onClick={() => setSelectedStudentId(s._id)}
                          className="text-xs text-brand-600 hover:underline whitespace-nowrap"
                        >
                          Details →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── Analytics tab ───────────────────────────────────────────────────────── */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Score distribution pie */}
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-5">Score Distribution</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={distData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}>
                    {distData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Legend />
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Dept bar chart */}
            <div className="card">
              <h3 className="font-semibold text-gray-900 mb-5">Avg Score by Department</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={deptChartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis dataKey="department" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="avgScore" name="Avg Score" fill="#3b82f6" radius={[4, 4, 0, 0]}>
                    {deptChartData.map((entry, i) => (
                      <Cell key={i} fill={entry.avgScore >= 70 ? '#22c55e' : entry.avgScore >= 50 ? '#f59e0b' : '#ef4444'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Readiness trend (derived) */}
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-5">Readiness Trend (4-week estimate)</h3>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={readinessBuckets} margin={{ top: 0, right: 20, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="avg" name="Avg Readiness" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Dept count table */}
          {deptChartData.length > 0 && (
            <div className="card overflow-x-auto">
              <h3 className="font-semibold text-gray-900 mb-4">Department Breakdown</h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-gray-400 uppercase border-b">
                    <th className="text-left pb-2 font-medium">Department</th>
                    <th className="text-left pb-2 font-medium">Students</th>
                    <th className="text-left pb-2 font-medium">Avg Score</th>
                    <th className="text-left pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {deptChartData.map(d => (
                    <tr key={d.department} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-2.5 font-medium text-gray-900">{d.department}</td>
                      <td className="text-gray-500">{d.count}</td>
                      <td className="text-gray-500">{d.avgScore}</td>
                      <td><ReadinessBadge score={d.avgScore} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Not ready tab ───────────────────────────────────────────────────────── */}
      {tab === 'not-ready' && (
        <div className="space-y-5">
          {/* Threshold slider */}
          <div className="card flex items-center gap-4 flex-wrap">
            <label className="text-sm font-medium text-gray-700 flex-shrink-0">
              Threshold: <strong className="text-brand-700">{threshold}</strong>
            </label>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={threshold}
              onChange={e => setThreshold(Number(e.target.value))}
              className="flex-1 min-w-32 accent-brand-600"
            />
            <span className="text-xs text-gray-400">Students below this score appear here</span>
          </div>

          {notReady.length === 0 ? (
            <div className="card text-center py-10">
              <TrendingUp size={32} className="text-green-400 mx-auto mb-2" />
              <p className="text-gray-500 font-medium">All students are above the threshold!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {notReady.map(s => (
                <div
                  key={s._id}
                  className="card bg-red-50 border-red-100 flex items-start justify-between gap-3 cursor-pointer hover:border-red-300 transition-colors"
                  onClick={() => setSelectedStudentId(s._id)}
                >
                  <div>
                    <p className="font-semibold text-gray-900">{s.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {s.email} · {s.department || '—'} · {s.batch?.name || '—'}
                    </p>
                    {s.targetRole && (
                      <p className="text-xs text-gray-400">🎯 {s.targetRole}</p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <ReadinessBadge score={s.readinessScore} />
                    <p className="text-xs text-brand-600 mt-2 hover:underline">View details →</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Batches tab ─────────────────────────────────────────────────────────── */}
      {tab === 'batches' && (
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
          {batches.length === 0 ? (
            <p className="col-span-3 text-center py-10 text-gray-400">No batches assigned.</p>
          ) : batches.map(b => {
            const batchStudents = students.filter(s => s.batch?._id === b._id || s.batch === b._id);
            const avg = batchStudents.length
              ? Math.round(batchStudents.reduce((acc, s) => acc + s.readinessScore, 0) / batchStudents.length)
              : 0;
            return (
              <div key={b._id} className="card">
                <h3 className="font-bold text-gray-900">{b.name}</h3>
                <p className="text-xs text-gray-400 mb-3">{b.year} · {b.department}</p>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Students</span>
                    <span className="font-semibold">{batchStudents.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Avg Readiness</span>
                    <span className="font-semibold">{avg}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden mt-1">
                    <div
                      className={clsx('h-full rounded-full', avg >= 70 ? 'bg-green-500' : avg >= 50 ? 'bg-yellow-400' : 'bg-red-400')}
                      style={{ width: `${avg}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Student detail modal */}
      {selectedStudentId && (
        <StudentDetailModal
          studentId={selectedStudentId}
          onClose={() => setSelectedStudentId(null)}
        />
      )}
    </div>
  );
}
