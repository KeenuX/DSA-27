'use client';

import * as React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface PhaseChartDatum {
  name: string;
  Solved: number;
  Remaining: number;
}

interface PhaseProgressChartProps {
  data: PhaseChartDatum[];
}

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
}

function PhaseTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="apple-glass-overlay rounded-xl border border-zinc-200/80 px-3 py-2 text-xs shadow-lg dark:border-white/10">
      <div className="mb-1 font-semibold text-zinc-900 dark:text-zinc-100">{label}</div>
      <div className="space-y-0.5">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: entry.name === 'Solved' ? '#ffa116' : '#71717a',
                }}
              />
              {entry.name}
            </span>
            <span
              className="font-mono font-semibold"
              style={{
                color: entry.name === 'Solved' ? '#ffa116' : undefined,
              }}
            >
              {entry.value ?? 0}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PhaseProgressChart({ data }: PhaseProgressChartProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.18} />
        <XAxis dataKey="name" fontSize={12} tick={{ fill: '#9ca3af' }} axisLine={{ stroke: '#3f3f46' }} />
        <YAxis fontSize={12} tick={{ fill: '#9ca3af' }} axisLine={{ stroke: '#3f3f46' }} />
        <Tooltip
          cursor={{ fill: 'rgba(255, 161, 22, 0.08)', radius: 6 }}
          content={<PhaseTooltip />}
        />
        <Bar dataKey="Solved" stackId="a" fill="#ffa116" radius={[0, 0, 0, 0]} />
        <Bar dataKey="Remaining" stackId="a" fill="#3f3f46" opacity={0.35} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
