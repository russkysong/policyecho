'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ResponsiveContainer, Sankey } from 'recharts';
import { useLocale } from '@/lib/locale-context';
import { enrichedPatterns, type EnrichedPattern } from '@/lib/pattern-enrichment';
import { NETWORK_CATEGORY_MAP } from '@/lib/matrix-korea-proof';
import { originFamily, ministryOf, domainLabel } from '@/lib/provenance-taxonomy';
import type { ConfidenceTier } from '@/lib/confidence-tier';
import { TIER_COLOR } from '@/components/TierBadge';

// ── Column model ────────────────────────────────────────────
const COLS = ['origin', 'mechanism', 'ministry', 'domain'] as const;
const COL_TITLES: Record<string, { en: string; ko: string }> = {
  origin: { en: 'Global origin', ko: '글로벌 기원' },
  mechanism: { en: 'Mechanism', ko: '전달 방식' },
  ministry: { en: 'Korean ministry', ko: '한국 부처' },
  domain: { en: 'Policy area', ko: '정책 분야' },
};

const TIER_LABEL: Record<ConfidenceTier, string> = { A: 'Strong', B: 'Moderate', C: 'Limited', D: 'Weak' };

// Mechanism buckets — collapse ~20 raw values into a legible ~7 (+ Other).
const MECH_GROUPS: { key: string; ko: string; match: string[] }[] = [
  { key: 'Policy learning', ko: '정책 학습', match: ['policy learning'] },
  { key: 'Standard-setting', ko: '표준 설정', match: ['standard-setting', 'international standards'] },
  { key: 'Norm diffusion', ko: '규범 확산', match: ['norm diffusion'] },
  { key: 'Regulatory emulation', ko: '규제 모방', match: ['regulatory emulation', 'emulation', 'institutional emulation', 'regulatory competition'] },
  { key: 'Coercive harmonization', ko: '강압적 조화', match: ['coercion via standards', 'coercive harmonization', 'coercive alignment', 'market pressure'] },
  { key: 'Epistemic community', ko: '인식공동체', match: ['epistemic community', 'transnational networks', 'institutional monitoring'] },
  { key: 'Treaty / legal', ko: '조약·법적', match: ['treaty pressure', 'treaty-driven alignment', 'legal harmonization', 'judicial dialogue'] },
];
function mechBucket(raw: string): { key: string; ko: string } {
  const r = raw.toLowerCase();
  for (const g of MECH_GROUPS) if (g.match.includes(r)) return { key: g.key, ko: g.ko };
  return { key: 'Other', ko: '기타' };
}

// domain → Kelly lane(s) (reverse of NETWORK_CATEGORY_MAP)
const CATEGORY_TO_LANES: Record<string, string[]> = (() => {
  const m: Record<string, string[]> = {};
  for (const [lane, cats] of Object.entries(NETWORK_CATEGORY_MAP)) {
    for (const c of cats) (m[c] ??= []).push(lane);
  }
  return m;
})();

interface PathRow {
  pattern: EnrichedPattern;
  origin: string;
  mechanism: string;
  ministry: string; // short code
  ministryEn: string;
  domain: string; // category key
  tier: ConfidenceTier;
}

interface FlowNode {
  name: string; // unique: `${col}|${bucket}`
  col: string;
  bucket: string;
  labelKo?: string;
  count: number;
  tierCounts: Record<string, number>;
}

function dominantTier(tc: Record<string, number>): ConfidenceTier {
  let best: ConfidenceTier = 'D';
  let n = -1;
  for (const t of ['A', 'B', 'C', 'D'] as ConfidenceTier[]) if ((tc[t] ?? 0) > n) { best = t; n = tc[t] ?? 0; }
  return best;
}

