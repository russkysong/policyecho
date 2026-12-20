/** Pulsing placeholder rows for the tracker and gallery lists. */

function Rows({ count, animateCount }: { count: number; animateCount: number }) {
  return (
    <div className="ruled" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`space-y-3 py-6 ${i < animateCount ? 'skel--pulse' : ''}`}>
          <div className="skel skel-w60 h-5" />
          <div className="skel skel-w40 h-3" />
          <div className="skel h-12" />
        </div>
      ))}
    </div>
  );
}

export function ListSkeleton({
  count = 6,
  animateCount = 6,
  label = 'Loading',
  className,
}: {
  count?: number;
  /** Rows past this index stay static, to keep the number of animations small. */
  animateCount?: number;
  label?: string;
  className?: string;
}) {
  return (
    <div className={className} aria-busy="true" aria-label={label} role="status">
      <Rows count={count} animateCount={animateCount} />
      <span className="sr-only">{label}</span>
    </div>
  );
}
