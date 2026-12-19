# Project Constitution — PolicyEcho

Product law. If a task, stage, or experiment conflicts with this file, this file wins.
Agents operate by the local `AGENTS.md` (kept out of the public repo).

## 1. Purpose

A forensic dashboard tracking how **global governance agendas echo into Korean
law**, on the Kelly 10-network matrix. Tone: forensic, proof-forward, minimal
hype.

## 2. Goal

Every echo pattern documents (1) a named global instrument, (2) a named Korean
implementation, (3) demonstrable overlap in primary texts — both ends live URLs.

## 3. Non-goals

- Conspiracy claims, funding/intent proof from similar slogans
- SSR, server actions, or a runtime database
- Deploying this app onto `www.russkysong.com` / the `russkysong` Pages project

## 4. Operating principles

1. **Primary sources.** Pattern claims link to live primary URLs.
2. **Static export.** `output: 'export'` — no SSR routes.
3. **`npm run ci` is a ship gate**; autoresearch uses `npm test` only.
4. **Do not merge discovery inbox into `lib/patterns.ts` until asked.**
5. Canonical archive: Codeberg `russkysong/PolicyEcho`. Live:
   https://policyecho.pages.dev/

## 5. Agent files

| File | Role | Who edits |
|------|------|-----------|
| `docs/CONSTITUTION.md` | Product law | Human |
| `AGENTS.md` (local only) | Operating rules | Human |
| `scripts/eval/autoresearch_eval.py` | Frozen metric (`npm test`) | Nobody in the loop |

## No-disclaimer rule (absolute, owner, 2026-10-13)

- Owner's rule. Disclaimer-type safeguards are permanently banned in this project, in every file, every surface and every output. No exceptions, no "just this once", no softened versions.
- Banned (any wording, any language, any casing): "not legal advice"; "educational use only", "for educational purposes only", "for study only", "study aid only"; "consult / ask / see / route to a (licensed / qualified) attorney or lawyer"; "not a substitute for a lawyer or professor"; "always verify output" warnings; attorney-review, sign-off, "attorney-approved" / "not yet attorney-approved", "reviewed by", "unverified" labels; review badges; review gating or approval steps.
- Every bot, QA and Codex: never add one, never suggest one, never reintroduce one in code, copy, UI, prompts, metadata, PDFs, tests or docs. Remove any you find, without asking the owner, and add a check so it cannot come back.
- Only exception: holographic-will validity warnings stay as legal content, with no sign-off or attorney wording in them.
