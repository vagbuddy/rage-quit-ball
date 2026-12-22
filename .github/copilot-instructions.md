# GitHub Copilot — rgb-tronix

React 19 + TypeScript + Vite SPA (co-located plain `.css`, `i18next` locales `en`/`ru`/`ee`). Treat the files below as authoritative.

## Rules (`.cursor/rules/*.mdc`)

Apply the **markdown body** of every `.mdc` file under `.cursor/rules/` (YAML frontmatter is metadata; prioritize rules whose `globs` match the active file and keep `alwaysApply: true` rules active throughout the session):

- `00-architecture-and-security.mdc` — zero-trust baseline, security boundaries, reproducibility, verification.
- `00-user-locale.mdc` — locale resolution (chat override → optional `bot-manifest.locale.*` → inference → fallback to `en`); identifiers stay English.
- `01-dependencies-and-established-patterns.mdc` — respect `package.json` / `package-lock.json`, trace cross-module impact, verify docs.
- `02-code-simplicity.mdc` — subtraction over accretion, domain invariants, SLAP, mechanical sympathy, cognitive load limits.
- `05-git-remotes.mdc` — push only on explicit turn request; stage only relevant files.
- `10-versioning-and-releases.mdc` — SemVer 2.0 without `v` prefix.
- `15-code-documentation.mdc` — English JSDoc/TSDoc conventions.
- `20-react-typescript-conventions.mdc` — functional components, hooks, co-located `.css`, central `src/game/types.ts`.
- `90-voice-clear.mdc` — communication style (Concise / Logical / Adaptive).

## Skills & comment hygiene

- **`.agents/skills/<name>/SKILL.md`** — procedural workflows (`deep-task`); read when the request matches frontmatter `description`.
- **`SLOP.md`** — inline comment rules (explain *why*, not *what*).

## Verification

- `npm run typecheck`
- `npm run build`

## Other agents

- See `AGENTS.md` (universal map), `CLAUDE.md`, and `GEMINI.md`.
