# AGENTS.md

## Overview

SillyTavern is a local-first AI chat and roleplay front-end powered by a Node.js + Express backend (`server.js`, `src/`) and two coexisting browser interfaces:

1. **Classic UI (`/`)**: Legacy jQuery + static HTML/CSS frontend in `public/` (`index.html`, `script.js`, `style.css`). Preserved untouched for full backwards compatibility with third-party extensions and legacy themes.
2. **Next-Gen v2 UI (`/v2`)**: Spec-Driven Development (SDD) React 19 + TypeScript + Tailwind CSS v4 frontend authored in `ui-v2/` and emitted to `public/v2/`, reusing the Express session, CSRF, `/thumbnail`, and `/api/*` endpoints.

## Setup

- **Runtime**: Node.js `>= 20`
- **Backend / Classic UI**: `npm install` (run at repo root)
- **v2 UI Workspace**: `npm --prefix ui-v2 install`

## Commands

> **Execution Guardrail**: Never run heavy full-repo lint scans (`npm run lint`), full backend/Playwright E2E suites, or unthrottled scans without explicit user permission. Always prefer targeted single-file or subproject checks.

- **Targeted Root ESLint**: `./node_modules/.bin/eslint src/server-main.js`
- **v2 UI Typecheck**: `npm run ui:typecheck` (or `npm --prefix ui-v2 run typecheck`)
- **v2 UI Unit/Component Tests**: `npm run ui:test` (or `npm --prefix ui-v2 run test -- --run`)
- **v2 UI Dev Server (HMR + proxy to `:8000`)**: `npm run ui:dev`
- **v2 UI Production Build (to `public/v2/`)**: `npm run ui:build`
- **Start Express Server**: `npm start`

## Structure

```text
.
├── AGENTS.md                  # Project-level agent & SDD spec
├── PRD.md                     # Product Requirements Document (v2 UI)
├── ARCH.md                    # Authoritative v2 UI technical & API contract
├── ARCHITECTURE.md            # Repository-wide architecture overview
├── TASK.md                    # SDD dependency-ordered task tracker
├── CHANGELOG.md               # Project changelog
├── server.js                  # CLI bootstrap & server entrypoint
├── src/
│   ├── server-main.js         # Express app, session/CSRF, '/', '/v2' SPA & static mount
│   └── endpoints/             # REST & SSE API routes (/api/*)
├── public/                    # Classic UI static files (DO NOT MODIFY for v2)
│   └── v2/                    # Built v2 UI output (gitignored artifact)
└── ui-v2/                     # Next-Gen SDD frontend source
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    ├── vitest.config.ts
    └── src/
        ├── api/               # Typed CSRF fetch wrapper, REST endpoints & SSE streaming
        ├── components/        # chat/, command/, layout/, primitives/
        ├── lib/               # themeAdapter, formatters, settingsRegistry
        ├── stores/            # Zustand stores (ui, settings, chat, toast)
        ├── styles/            # 3-tier Design Tokens (tokens.css)
        ├── test/              # JSDOM test setup & polyfills
        ├── types/             # Shared TypeScript contracts (api.ts, theme.ts)
        └── __tests__/         # Vitest unit & component tests
```

## Workflow

1. **SDD First (Spec-Driven Development)**:
   - Spec is primary; Code is derived from Spec.
   - Always read `PRD.md`, `ARCH.md`, and `TASK.md` before writing code.
   - If an interface or behavior needs adjustment, update `PRD.md` / `ARCH.md` / `TASK.md` first, then update code.
   - Mark completed items `[x]` in `TASK.md` after each verified wave.
2. **Code Retrieval & Modern CLI**:
   - Priority order: `codegraph` (`codegraph_explore`) > `ast-grep` > `rg` | `fd`.
   - Use modern CLIs only (`fd`, `rg`, `ast-grep`, `gdu-go`). Never use `find`, `grep`, `sed` (for code), `du`, or `sg`.
3. **Coding Standards**:
   - `ui-v2/`: Follow Google TypeScript/React Style Guide (2-space indent, single quotes, trailing commas, strict types, native semantic HTML `<button type="button">`, `<dialog>`, `<label htmlFor>`).
   - `src/`: Follow existing `.eslintrc.cjs` rules (4-space indent, single quotes, semicolons, `1tbs` braces, `always-multiline` trailing commas).
   - **Comments**: All code comments and JSDoc/TSDoc MUST be written in clear, easy-to-understand English.
4. **Git Commits**:
   - Use Conventional Commits with Chinese descriptions (e.g., `feat(ui-v2): 实现三栏响应式外壳与全局命令面板`).

## Boundaries

- **Classic UI Preservation**: NEVER modify `public/index.html`, `public/script.js`, `public/style.css`, `public/scripts/**`, or `public/css/**` during v2 UI development.
- **v2 CSS & DOM Hygiene**:
  - Zero `!important` overrides in `ui-v2/`.
  - Zero arbitrary `z-index` literals outside the 7-tier token scale (`--st-z-base` through `--st-z-toast`).
  - Zero global `document.body` `MutationObserver`s.
  - Zero non-accessible interactive `<div>`/`<span>` buttons; use native `<button type="button">` and `<dialog>`.
- **Disjoint Parallel Edits**: When running subagents in parallel within `Workspace: "inherit"`, each subagent may ONLY touch its explicitly assigned files.

## References

- [PRD.md](./PRD.md)
- [ARCH.md](./ARCH.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [TASK.md](./TASK.md)
- [CHANGELOG.md](./CHANGELOG.md)