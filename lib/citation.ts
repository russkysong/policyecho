export const SITE_URL = 'https://policyecho.russkysong.com';

/** The reader's own date, in both forms. */
const dateEn = (d: Date) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dateIso = (d: Date) => d.toLocaleDateString('en-CA');

export type Citation = { prose: string; bibtex: string };

export function siteCitation(accessed: Date): Citation {
  return {
    prose: `PolicyEcho. Global policy language in Korean law. ${SITE_URL}/ (accessed ${dateEn(accessed)}).`,
    bibtex: `@misc{policyecho,
  title        = {PolicyEcho: How global policy language enters Korean law},
  author       = {{russkysong}},
  howpublished = {\\url{${SITE_URL}/}},
  year         = {${accessed.getFullYear()}},
  note         = {Recorded patterns with primary sources; accessed ${dateIso(accessed)}}
}`,
  };
}

export function patternCitation(p: { id: string; title: string; dateText?: string }, accessed: Date): Citation {
  const year = p.dateText?.match(/\d{4}/)?.[0] ?? String(accessed.getFullYear());
  const key = `policyecho-${p.id}`.replace(/[^a-zA-Z0-9-]/g, '');
  const title = p.title.replace(/[{}]/g, '');
  return {
    prose: `PolicyEcho. “${title}”. Pattern ${p.id}. ${SITE_URL}/pattern/${p.id} (accessed ${dateEn(accessed)}).`,
    bibtex: `@misc{${key},
  title        = {${title}},
  author       = {{PolicyEcho}},
  howpublished = {\\url{${SITE_URL}/pattern/${p.id}}},
  year         = {${year}},
  note         = {Pattern ${p.id}; accessed ${dateIso(accessed)}. Check the primary sources before reuse}
}`,
  };
}