function buildFlow() {
  const rows: PathRow[] = [];
  for (const p of enrichedPatterns) {
    const originRaw = p.echoOrigin[0];
    const agencyRaw = p.koreanAgency[0];
    const mechRaw = p.influenceMechanism[0];
    // Conserved flow: only patterns with all three aggregatable stages.
    if (!originRaw || !agencyRaw || !mechRaw) continue;
    const min = ministryOf(agencyRaw);
    if (!min) continue;
    rows.push({
      pattern: p,
      origin: originFamily(originRaw),
      mechanism: mechBucket(mechRaw).key,
      ministry: min.short,
      ministryEn: min.en,
      domain: p.echoCategory || 'other',
      tier: p.confidenceTier,
    });
  }

  // Cap the ministry column to the top 20 by volume; rest → "Other". The tail
  // is genuinely long (~56 distinct ministries), so some Other is unavoidable;
  // 20 keeps every shown ministry to a clean short code and shrinks Other to ~23%.
  const minTotals = new Map<string, number>();
  for (const r of rows) minTotals.set(r.ministry, (minTotals.get(r.ministry) ?? 0) + 1);
  const topMinistries = new Set([...minTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([k]) => k));
  for (const r of rows) if (!topMinistries.has(r.ministry)) r.ministry = 'Other';

  const nodeMap = new Map<string, FlowNode>();
  const ensure = (col: string, bucket: string, labelKo?: string): FlowNode => {
    const key = `${col}|${bucket}`;
    let n = nodeMap.get(key);
    if (!n) { n = { name: key, col, bucket, labelKo, count: 0, tierCounts: {} }; nodeMap.set(key, n); }
    return n;
  };

  const linkMap = new Map<string, { source: string; target: string; value: number; tierCounts: Record<string, number> }>();
  const bump = (tc: Record<string, number>, t: string) => { tc[t] = (tc[t] ?? 0) + 1; };
  const addLink = (s: string, t: string, tier: string) => {
    const key = `${s}=>${t}`;
    let l = linkMap.get(key);
    if (!l) { l = { source: s, target: t, value: 0, tierCounts: {} }; linkMap.set(key, l); }
    l.value += 1; bump(l.tierCounts, tier);
  };

  for (const r of rows) {
    const mechKo = mechBucket(r.pattern.influenceMechanism[0] ?? '').ko;
    const chain = [
      ensure('origin', r.origin),
      ensure('mechanism', r.mechanism, mechKo),
      ensure('ministry', r.ministry),
      ensure('domain', r.domain, domainLabel(r.domain, false)),
    ];
    for (const n of chain) { n.count += 1; bump(n.tierCounts, r.tier); }
    for (let i = 0; i < chain.length - 1; i++) addLink(chain[i].name, chain[i + 1].name, r.tier);
  }

  // Order nodes by column then descending count for stable indices.
  const order = ['origin', 'mechanism', 'ministry', 'domain'];
  const nodes = [...nodeMap.values()].sort((a, b) => order.indexOf(a.col) - order.indexOf(b.col) || b.count - a.count);
  const idx = new Map(nodes.map((n, i) => [n.name, i]));
  // Draw weak-evidence links first so strong (tier A) flows render on top and
  // stand out of the bulk tier-B flow, per the "where is evidence strong?" intent.
  const drawOrder: Record<string, number> = { D: 0, C: 1, B: 2, A: 3 };
  const links = [...linkMap.values()]
    .map((l) => ({
      source: idx.get(l.source)!,
      target: idx.get(l.target)!,
      value: l.value,
      tier: dominantTier(l.tierCounts),
    }))
    .sort((a, b) => drawOrder[a.tier] - drawOrder[b.tier]);

  return { nodes, links, rows, included: rows.length, total: enrichedPatterns.length };
}

// ── Custom Sankey renderers ─────────────────────────────────
function bucketLabel(node: FlowNode, isEnglish: boolean): string {
  if (node.col === 'domain') return isEnglish ? domainLabel(node.bucket, true) : node.labelKo ?? node.bucket;
  if (node.col === 'mechanism' && !isEnglish && node.labelKo) return node.labelKo;
  return node.bucket;
}

