# Deployment Notes

PolicyEcho is a **static site** built with Next.js 15 static export.

## Live Site

- **Primary:** `https://policyecho.russkysong.com/` (Cloudflare Pages)
- **Do not use:** the `russkysong` Pages project or `https://www.russkysong.com/`

## How to Build

```bash
npm install
npm run build    # output in out/
```

## How to Deploy

Upload the contents of `out/` to any static host:

```bash
# Full rebuild + Cloudflare Pages (use after pattern/data changes)
npm run deploy:full

# Faster: re-export list + next build only (UI/code-only changes)
npm run deploy:static

# Alias of deploy:full
npm run deploy

# Or any static host: rsync, FTP, drag-and-drop, etc.
rsync -avz --delete out/ user@host:/var/www/html/
```

Before deploy, `check-data` enforces pattern count sync and no ministry-homepage Korean sources.

## Codeberg Archive

This repository is a **source-only archive**. Codeberg Pages is disabled.

Do not enable Codeberg Pages for this repo — the live site is hosted elsewhere.
