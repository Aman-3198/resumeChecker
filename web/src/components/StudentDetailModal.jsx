import React, { useState, useEffect } from 'react';
import { officerApi } from '../services/api';
import { X, User, TrendingUp } from 'lucide-react';
import clsx from 'clsx';

const ReadinessBar = ({ label, value, weight, color }) => (
  <div>
    <div className="flex justify-between text-xs mb-1">
      <span className="text-gray-600 font-medium">{label}</span>
      <span className="text-gray-400">{value}/100 · weight {weight}</span>
    </div>
    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
      <div
        className={clsx('h-full rounded-full transition-all duration-700', color)}
        style={{ width: `${Math.min(value, 100)}%` }}
      />
    </div>
  </div>
);

export default function StudentDetailModal({ studentId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!studentId) return;
    officerApi.studentDetail(studentId)
      .then(res => setData(res.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [studentId]);

  if (!studentId) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-brand-600 flex items-center justify-center text-white font-bold text-sm">
                {data?.student?.name?.[0]?.toUpperCase() ?? '?'}
              </div>
              <div>
                <h2 className="font-bold text-gray-900">{data?.student?.name ?? '...'}</h2>
                <p className="text-xs text-gray-400">{data?.student?.email}</p>
              </div>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
              <X size={20} />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {loading ? (
              <div className="text-center py-10 text-gray-400">Loading...</div>
            ) : !data ? (
              <p className="text-center text-red-500">Could not load student data.</p>
            ) : (
              <>
                {/* Info row */}
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {[
                    ['Department', data.student.department || '—'],
                    ['Batch', data.student.batch?.name || '—'],
                    ['Target Role', data.student.targetRole || '—'],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-400">{k}</p>
                      <p className="font-medium text-gray-900">{v}</p>
                    </div>
                  ))}
                  <div className="bg-brand-50 rounded-lg p-3">
                    <p className="text-xs text-brand-600">Composite Score</p>
                    <p className="text-2xl font-bold text-brand-700">{data.compositeScore}</p>
                  </div>
                </div>

                {/* Readiness breakdown */}
                <div className="card space-y-4">
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                    <TrendingUp size={16} className="text-brand-500" />
                    Readiness Breakdown
                  </h3>
                  <ReadinessBar label="Resume ATS Score" value={data.readinessBreakdown.resumeScore} weight="35%" color="bg-blue-500" />
                  <ReadinessBar label="Mock Interview Avg" value={data.readinessBreakdown.interviewScore} weight="30%" color="bg-purple-500" />
                  <ReadinessBar label="Skill-Gap Closure" value={data.readinessBreakdown.gapClosure} weight="20%" color="bg-green-500" />
                  <ReadinessBar label="Application Activity" value={data.readinessBreakdown.applicationActivity} weight="15%" color="bg-orange-400" />
                </div>

                {/* What's missing */}
                {data.compositeScore < 50 && (
                  <div className="bg-red-50 border border-red-100 rounded-xl p-4">
                    <p className="text-sm font-semibold text-red-700 mb-2">Why "Not Ready"</p>
                    <ul className="space-y-1 text-sm text-red-600">
                      {data.readinessBreakdown.resumeScore < 50 && <li>• Resume ATS score below 50 — needs improvement</li>}
                      {data.readinessBreakdown.interviewScore < 50 && <li>• No completed mock interview yet</li>}
                      {data.readinessBreakdown.gapClosure < 30 && <li>• Skill-gap roadmap largely incomplete</li>}
                      {data.readinessBreakdown.applicationActivity < 20 && <li>• Has not tracked any applications</li>}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="px-6 py-4 border-t border-gray-100">
            <button onClick={onClose} className="btn-secondary w-full">Close</button>
          </div>
        </div>
      </div>
    </>
  );
}
