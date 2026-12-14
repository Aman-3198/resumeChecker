import React from 'react';
import clsx from 'clsx';

const getColor = (score) => {
  if (score >= 70) return { bar: 'bg-green-500', text: 'text-green-700', bg: 'bg-green-50 border-green-200' };
  if (score >= 50) return { bar: 'bg-yellow-400', text: 'text-yellow-700', bg: 'bg-yellow-50 border-yellow-200' };
  return { bar: 'bg-red-400', text: 'text-red-600', bg: 'bg-red-50 border-red-200' };
};

export default function MatchScoreBar({ match, onSave, onApply }) {
  const { score, job, reasons = [], matchedSkills = [], missingSkills = [] } = match;
  const c = getColor(score);
  const [expanded, setExpanded] = React.useState(false);

  return (
    <div className={clsx('border rounded-xl p-4 transition-all', c.bg)}>
      {/* Top row */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-gray-900 truncate">{job?.title}</p>
          <p className="text-xs text-gray-500 truncate">{job?.company} · {job?.location}</p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="text-right">
            <span className={clsx('text-2xl font-bold', c.text)}>{score}</span>
            <span className="text-xs text-gray-400">%</span>
          </div>
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-xs text-gray-400 hover:text-gray-700 underline"
          >
            {expanded ? 'less' : 'why'}
          </button>
        </div>
      </div>

      {/* Score bar */}
      <div className="h-1.5 bg-white/70 rounded-full mt-3 overflow-hidden">
        <div className={clsx('h-full rounded-full transition-all duration-700', c.bar)} style={{ width: `${score}%` }} />
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="mt-4 space-y-3 text-sm">
          {reasons.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1.5">Match reasons</p>
              <ul className="space-y-1">
                {reasons.map((r, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-gray-600">
                    <span className="text-green-500 mt-0.5 flex-shrink-0">✓</span> {r}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {matchedSkills.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1.5">Skills you have</p>
              <div className="flex flex-wrap gap-1.5">
                {matchedSkills.map(s => (
                  <span key={s} className="badge bg-green-100 text-green-700">{s}</span>
                ))}
              </div>
            </div>
          )}
          {missingSkills.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1.5">Skills to learn</p>
              <div className="flex flex-wrap gap-1.5">
                {missingSkills.map(s => (
                  <span key={s} className="badge bg-red-100 text-red-700">{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            {onSave && (
              <button onClick={() => onSave(job._id)} className="btn-secondary text-xs">
                💾 Save to Kanban
              </button>
            )}
            {onApply && job?.applicationUrl && (
              <a href={job.applicationUrl} target="_blank" rel="noopener noreferrer" className="btn-primary text-xs">
                Apply ↗
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
