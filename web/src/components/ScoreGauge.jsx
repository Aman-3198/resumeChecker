import React from 'react';
import { RadialBarChart, RadialBar, ResponsiveContainer } from 'recharts';
import clsx from 'clsx';

const getColor = (score) => {
  if (score >= 70) return '#22c55e';
  if (score >= 50) return '#f59e0b';
  return '#ef4444';
};

const getLabel = (score) => {
  if (score >= 70) return 'Good';
  if (score >= 50) return 'Fair';
  return 'Needs Work';
};

export default function ScoreGauge({ score, label = 'ATS Score', size = 180 }) {
  const color = getColor(score);
  const data = [{ value: score, fill: color }];

  return (
    <div className="flex flex-col items-center">
      <div style={{ width: size, height: size }} className="relative">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%"
            cy="50%"
            innerRadius="70%"
            outerRadius="100%"
            startAngle={180}
            endAngle={-180}
            data={data}
            barSize={12}
          >
            <RadialBar dataKey="value" cornerRadius={6} background={{ fill: '#f3f4f6' }} />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold" style={{ color }}>{score}</span>
          <span className="text-xs text-gray-400 mt-0.5">/100</span>
        </div>
      </div>
      <div className="text-center mt-2">
        <p className="text-sm font-semibold text-gray-700">{label}</p>
        <p className="text-xs font-medium mt-0.5" style={{ color }}>{getLabel(score)}</p>
      </div>
    </div>
  );
}
