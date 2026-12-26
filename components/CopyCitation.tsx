'use client';

import { useEffect, useState } from 'react';
import { patternCitation, siteCitation, type Citation } from '@/lib/citation';
import { countUse } from '@/lib/usage-counts';

function CopyBlock({ label, text }: { label: string; text: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="mt-3">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-sm text-ink-500">{label}</h3>
        <button
          type="button"
          className="text-sm text-link"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setDone(true);
              countUse('citation_copied', {});
              window.setTimeout(() => setDone(false), 1600);
            } catch {
              setDone(false);
            }
          }}
        >
          {done ? 'Copied' : label === 'Text' ? 'Copy text' : `Copy ${label}`}
        </button>
      </div>
      <pre className="mt-1 overflow-x-auto whitespace-pre-wrap border-l border-ink-700 pl-3 font-mono text-xs leading-relaxed text-ink-300">{text}</pre>
    </div>
  );
}

/** The accessed date is the reader's, so it is set in the browser, not at build time. */
export default function CopyCitation(props: { pattern?: { id: string; title: string; dateText?: string }; open?: boolean }) {
  const [cite, setCite] = useState<Citation | null>(null);
  const { id, title, dateText } = props.pattern ?? {};
  useEffect(() => {
    const now = new Date();
    setCite(id && title ? patternCitation({ id, title, dateText }, now) : siteCitation(now));
  }, [id, title, dateText]);
  const blocks = cite && (
    <>
      <CopyBlock label="Text" text={cite.prose} />
      <CopyBlock label="BibTeX" text={cite.bibtex} />
    </>
  );
  if (props.open) return <div className="max-w-[40rem]">{blocks}</div>;
  return (
    <details className="group max-w-[40rem]">
      <summary className="cursor-pointer list-none text-link marker:hidden [&::-webkit-details-marker]:hidden">
        Copy a citation
      </summary>
      {blocks}
    </details>
  );
}
