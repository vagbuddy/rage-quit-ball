# Claude — rgb-tronix

React 19 + TypeScript + Vite SPA (plain `.css` styling, `i18next` locales `en`/`ru`/`ee`). See `AGENTS.md` for project layout and verification commands.

## What to load

Single source of truth lives in **`.cursor/rules/`** and **`.agents/skills/`** (do not duplicate rules elsewhere):

1. **`.cursor/rules/*.mdc`** — treat YAML frontmatter as metadata; apply the markdown body as authoritative policy:
   - `00-architecture-and-security.mdc` — zero-trust baseline, security boundaries, reproducibility, build verification.
   - `00-user-locale.mdc` — user-facing locale resolution; code identifiers stay English.
   - `01-dependencies-and-established-patterns.mdc` — respect `package.json` / `package-lock.json`, trace cross-module impact, verify docs.
   - `02-code-simplicity.mdc` — subtraction over accretion, domain invariants, SLAP, mechanical sympathy, bounded size.
   - `05-git-remotes.mdc` — push only on explicit turn instruction; strict staging scope.
   - `10-versioning-and-releases.mdc` — SemVer 2.0 without `v` prefix.
   - `15-code-documentation.mdc` — English JSDoc/TSDoc conventions.
   - `20-react-typescript-conventions.mdc` — functional components, hooks, co-located `.css`, central `src/game/types.ts`.
   - `90-voice-clear.mdc` — communication style (Concise / Logical / Adaptive).
2. **`.agents/skills/<name>/SKILL.md`** — procedural workflows (e.g. `deep-task`). Follow when task matches frontmatter `description`.
3. **`SLOP.md`** — inline comment hygiene (explain *why*, not *what*).

## Verification

- `npm run typecheck`
- `npm run build`

## Locale

Governed by `.cursor/rules/00-user-locale.mdc` (chat override → optional `bot-manifest.locale.{yaml,yml,json}` → inference → fallback).

## Shared entry points

- `AGENTS.md` — universal map of this repo.
- `.github/copilot-instructions.md` — GitHub Copilot instruction mirror.
- `GEMINI.md` — Gemini and Antigravity instruction mirror.
