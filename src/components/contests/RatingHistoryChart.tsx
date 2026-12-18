'use client';

import * as React from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface RatingChartDatum {
  date: string;
  name: string;
  rating: number | undefined;
}

interface RatingHistoryChartProps {
  data: RatingChartDatum[];
}

interface RatingTooltipPayload {
  payload?: RatingChartDatum;
  value?: number;
}

function RatingTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: RatingTooltipPayload[];
}) {
  if (!active || !payload || payload.length === 0 || !payload[0]) return null;
  const datum = payload[0].payload;

  return (
    <div className="apple-glass-overlay rounded-xl border border-zinc-200/80 px-3 py-2 text-xs shadow-lg dark:border-white/10">
      <div className="font-semibold text-zinc-900 dark:text-zinc-100">
        {datum?.name ?? datum?.date}
      </div>
      <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">{datum?.date}</div>
      <div className="mt-1 font-mono font-bold text-[#ffa116]">
        Rating: {payload[0].value ?? '—'}
      </div>
    </div>
  );
}

export function RatingHistoryChart({ data }: RatingHistoryChartProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.18} />
        <XAxis dataKey="date" fontSize={11} tick={{ fill: '#9ca3af' }} axisLine={{ stroke: '#3f3f46' }} />
        <YAxis fontSize={11} domain={['auto', 'auto']} tick={{ fill: '#9ca3af' }} axisLine={{ stroke: '#3f3f46' }} />
        <Tooltip
          cursor={{ stroke: 'rgba(255, 161, 22, 0.35)', strokeWidth: 1 }}
          content={<RatingTooltip />}
        />
        <Line
          type="monotone"
          dataKey="rating"
          stroke="#ffa116"
          strokeWidth={2}
          dot={{ r: 3, fill: '#ffa116' }}
          activeDot={{ r: 5, fill: '#ffa116', stroke: '#161618', strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
