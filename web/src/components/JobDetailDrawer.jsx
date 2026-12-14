import React, { useState } from 'react';
import { applicationApi } from '../services/api';
import toast from 'react-hot-toast';
import { X, MapPin, Briefcase, ExternalLink, Bookmark, Calendar } from 'lucide-react';
import clsx from 'clsx';

const typeColor = {
  internship: 'bg-blue-100 text-blue-700',
  'full-time': 'bg-green-100 text-green-700',
  'part-time': 'bg-purple-100 text-purple-700',
  contract: 'bg-orange-100 text-orange-700',
};

export default function JobDetailDrawer({ job, matchScore, onClose }) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  if (!job) return null;

  const handleSave = async () => {
    if (saving || saved) return;
    setSaving(true);
    try {
      await applicationApi.add({ jobId: job._id, status: 'saved' });
      setSaved(true);
      toast.success('Saved to Application Tracker!');
    } catch (err) {
      const msg = err.response?.data?.message || '';
      if (msg.includes('already')) {
        setSaved(true);
        toast('Already in your tracker', { icon: 'ℹ️' });
      } else {
        toast.error('Failed to save');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/30 z-40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full max-w-lg bg-white shadow-2xl z-50 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-gray-100">
          <div className="flex-1 min-w-0 pr-4">
            <h2 className="text-xl font-bold text-gray-900 leading-tight">{job.title}</h2>
            <p className="text-gray-500 mt-0.5">{job.company}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700 mt-0.5">
            <X size={22} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Meta */}
          <div className="flex flex-wrap gap-3">
            <span className={clsx('badge', typeColor[job.type] || 'bg-gray-100 text-gray-600')}>
              {job.type}
            </span>
            {job.location && (
              <span className="flex items-center gap-1 text-sm text-gray-500">
                <MapPin size={13} /> {job.location}
              </span>
            )}
            {job.experienceLevel && (
              <span className="flex items-center gap-1 text-sm text-gray-500">
                <Briefcase size={13} /> {job.experienceLevel}
              </span>
            )}
            {job.deadline && (
              <span className="flex items-center gap-1 text-sm text-gray-500">
                <Calendar size={13} /> Deadline: {new Date(job.deadline).toLocaleDateString()}
              </span>
            )}
          </div>

          {/* AI match score */}
          {matchScore != null && (
            <div className="bg-brand-50 border border-brand-100 rounded-xl p-4">
              <p className="text-xs font-semibold text-brand-600 mb-1">AI Match Score</p>
              <div className="flex items-center gap-3">
                <span className={clsx(
                  'text-3xl font-bold',
                  matchScore >= 70 ? 'text-green-600' : matchScore >= 50 ? 'text-yellow-600' : 'text-red-500'
                )}>
                  {matchScore}%
                </span>
                <div className="flex-1 h-2 bg-white rounded-full overflow-hidden">
                  <div
                    className={clsx('h-full rounded-full', matchScore >= 70 ? 'bg-green-500' : matchScore >= 50 ? 'bg-yellow-400' : 'bg-red-400')}
                    style={{ width: `${matchScore}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Description */}
          {job.description && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">About the Role</h3>
              <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-wrap">{job.description}</p>
            </div>
          )}

          {/* Required skills */}
          {job.requiredSkills?.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Required Skills</h3>
              <div className="flex flex-wrap gap-2">
                {job.requiredSkills.map(s => (
                  <span key={s} className="badge bg-brand-50 text-brand-700">{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* Nice-to-have skills */}
          {job.niceToHaveSkills?.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Nice to Have</h3>
              <div className="flex flex-wrap gap-2">
                {job.niceToHaveSkills.map(s => (
                  <span key={s} className="badge bg-gray-100 text-gray-600">{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* Salary */}
          {job.salaryRange?.min && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-1">Salary Range</h3>
              <p className="text-sm text-gray-600">
                {job.salaryRange.currency} {job.salaryRange.min.toLocaleString()} – {job.salaryRange.max?.toLocaleString()}
              </p>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="p-6 border-t border-gray-100 flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving || saved}
            className={clsx(
              'btn-secondary flex items-center gap-2 flex-1',
              saved && 'opacity-60 cursor-default'
            )}
          >
            <Bookmark size={15} className={saved ? 'fill-current' : ''} />
            {saved ? 'Saved' : saving ? 'Saving...' : 'Save to Tracker'}
          </button>
          {job.applicationUrl && (
            <a
              href={job.applicationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary flex items-center gap-2 flex-1 justify-center"
            >
              Apply Now <ExternalLink size={14} />
            </a>
          )}
        </div>
      </div>
    </>
  );
}