export function ProvenanceFlow() {
  const { isEnglish } = useLocale();
  const { nodes, links, rows, included, total } = useMemo(() => buildFlow(), []);
  const [selected, setSelected] = useState<{ col: string; bucket: string } | null>(null);
  const [selectedPatternId, setSelectedPatternId] = useState<string | null>(null);
  const [hover, setHover] = useState<{ node: FlowNode; x: number; y: number } | null>(null);

  const isSelectedNode = (n: FlowNode) => selected && n.col === selected.col && n.bucket === selected.bucket;

  // recharts routes node events to the Sankey-level handlers (type 'node'),
  // passing the node datum on el.payload — not to inner element handlers.
  const handleSankeyClick = (el: { payload?: FlowNode }, type: string) => {
    if (type !== 'node') return;
    const node = el?.payload;
    if (!node?.col) return;
    setSelected((prev) => (prev && prev.col === node.col && prev.bucket === node.bucket ? null : { col: node.col, bucket: node.bucket }));
    setSelectedPatternId(null);
  };
  const handleSankeyEnter = (el: { payload?: FlowNode }, type: string, e?: { clientX?: number; clientY?: number }) => {
    if (type !== 'node') return;
    const node = el?.payload;
    if (!node?.col) return;
    setHover({ node, x: e?.clientX ?? 0, y: e?.clientY ?? 0 });
  };
  const handleSankeyLeave = () => setHover(null);

  const filtered = useMemo(() => {
    if (!selected) return [] as PathRow[];
    return rows.filter((r) => (r as unknown as Record<string, string>)[selected.col] === selected.bucket);
  }, [rows, selected]);

  const selectedPattern = useMemo(
    () => filtered.find((r) => r.pattern.id === selectedPatternId)?.pattern ?? filtered[0]?.pattern ?? null,
    [filtered, selectedPatternId]
  );

  const data = useMemo(() => ({ nodes, links }), [nodes, links]);

  // recharts calls these with computed geometry + the node/link payload.
  const renderNode = (props: { x: number; y: number; width: number; height: number; payload: FlowNode & { value?: number } }) => {
    const { x, y, width, height, payload } = props;
    const node = nodes.find((n) => n.name === payload.name) ?? payload;
    const tier = dominantTier(node.tierCounts);
    const active = isSelectedNode(node);
    const dim = selected && !active;
    const isRight = node.col === 'domain';
    const label = bucketLabel(node, isEnglish);
    return (
      <g className="cursor-pointer">
        <rect
          x={x}
          y={y}
          width={width}
          height={Math.max(height, 2)}
          fill={TIER_COLOR[tier]}
          fillOpacity={dim ? 0.3 : 0.92}
          stroke={active ? 'var(--text-primary)' : 'transparent'}
          strokeWidth={active ? 1.5 : 0}
        />
        {height >= 11 && (
          <text
            x={isRight ? x - 6 : x + width + 6}
            y={y + height / 2}
            textAnchor={isRight ? 'end' : 'start'}
            dominantBaseline="middle"
            style={{ fontSize: '12px', pointerEvents: 'none', fill: dim ? 'var(--text-muted)' : 'var(--text-primary)' }}
          >
            {label}
            <tspan style={{ fill: 'var(--text-muted)' }}> {node.count}</tspan>
          </text>
        )}
      </g>
    );
  };

  const renderLink = (props: {
    sourceX: number; targetX: number; sourceY: number; targetY: number;
    sourceControlX: number; targetControlX: number; linkWidth: number;
    payload: { tier: ConfidenceTier; source: { name: string }; target: { name: string } };
  }) => {
    const { sourceX, targetX, sourceY, targetY, sourceControlX, targetControlX, linkWidth, payload } = props;
    const touches = selected
      ? [payload.source?.name, payload.target?.name].includes(`${selected.col}|${selected.bucket}`)
      : false;
    // Weight opacity by evidence tier so the dominant tier-B flow recedes and
    // strong (A) / notable (D gap) flows read against it.
    const TIER_OPACITY: Record<ConfidenceTier, number> = { A: 0.5, B: 0.18, C: 0.24, D: 0.2 };
    const opacity = selected ? (touches ? 0.5 : 0.06) : TIER_OPACITY[payload.tier];
    return (
      <path
        d={`M${sourceX},${sourceY} C${sourceControlX},${sourceY} ${targetControlX},${targetY} ${targetX},${targetY}`}
        fill="none"
        stroke={TIER_COLOR[payload.tier]}
        strokeWidth={Math.max(linkWidth, 1)}
        strokeOpacity={opacity}
      />
    );
  };

  const selDomainLanes = selected?.col === 'domain' ? CATEGORY_TO_LANES[selected.bucket] ?? [] : [];

  const trace = selectedPattern && [
    {
      label: isEnglish ? 'Global origin' : '글로벌 기원',
      value: [originFamily(selectedPattern.echoOrigin[0] ?? ''), selectedPattern.echoOrigin[0]].filter((v, i, a) => v && a.indexOf(v) === i).join(', '),
    },
    {
      label: isEnglish ? 'Mechanism' : '전달 방식',
      value: mechBucket(selectedPattern.influenceMechanism[0] ?? '')[isEnglish ? 'key' : 'ko'],
    },
    {
      label: isEnglish ? 'Korean ministry' : '한국 부처',
      value: ministryOf(selectedPattern.koreanAgency[0] ?? '')?.en ?? (isEnglish ? 'Not mapped' : '미매핑'),
    },
    { label: isEnglish ? 'Policy area' : '정책 분야', value: domainLabel(selectedPattern.echoCategory, isEnglish) },
    {
      label: isEnglish ? 'Governance networks' : '거버넌스 네트워크',
      value: (CATEGORY_TO_LANES[selectedPattern.echoCategory] ?? []).join(', ') || (isEnglish ? 'None recorded' : '없음'),
    },
  ];

  return (
    <div className="space-y-10">
      <div>
        <div className="overflow-x-auto">
          <div className="min-w-[46rem]">
            <div className="relative mb-2 h-8 border-b border-ink-700 px-2 text-sm text-ink-500">
              {COLS.map((c, i) => (
                <span key={c} className="absolute" style={i === 3 ? { right: 8 } : { left: `calc(8px + ${i} * (100% - 26px) / 3)` }}>
                  {isEnglish ? COL_TITLES[c].en : COL_TITLES[c].ko}
                </span>
              ))}
            </div>
            <div style={{ width: '100%', height: 800 }}>
              <ResponsiveContainer>
                <Sankey
                  data={data}
                  nodePadding={8}
                  nodeWidth={10}
                  iterations={64}
                  margin={{ top: 8, right: 8, bottom: 8, left: 8 }}
                  node={renderNode as never}
                  link={renderLink as never}
                  onClick={handleSankeyClick as never}
                  onMouseEnter={handleSankeyEnter as never}
                  onMouseLeave={handleSankeyLeave as never}
                />
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Hover tooltip — count + evidence-tier breakdown without clicking */}
        {hover && (
          <div
            className="pointer-events-none fixed z-50 rounded border border-ink-700 bg-ink-950 px-3 py-2 text-sm shadow-md"
            style={{ left: hover.x + 14, top: hover.y + 14 }}
          >
            <div className="font-semibold text-ink-100">{bucketLabel(hover.node, isEnglish)}</div>
            <div className="text-ink-500">{hover.node.count} {isEnglish ? 'patterns' : '패턴'}</div>
            <div className="mt-1 flex items-center gap-3">
              {(['A', 'B', 'C', 'D'] as ConfidenceTier[]).map((t) => (
                <span key={t} className="text-ink-400" title={TIER_LABEL[t]}>
                  <span className="font-semibold" style={{ color: TIER_COLOR[t] }}>{t}</span> {hover.node.tierCounts[t] ?? 0}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-500">
          <span>{isEnglish ? 'Most common evidence tier:' : '가장 많은 증거 등급:'}</span>
          {(['A', 'B', 'C', 'D'] as ConfidenceTier[]).map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5" style={{ background: TIER_COLOR[t] }} />
              {t}
            </span>
          ))}
          <span>{isEnglish ? 'Band width is the number of patterns.' : '띠의 두께는 패턴 수입니다.'}</span>
          <span className="sm:ml-auto">
            {isEnglish ? `${included} of ${total} patterns record all four steps` : `${total}건 중 ${included}건에 네 단계가 모두 기록됨`}
          </span>
        </div>
      </div>

      <section className="doc-section">
        <h3 className="section-title">
          {selected
            ? selected.col === 'domain' ? domainLabel(selected.bucket, isEnglish) : selected.bucket
            : isEnglish ? 'No bar selected' : '선택된 막대 없음'}
        </h3>
        {selected && (
          <p className="text-sm text-ink-500">
            {isEnglish
              ? `${COL_TITLES[selected.col].en}, ${filtered.length} ${filtered.length === 1 ? 'pattern' : 'patterns'}`
              : `${COL_TITLES[selected.col].ko}, 패턴 ${filtered.length}개`}
            {selDomainLanes.length > 0 && (isEnglish ? `. Governance networks: ${selDomainLanes.join(', ')}` : `. 거버넌스 네트워크: ${selDomainLanes.join(', ')}`)}
          </p>
        )}

        {selected && (
          <div className="mt-5 grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <ul className="ruled max-h-[32rem] overflow-y-auto">
              {filtered.map((r) => {
                const current = selectedPattern?.id === r.pattern.id;
                return (
                  <li key={r.pattern.id}>
                    <button
                      type="button"
                      aria-pressed={current}
                      onClick={() => setSelectedPatternId(r.pattern.id)}
                      className={`block w-full px-2 py-3 text-left text-sm ${current ? 'bg-vault-highlight' : 'hover:bg-vault-surface'}`}
                    >
                      <span className="block font-medium leading-snug text-ink-100">{r.pattern.echoTitle || r.pattern.topic}</span>
                      <span className="mt-0.5 text-ink-500 line-clamp-2">
                        {isEnglish ? r.pattern.globalText : r.pattern.koreanText}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {selectedPattern && trace && (
              <div className="order-first lg:order-none">
                <Link href={`/pattern/${selectedPattern.id}`} className="font-medium text-link">
                  {selectedPattern.echoTitle || selectedPattern.topic}
                </Link>
                <dl className="ruled mt-3 text-sm">
                  {trace.map((row) => (
                    <div key={row.label} className="py-2">
                      <dt className="text-ink-500">{row.label}</dt>
                      <dd className="text-ink-200">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
