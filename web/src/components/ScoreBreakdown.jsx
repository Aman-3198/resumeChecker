import React from 'react';

const categories = [
  { key: 'keywords', label: 'Keywords', max: 25, color: 'bg-blue-500' },
  { key: 'formatting', label: 'Formatting', max: 20, color: 'bg-purple-500' },
  { key: 'impact', label: 'Impact & Metrics', max: 20, color: 'bg-green-500' },
  { key: 'structure', label: 'Structure', max: 20, color: 'bg-orange-500' },
  { key: 'relevance', label: 'Relevance', max: 15, color: 'bg-pink-500' },
];

export default function ScoreBreakdown({ breakdown }) {
  if (!breakdown) return null;
  return (
    <div className="space-y-4">
      {categories.map(({ key, label, max, color }) => {
        const item = breakdown[key];
        if (!item) return null;
        const pct = Math.min((item.score / max) * 100, 100);
        return (
          <div key={key}>
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium text-gray-700">{label}</span>
              <span className="text-gray-500">{item.score}/{max}</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
            </div>
            {item.feedback && <p className="text-xs text-gray-400 mt-1">{item.feedback}</p>}
          </div>
        );
      })}
    </div>
  );
}
