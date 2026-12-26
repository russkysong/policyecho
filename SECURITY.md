# Security Policy

## Supported versions

Security fixes are applied to the `main` branch of PolicyEcho.

## Reporting a vulnerability

Please report security issues privately:

- **Email:** [admin@russkysong.com](mailto:admin@russkysong.com)
- **Canonical contact file:** <https://policyecho.russkysong.com/.well-known/security.txt>

Do not open a public issue for vulnerabilities that could be exploited before a fix is available.

We aim to acknowledge reports within a few days and to ship fixes on `main` as soon as practical.

## Dependency monitoring

`npm run security` runs `npm audit` and should report no high or critical vulnerabilities. Fixed versions of indirect packages are pinned under `overrides` in `package.json`.
