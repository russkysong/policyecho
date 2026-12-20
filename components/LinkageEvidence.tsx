'use client';

import { useLocale } from '@/lib/locale-context';
import type { EnrichedPattern } from '@/lib/pattern-enrichment';
import type { ReactNode } from 'react';

export function hasLinkage(pattern: EnrichedPattern): boolean {
  const mech = pattern.mechanisticEvidence;
  return [mech?.citations, mech?.committeeOverlap, mech?.publicComments, mech?.intermediaries].some((l) => (l?.length ?? 0) > 0);
}

export default function LinkageEvidence({ pattern }: { pattern: EnrichedPattern }) {
  const { isEnglish } = useLocale();
  const mech = pattern.mechanisticEvidence;
  if (!mech || !hasLinkage(pattern)) return null;

  const title = isEnglish ? 'Linkage evidence' : '연결고리 증거';
  const subtitle = isEnglish
    ? 'Documented actors, citations and consultations that connect the global origin to the Korean text.'
    : '글로벌 기원과 한국 패턴을 연결하는 구체적인 행위자·인용·협의 내역입니다.';

  return (
    <section className="doc-section">
      <h2 className="section-title">{title}</h2>
      <p className="mt-1 text-sm text-ink-500 max-w-[42rem]">{subtitle}</p>

      {mech.citations && mech.citations.length > 0 && (
        <Group title={isEnglish ? 'Citations' : '인용'}>
          {mech.citations.map((c, i) => (
            <Row key={i} name={c.source} url={c.url}>
              <p className="font-display leading-relaxed text-ink-300">
                {isEnglish ? c.quote : (c.quoteKo || c.quote)}
              </p>
            </Row>
          ))}
        </Group>
      )}

      {mech.committeeOverlap && mech.committeeOverlap.length > 0 && (
        <Group title={isEnglish ? 'Committee and expert overlap' : '위원회·전문가 중복'}>
          {mech.committeeOverlap.map((c, i) => (
            <Row key={i} name={c.body}>
              <p className="text-ink-400">{c.member}, {c.role}</p>
            </Row>
          ))}
        </Group>
      )}

      {mech.publicComments && mech.publicComments.length > 0 && (
        <Group title={isEnglish ? 'Public comments' : '공청회·의견수렴'}>
          {mech.publicComments.map((c, i) => (
            <Row key={i} name={c.body} url={c.url}>
              {c.summary && <p className="text-ink-400">{c.summary}</p>}
              <p className="text-sm text-ink-500">
                {c.citesGlobal
                  ? (isEnglish ? 'Explicitly references the global framework' : '글로벌 프레임워크를 명시적으로 인용')
                  : (isEnglish ? 'Does not cite the global framework directly' : '글로벌 프레임워크를 직접 인용하지 않음')}
              </p>
            </Row>
          ))}
        </Group>
      )}

      {mech.intermediaries && mech.intermediaries.length > 0 && (
        <Group title={isEnglish ? 'Intermediary actors' : '중간 행위자'}>
          {mech.intermediaries.map((a, i) => (
            <Row key={i} name={a.name} url={a.url}>
              <p className="text-sm text-ink-500">
                {[a.type, ...(a.references ?? [])].filter(Boolean).join(', ')}
              </p>
            </Row>
          ))}
        </Group>
      )}
    </section>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-6">
      <h3 className="font-semibold text-ink-100">{title}</h3>
      <ul className="ruled mt-2">{children}</ul>
    </div>
  );
}

function Row({ name, url, children }: { name: string; url?: string; children?: ReactNode }) {
  return (
    <li className="py-3 space-y-1 break-words">
      {url
        ? <a href={url} target="_blank" rel="noopener noreferrer" className="text-link">{name}</a>
        : <p className="text-ink-100">{name}</p>}
      {children}
    </li>
  );
}
