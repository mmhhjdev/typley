'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { WpmBucketPoint } from '@/lib/scoring/metrics';

export function WpmChart({
  data,
  netLabel,
  grossLabel,
}: {
  data: WpmBucketPoint[];
  netLabel: string;
  grossLabel: string;
}) {
  if (!data || data.length === 0) return null;

  return (
    <div className="h-60 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="typlayOrangeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#FF7A1A" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#FF7A1A" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: 'var(--text-muted)' }}
            stroke="var(--border)"
          />
          <YAxis
            tick={{ fontSize: 12, fill: 'var(--text-muted)' }}
            stroke="var(--border)"
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--border)',
              borderRadius: '12px',
              color: 'var(--text)',
              fontSize: '12px',
            }}
          />
          <Area
            type="monotone"
            dataKey="grossWpm"
            name={grossLabel}
            stroke="#A8A29E"
            strokeDasharray="4 4"
            fill="transparent"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="netWpm"
            name={netLabel}
            stroke="#FF7A1A"
            fill="url(#typlayOrangeFill)"
            strokeWidth={2.5}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
