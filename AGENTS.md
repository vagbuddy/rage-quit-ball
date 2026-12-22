# rgb-tronix

Client-side React 19 + TypeScript + Vite color-mixing puzzle game (`i18next` locales: `en`, `ru`, `ee`).

## Project layout

- `src/game/` — pure game logic, difficulty/scoring/achievements, shared types (`src/game/types.ts`).
- `src/components/` — functional React components with co-located plain `.css` files.
- `src/locales/` — `en.json`, `ru.json`, `ee.json` (`src/i18n.ts`).

## Verification

- `npm run typecheck` — `tsc --noEmit` (strict, `noUnusedLocals`, `noUnusedParameters`).
- `npm run build` — Vite production bundle in `dist/`.
- Note: no automated test script is currently configured in `package.json`.

## Agent guidance (single source of truth)

1. **`.cursor/rules/*.mdc`** — authoritative rules and communication persona. Treat YAML frontmatter as metadata; follow the markdown body as policy.
2. **`.agents/skills/<name>/SKILL.md`** — procedural workflows (`deep-task`). Load when relevant to the task.
3. **`SLOP.md`** — anti-AI-slop rules for inline code comments (explain *why*, not *what*).

## Optional locale override

To pin the chat explanation language for this repo, add `bot-manifest.locale.{yaml,yml,json}` at the repo root with `userFacingLocale: <bcp47>`. Without it, follow `.cursor/rules/00-user-locale.mdc`.

## Tooling

| Tool | Entry point |
|------|-------------|
| **Cursor** | `.cursor/rules/*.mdc` (auto-loaded) |
| **Gemini / Antigravity** | `GEMINI.md` and `.agents/skills/` |
| **GitHub Copilot** | `.github/copilot-instructions.md` |
| **Claude (Code / CLI)** | `CLAUDE.md` |
