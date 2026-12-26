export const POSTHOG_HOST = 'https://us.i.posthog.com';

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim() ?? '';

/** Without a key nothing is counted, sent or mentioned in the footer. */
export const COUNTS_ON = KEY !== '';

/** The complete list of what can leave the browser. */
type UsageEvents = {
  search_used: Record<string, never>;
  source_opened: { site: string };
  file_saved: { kind: 'csv' | 'md' };
  citation_copied: Record<string, never>;
};

/** `/pattern/cbdc-1?q=x` becomes `/pattern`: no search text and no record of which entry was read. */
export function sectionOf(pathname: string): string {
  return `/${pathname.split(/[/?#]/)[1] ?? ''}`;
}

function optedOut(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.globalPrivacyControl === true || nav.doNotTrack === '1';
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

// Lives in memory only, so it is gone when the page is reloaded or closed.
let visit = '';

export function countUse<E extends keyof UsageEvents>(event: E, props: UsageEvents[E]): void {
  if (!COUNTS_ON || typeof window === 'undefined') return;
  if (optedOut() || LOCAL_HOSTS.has(window.location.hostname)) return;
  try {
    visit ||= crypto.randomUUID();
    void fetch(`${POSTHOG_HOST}/i/v0/e/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
      body: JSON.stringify({
        api_key: KEY,
        event,
        distinct_id: visit,
        properties: {
          ...props,
          section: sectionOf(window.location.pathname),
          $process_person_profile: false,
          $geoip_disable: true,
        },
      }),
    }).catch(() => {});
  } catch {
    // Counting must never break the page.
  }
}
