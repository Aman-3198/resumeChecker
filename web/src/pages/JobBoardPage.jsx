import React, { useState, useEffect, useCallback } from 'react';
import { jobApi, applicationApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import JobDetailDrawer from '../components/JobDetailDrawer';
import PostJobModal from '../components/PostJobModal';
import toast from 'react-hot-toast';
import { Search, MapPin, Briefcase, Bookmark, Plus, SlidersHorizontal } from 'lucide-react';
import clsx from 'clsx';

const typeColor = {
  internship:  'bg-blue-100 text-blue-700',
  'full-time': 'bg-green-100 text-green-700',
  'part-time': 'bg-purple-100 text-purple-700',
  contract:    'bg-orange-100 text-orange-700',
};

const levelColor = {
  fresher: 'bg-teal-50 text-teal-700',
  junior:  'bg-sky-50 text-sky-700',
  mid:     'bg-indigo-50 text-indigo-700',
  senior:  'bg-violet-50 text-violet-700',
};

function JobCard({ job, onSelect, onSave }) {
  return (
    <div
      className="card hover:shadow-md hover:border-brand-200 transition-all cursor-pointer"
      onClick={() => onSelect(job)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-semibold text-gray-900 truncate">{job.title}</h3>
          <p className="text-sm text-gray-500 mt-0.5">{job.company}{job.source === 'linkedin' && <span className="ml-2 badge bg-sky-50 text-sky-700">LinkedIn</span>}</p>
        </div>
        <span className={clsx('badge flex-shrink-0', typeColor[job.type] || 'bg-gray-100 text-gray-600')}>
          {job.type}
        </span>
      </div>

      <div className="flex flex-wrap gap-3 mt-3 text-xs text-gray-400">
        {job.location && (
          <span className="flex items-center gap-1">
            <MapPin size={11} /> {job.location}
          </span>
        )}
        {job.experienceLevel && (
          <span className={clsx('badge', levelColor[job.experienceLevel] || 'bg-gray-100 text-gray-500')}>
            {job.experienceLevel}
          </span>
        )}
        {job.deadline && (
          <span className="flex items-center gap-1 text-orange-500">
            ⏰ {new Date(job.deadline).toLocaleDateString()}
          </span>
        )}
      </div>

      {job.requiredSkills?.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {job.requiredSkills.slice(0, 5).map(s => (
            <span key={s} className="badge bg-gray-100 text-gray-600">{s}</span>
          ))}
          {job.requiredSkills.length > 5 && (
            <span className="badge bg-gray-100 text-gray-400">+{job.requiredSkills.length - 5}</span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-50">
        <p className="text-xs text-gray-300">{new Date(job.createdAt).toLocaleDateString()}</p>
        <button
          onClick={e => { e.stopPropagation(); onSave(job._id); }}
          className="btn-secondary text-xs flex items-center gap-1 py-1.5"
        >
          <Bookmark size={11} /> Save
        </button>
      </div>
    </div>
  );
}

export default function JobBoardPage() {
  const { user } = useAuth();
  const isOfficer = user?.role === 'placement_officer' || user?.role === 'admin';

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useState({ q: '', type: '', location: '', page: 1, limit: 20 });
  const [total, setTotal] = useState(0);
  const [selectedJob, setSelectedJob] = useState(null);
  const [showPostModal, setShowPostModal] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== ''));
      const res = await jobApi.list(clean);
      setJobs(res.data.data.jobs);
      setTotal(res.data.data.pagination.total);
    } catch {}
    finally { setLoading(false); }
  }, [params]);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  const setParam = (key, value) => setParams(p => ({ ...p, [key]: value, page: 1 }));

  const handleSave = async (jobId) => {
    try {
      await applicationApi.add({ jobId, status: 'saved' });
      toast.success('Saved to Application Tracker!');
    } catch (err) {
      const msg = err.response?.data?.message || '';
      toast(msg.includes('already') ? 'Already saved!' : msg || 'Failed', {
        icon: msg.includes('already') ? 'ℹ️' : '❌',
      });
    }
  };

  const handleJobCreated = (job) => {
    setJobs(js => [job, ...js]);
    setTotal(t => t + 1);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Job Board</h1>
          <p className="text-gray-500 mt-0.5 text-sm">{total} openings available</p>
        </div>
        {isOfficer && (
          <button
            onClick={() => setShowPostModal(true)}
            className="btn-primary text-sm flex items-center gap-2"
          >
            <Plus size={15} /> Post a Job
          </button>
        )}
      </div>

      {/* Search bar */}
      <div className="card p-4 space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="input pl-9 text-sm"
              placeholder="Search roles, companies, skills…"
              value={params.q}
              onChange={e => setParam('q', e.target.value)}
            />
          </div>
          <button
            onClick={() => setShowFilters(f => !f)}
            className={clsx(
              'btn-secondary text-sm flex items-center gap-2',
              showFilters && 'bg-brand-50 border-brand-300 text-brand-700'
            )}
          >
            <SlidersHorizontal size={14} /> Filters
          </button>
        </div>

        {showFilters && (
          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            <select className="input text-sm" value={params.type} onChange={e => setParam('type', e.target.value)}>
              <option value="">All types</option>
              <option value="internship">Internship</option>
              <option value="full-time">Full-time</option>
              <option value="part-time">Part-time</option>
              <option value="contract">Contract</option>
            </select>
            <input
              className="input text-sm"
              placeholder="Location…"
              value={params.location}
              onChange={e => setParam('location', e.target.value)}
            />
          </div>
        )}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="text-center py-16 text-gray-400">
          <div className="animate-spin w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full mx-auto mb-3" />
          Loading jobs…
        </div>
      ) : jobs.length === 0 ? (
        <div className="text-center py-16">
          <Briefcase size={36} className="text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400">No jobs found. Try different filters.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {jobs.map(job => (
            <JobCard key={job._id} job={job} onSelect={setSelectedJob} onSave={handleSave} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {total > params.limit && (
        <div className="flex items-center justify-center gap-3">
          <button
            disabled={params.page <= 1}
            onClick={() => setParams(p => ({ ...p, page: p.page - 1 }))}
            className="btn-secondary text-sm disabled:opacity-40"
          >
            ← Previous
          </button>
          <span className="text-sm text-gray-500">
            Page {params.page} of {Math.ceil(total / params.limit)}
          </span>
          <button
            disabled={params.page * params.limit >= total}
            onClick={() => setParams(p => ({ ...p, page: p.page + 1 }))}
            className="btn-secondary text-sm disabled:opacity-40"
          >
            Next →
          </button>
        </div>
      )}

      {/* Job detail drawer */}
      {selectedJob && (
        <JobDetailDrawer
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
        />
      )}

      {/* Post job modal (officer only) */}
      {showPostModal && (
        <PostJobModal
          onClose={() => setShowPostModal(false)}
          onCreated={handleJobCreated}
        />
      )}
    </div>
  );
}
