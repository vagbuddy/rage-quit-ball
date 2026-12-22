# Gemini & Antigravity — rgb-tronix

React 19 + TypeScript + Vite SPA (co-located plain `.css`, `i18next` locales `en`/`ru`/`ee`). See `AGENTS.md` for project layout.

## 1. Authoritative guidance (single source of truth)

Do not duplicate rules; load them directly from:

- **`.cursor/rules/*.mdc`** — YAML frontmatter is metadata; markdown body is policy:
  - `00-architecture-and-security.mdc` — zero-trust baseline, security boundaries, reproducibility, verification.
  - `00-user-locale.mdc` — user-facing locale resolution; code identifiers stay English.
  - `01-dependencies-and-established-patterns.mdc` — respect `package.json` / `package-lock.json`, trace cross-module impact, verify docs.
  - `02-code-simplicity.mdc` — subtraction over accretion, domain invariants, SLAP, mechanical sympathy, bounded size.
  - `05-git-remotes.mdc` — push only on explicit turn instruction; strict staging scope.
  - `10-versioning-and-releases.mdc` — SemVer 2.0 without `v` prefix.
  - `15-code-documentation.mdc` — English JSDoc/TSDoc conventions.
  - `20-react-typescript-conventions.mdc` — functional components, hooks, co-located `.css`, central `src/game/types.ts`.
  - `90-voice-clear.mdc` — communication style (Concise / Logical / Adaptive).
- **`.agents/skills/<name>/SKILL.md`** — procedural workflows (`deep-task`).
- **`SLOP.md`** — inline comment hygiene (explain *why*, not *what*).

## 2. Verification commands

- `npm run typecheck`
- `npm run build`

## 3. Precedence & cross-tool siblings

- Precedence: active chat prompt → workspace rules (`GEMINI.md`, `.cursor/rules/`) → global user rules (`~/.gemini/config/rules/`) → defaults.
- Sibling entry points: `AGENTS.md`, `CLAUDE.md`, `.github/copilot-instructions.md`.

## 4. Execution & network boundaries

- **No unauthorized network/port probing:** Never perform network scanning, port probing (`Test-NetConnection`, `nc`, `nmap`, ping sweeps), DNS probing, or arbitrary remote host / SSH exploration unless explicitly requested by the user in this specific turn.
- **Local workspace scope only:** Shell commands are restricted to local repository inspection, development, and building (`npm run typecheck`, `npm run build`, `git status`/`diff`).
- **Immediate stop on missing service:** If a command fails because an external/remote/containerized service is unreachable locally, stop immediately and ask how to proceed.
- **Pre-exposure security & protocol boundaries (Предупреждение ДО экспозиции):** Never expose or guide the operator to expose a service to the public internet (Cloudflare Tunnels, reverse proxy rules, firewall, port forwarding, public DNS) without explicitly stating the security posture and exposure scope **BEFORE** the exposure step:
  1. *Unauthenticated setup wizards:* If a service initializes with an unauthenticated setup wizard, default credentials, or initial admin creation form (e.g. `/setup`), warn and require completing initial setup locally before routing public traffic.
  2. *Protocol and perimeter transparency:* Explicitly state in advance what will and will not be accessible from the internet.
