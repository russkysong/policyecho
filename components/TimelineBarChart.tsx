'use client';

// Recharts is heavy (~250 kB). Isolated here so it can be lazy-loaded via
// next/dynamic — keeps it out of the /ledger first-load bundle.
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function TimelineBarChart({
  data,
  height = 220,
}: {
  data: Array<{ year: number; count: number }>;
  height?: number;
}) {
  if (data.length === 0) return null;
  const tick = { fill: 'var(--text-muted)' };
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data}>
        <XAxis dataKey="year" stroke="var(--border-hover)" fontSize={12} tick={tick} />
        <YAxis allowDecimals={false} stroke="var(--border-hover)" fontSize={12} tick={tick} width={36} />
        <Tooltip
          cursor={{ fill: 'var(--vault-highlight)' }}
          contentStyle={{ background: 'var(--ink-950)', border: '1px solid var(--border-hover)', borderRadius: 'var(--radius-md)', fontSize: '13px' }}
          labelStyle={{ color: 'var(--text-primary)' }}
          itemStyle={{ color: 'var(--text-secondary)' }}
        />
        <Bar dataKey="count" fill="var(--text-secondary)" />
      </BarChart>
    </ResponsiveContainer>
  );
}
