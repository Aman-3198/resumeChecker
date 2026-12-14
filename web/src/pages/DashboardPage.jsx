import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { resumeApi } from '../services/api';
import ScoreGauge from '../components/ScoreGauge';
import { Upload, ArrowRight, TrendingUp, MessageSquare, Briefcase } from 'lucide-react';
import clsx from 'clsx';

const StatusBadge = ({ status }) => {
  const colors = {
    done: 'bg-green-100 text-green-700',
    processing: 'bg-yellow-100 text-yellow-700',
    pending: 'bg-gray-100 text-gray-600',
    failed: 'bg-red-100 text-red-700',
  };
  return (
    <span className={clsx('badge', colors[status] || colors.pending)}>
      {status}
    </span>
  );
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    resumeApi.list()
      .then((res) => setResumes(res.data.data.resumes || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const latestResume = resumes[0];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Welcome */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-gray-500 mt-1">
          {latestResume ? 'Here\'s your placement readiness snapshot.' : 'Upload your resume to get started.'}
        </p>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { to: '/upload', icon: Upload, label: 'Upload Resume', color: 'bg-blue-50 text-blue-700' },
          { to: '/jobs', icon: Briefcase, label: 'Browse Jobs', color: 'bg-green-50 text-green-700' },
          { to: '/interview', icon: MessageSquare, label: 'Mock Interview', color: 'bg-purple-50 text-purple-700' },
          { to: '/kanban', icon: TrendingUp, label: 'Track Apps', color: 'bg-orange-50 text-orange-700' },
        ].map(({ to, icon: Icon, label, color }) => (
          <Link key={to} to={to} className={clsx('card flex flex-col items-center gap-2 py-5 hover:shadow-md transition-shadow text-center', color)}>
            <Icon size={24} />
            <span className="text-sm font-medium">{label}</span>
          </Link>
        ))}
      </div>

      {/* Resume score */}
      {latestResume && latestResume.analysisStatus === 'done' && (
        <div className="card flex flex-col md:flex-row items-center gap-6">
          <ScoreGauge score={latestResume.atsScore || 0} />
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900 mb-1">Latest Resume Analysis</h3>
            <p className="text-sm text-gray-500 mb-3">
              {latestResume.originalName} · Target: {latestResume.targetRole}
            </p>
            {latestResume.skills?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {latestResume.skills.slice(0, 8).map((s) => (
                  <span key={s} className="badge bg-brand-50 text-brand-700">{s}</span>
                ))}
              </div>
            )}
            <Link to={`/analysis/${latestResume._id}`} className="btn-primary inline-flex items-center gap-2 text-sm">
              View full analysis <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      )}

      {/* Recent resumes list */}
      {resumes.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900 mb-4">Your Resumes</h3>
          <div className="space-y-3">
            {resumes.map((r) => (
              <div key={r._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-gray-900">{r.originalName}</p>
                  <p className="text-xs text-gray-400">{r.targetRole} · {new Date(r.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={r.analysisStatus} />
                  {r.analysisStatus === 'done' && (
                    <Link to={`/analysis/${r._id}`} className="text-brand-600 hover:underline text-sm">View</Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!loading && resumes.length === 0 && (
        <div className="card text-center py-12">
          <Upload size={40} className="text-gray-300 mx-auto mb-3" />
          <h3 className="font-semibold text-gray-700">No resumes yet</h3>
          <p className="text-sm text-gray-400 mb-4">Upload your resume to get an ATS score and skill-gap roadmap.</p>
          <Link to="/upload" className="btn-primary inline-block">Upload Resume</Link>
        </div>
      )}
    </div>
  );
}
