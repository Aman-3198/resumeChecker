import React, { useState } from 'react';
import { roadmapApi } from '../services/api';
import toast from 'react-hot-toast';
import { ChevronDown, ChevronUp, ExternalLink, Clock, CheckCircle2, Circle } from 'lucide-react';
import clsx from 'clsx';

const priorityStyle = {
  high:   { badge: 'bg-red-100 text-red-700',    bar: 'bg-red-400' },
  medium: { badge: 'bg-yellow-100 text-yellow-700', bar: 'bg-yellow-400' },
  low:    { badge: 'bg-green-100 text-green-700',  bar: 'bg-green-400' },
};

const resourceTypeIcon = { video: '▶', article: '📄', course: '🎓', practice: '💻', other: '🔗' };

function SkillItem({ item, resumeId, onToggle }) {
  const [open, setOpen] = useState(false);
  const [toggling, setToggling] = useState(false);
  const style = priorityStyle[item.priority] || priorityStyle.medium;

  const handleToggle = async (e) => {
    e.stopPropagation();
    if (toggling) return;
    setToggling(true);
    try {
      await roadmapApi.toggleSkill(resumeId, item._id);
      onToggle();
    } catch {
      toast.error('Failed to update');
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className={clsx(
      'border rounded-lg transition-all',
      item.completed ? 'border-green-200 bg-green-50/50' : 'border-gray-200 bg-white'
    )}>
      {/* Header row */}
      <div
        className="flex items-center gap-3 p-3 cursor-pointer"
        onClick={() => setOpen(!open)}
      >
        <button
          onClick={handleToggle}
          disabled={toggling}
          className="flex-shrink-0 text-gray-400 hover:text-green-600 transition-colors disabled:opacity-40"
          title={item.completed ? 'Mark incomplete' : 'Mark complete'}
        >
          {item.completed
            ? <CheckCircle2 size={20} className="text-green-500" />
            : <Circle size={20} />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={clsx(
              'text-sm font-semibold',
              item.completed ? 'line-through text-gray-400' : 'text-gray-900'
            )}>
              {item.skill}
            </span>
            <span className={clsx('badge text-xs', style.badge)}>{item.priority}</span>
            <span className="text-xs text-gray-400">{item.currentLevel} → {item.requiredLevel}</span>
          </div>

          {/* Resource pills */}
          {item.resources?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {item.resources.slice(0, 2).map((r, i) => (
                <span key={i} className="inline-flex items-center gap-1 text-xs text-brand-600">
                  <span>{resourceTypeIcon[r.type] || '🔗'}</span>
                  <span className="max-w-[120px] truncate">{r.name}</span>
                  <span className="text-gray-400">· {r.estimatedHours}h</span>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex-shrink-0">
          {open ? <ChevronUp size={15} className="text-gray-400" /> : <ChevronDown size={15} className="text-gray-400" />}
        </div>
      </div>

      {/* Expanded resources */}
      {open && item.resources?.length > 0 && (
        <div className="border-t border-gray-100 px-4 pb-3 pt-2 space-y-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Learning Resources</p>
          {item.resources.map((r, i) => (
            <a
              key={i}
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 hover:bg-brand-50 transition-colors group"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-base">{resourceTypeIcon[r.type] || '🔗'}</span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 group-hover:text-brand-700 truncate">{r.name}</p>
                  <p className="text-xs text-gray-400 flex items-center gap-1">
                    <Clock size={10} /> {r.estimatedHours} hrs · {r.type}
                  </p>
                </div>
              </div>
              <ExternalLink size={13} className="text-gray-300 group-hover:text-brand-500 flex-shrink-0 ml-2" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export default function RoadmapCard({ roadmap, resumeId, onUpdate }) {
  if (!roadmap) return null;
  const { items = [], gapClosurePercent = 0, totalSkillsRequired = 0, skillsAlreadyHave = 0 } = roadmap;
  const done = items.filter(i => i.completed).length;

  return (
    <div className="card">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-gray-900">Skill-Gap Roadmap</h3>
        <span className="text-sm font-semibold text-brand-600">{gapClosurePercent}% closed</span>
      </div>

      {/* Stats row */}
      <div className="flex gap-4 text-xs text-gray-500 mb-3">
        <span>✅ Have: <strong>{skillsAlreadyHave}</strong></span>
        <span>🎯 Need: <strong>{totalSkillsRequired}</strong></span>
        <span>📌 Completed: <strong>{done}/{items.length}</strong></span>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-5">
        <div
          className="h-full bg-brand-500 rounded-full transition-all duration-700"
          style={{ width: `${gapClosurePercent}%` }}
        />
      </div>

      {/* Items */}
      <div className="space-y-2">
        {items.length === 0 && (
          <p className="text-sm text-gray-400 text-center py-4">No skill gaps found — great shape!</p>
        )}
        {items.map((item) => (
          <SkillItem
            key={item._id}
            item={item}
            resumeId={resumeId}
            onToggle={onUpdate}
          />
        ))}
      </div>
    </div>
  );
}
