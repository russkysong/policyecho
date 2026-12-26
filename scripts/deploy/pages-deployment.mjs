#!/usr/bin/env node
/**
 * Read or restore the live Cloudflare Pages deployment.
 *   node scripts/deploy/pages-deployment.mjs current         print the live deployment id
 *   node scripts/deploy/pages-deployment.mjs rollback <id>   put that deployment back
 * Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.
 */
const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account } = process.env;
const [command, id] = process.argv.slice(2);

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
if (!token || !account) fail('CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are required.');

async function api(path, method = 'GET') {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/pages/projects/policyecho${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(30_000),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) fail(`Cloudflare answered ${res.status}: ${body?.errors?.map((e) => e.message).join('; ') || 'no details'}`);
  return body.result;
}

const live = async () => (await api('')).canonical_deployment?.id ?? fail('Cloudflare lists no live deployment.');

if (command === 'current') {
  console.log(await live());
} else if (command === 'rollback' && id) {
  if ((await live()) === id) {
    console.log('The previous deployment is still live. Nothing to restore.');
  } else {
    await api(`/deployments/${id}/rollback`, 'POST');
    for (let i = 0; i < 6 && (await live()) !== id; i++) await new Promise((r) => setTimeout(r, 5_000));
    if ((await live()) !== id) fail(`Rollback was sent, but ${id} is not live yet. Check Cloudflare Pages.`);
    console.log(`Restored deployment ${id}.`);
  }
} else {
  fail('Usage: pages-deployment.mjs current | rollback <id>');
}
