/** Ruled label / bar / value rows. Widths are relative to the largest value. */
export default function BarRows({ rows }: { rows: Array<{ label: string; value: number }> }) {
  const max = Math.max(1, ...rows.map(r => r.value));
  return (
    <dl className="ruled text-sm">
      {rows.map(r => (
        <div key={r.label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.5rem] items-center gap-4 py-2">
          <dt className="min-w-0 text-ink-300">{r.label}</dt>
          <dd className="h-1.5 bg-ink-900" aria-hidden>
            <div className="h-full bg-ink-400" style={{ width: `${(r.value / max) * 100}%` }} />
          </dd>
          <dd className="text-right text-ink-100 font-mono-num">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
