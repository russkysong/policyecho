import { readFileSync } from 'node:fs';
import { fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const send = vi.fn(() => Promise.resolve(new Response()));

async function mount(key: string, url = 'https://policyecho.russkysong.com/pattern/cbdc-1?q=secret') {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', key);
  vi.stubGlobal('location', new URL(url));
  const { UsageCounts } = await import('@/components/UsageCounts');
  return render(
    <>
      <UsageCounts />
      <input type="search" aria-label="search" />
      <main>
        <a href="https://www.law.go.kr/lsInfoP.do?lsiSeq=1" onClick={(e) => e.preventDefault()}>source</a>
        <a href="https://policyecho.russkysong.com/laws" onClick={(e) => e.preventDefault()}>own page</a>
      </main>
      <footer><a href="https://github.com/x" onClick={(e) => e.preventDefault()}>footer</a></footer>
    </>,
  );
}

const bodies = () => send.mock.calls.map((c) => JSON.parse((c as unknown as [string, RequestInit])[1].body as string));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', send);
});
afterEach(() => {
  document.body.innerHTML = '';
  send.mockClear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('usage counts', () => {
  it('sends nothing without a key', async () => {
    const page = await mount('');
    fireEvent.click(page.getByText('source'));
    fireEvent.input(page.getByLabelText('search'), { target: { value: 'digital id' } });
    vi.runAllTimers();
    expect(send).not.toHaveBeenCalled();
  });

  it('counts a search once per section and never sends the words', async () => {
    const page = await mount('phc_test');
    for (const value of ['digital id', 'digital identity']) {
      fireEvent.input(page.getByLabelText('search'), { target: { value } });
      vi.runAllTimers();
    }
    expect(bodies()).toHaveLength(1);
    expect(bodies()[0].event).toBe('search_used');
    expect(JSON.stringify(send.mock.calls)).not.toMatch(/digital|secret|cbdc-1/);
  });

  it('counts an opened source by site name only, and skips own and footer links', async () => {
    const page = await mount('phc_test');
    for (const name of ['own page', 'footer', 'source']) fireEvent.click(page.getByText(name));
    expect(bodies()).toHaveLength(1);
    expect(bodies()[0]).toEqual({
      api_key: 'phc_test',
      event: 'source_opened',
      distinct_id: expect.any(String),
      properties: { site: 'www.law.go.kr', section: '/pattern', $process_person_profile: false, $geoip_disable: true },
    });
  });

  it('stores nothing in the browser', async () => {
    const page = await mount('phc_test');
    fireEvent.click(page.getByText('source'));
    expect(send).toHaveBeenCalledTimes(1);
    expect([document.cookie, localStorage.length, sessionStorage.length]).toEqual(['', 0, 0]);
  });

  it('respects Global Privacy Control and skips local previews', async () => {
    vi.stubGlobal('navigator', { globalPrivacyControl: true });
    fireEvent.click((await mount('phc_test')).getByText('source'));
    vi.stubGlobal('navigator', {});
    document.body.innerHTML = '';
    fireEvent.click((await mount('phc_test', 'http://localhost:3010/laws')).getByText('source'));
    expect(send).not.toHaveBeenCalled();
  });

  it('may reach the host it sends to, and no PostHog script may load', async () => {
    const { POSTHOG_HOST } = await import('@/lib/usage-counts');
    const csp = readFileSync('public/_headers', 'utf8').match(/Content-Security-Policy: (.*)/)![1].split('; ');
    expect(csp.find((d) => d.startsWith('connect-src'))!.split(' ')).toContain(POSTHOG_HOST);
    expect(csp.find((d) => d.startsWith('script-src'))).not.toContain('posthog');
  });

  it('names PostHog in the footer only when counting is on', async () => {
    for (const [key, shown] of [['', false], ['phc_test', true]] as const) {
      vi.resetModules();
      vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', key);
      const { SiteFooter } = await import('@/components/SiteFooter');
      const { container, unmount } = render(<SiteFooter />);
      expect(container.textContent!.includes('PostHog')).toBe(shown);
      expect(container.textContent).toContain('No cookies.');
      unmount();
    }
  });
});
