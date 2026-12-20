# Security Policy

## Supported versions

Security fixes are applied to the `main` branch of PolicyEcho (static Cloudflare Pages deploy).

## Reporting a vulnerability

Please report security issues privately:

- **Email:** [admin@russkysong.com](mailto:admin@russkysong.com)
- **Canonical contact file:** <https://policyecho.russkysong.com/.well-known/security.txt>

Do not open a public issue for vulnerabilities that could be exploited before a fix is available.

We aim to acknowledge reports within a few days and to ship fixes on `main` as soon as practical.

## Dependency monitoring

This repository includes:

- `renovate.json` — intended for a self-hosted [Renovate](https://docs.renovatebot.com/) bot (Codeberg has no hosted Renovate app; you must run Renovate yourself against the Forgejo/Gitea API).
- `.github/dependabot.yml` — GitHub Dependabot config (ignored on Codeberg unless the repo is mirrored to GitHub).

`npm audit` / `npm run security` should stay at **0 high / 0 critical**. Residual moderate findings under `@huggingface/transformers` → `onnxruntime-node` → `adm-zip` (symlink zip-slip, GHSA-vwc7-r8mq-g2x9) have **no upstream patched release** as of this writing; `adm-zip` is pinned via npm `overrides` to `0.6.0` to clear the fixed high-severity advisory (GHSA-xcpc-8h2w-3j85). Transformers remains on the 4.x line used by in-browser semantic search — do not force-downgrade to 3.8.1.
