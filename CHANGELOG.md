# CHANGELOG.md

All notable changes to the SillyTavern v2 UI SDD track will be documented in this file.

## [Unreleased] - Phase 1 (v2 UI Foundation)

### Added
- **SDD Specifications**: Added [AGENTS.md](./AGENTS.md), [PRD.md](./PRD.md), [ARCH.md](./ARCH.md), [ARCHITECTURE.md](./ARCHITECTURE.md), and [TASK.md](./TASK.md) defining the Spec-Driven Development workflow and contracts for SillyTavern v2 UI.
- **Dual-UI Express Mount (`/v2`)**: Added non-intrusive `/v2` SPA serving in `src/server-main.js` inheriting existing session authentication, CSRF protection, and `/api/*` endpoints without modifying Classic UI (`/`).
- **v2 UI Workspace (`ui-v2/`)**: Initialized React 19 + TypeScript + Vite 6 + Tailwind CSS v4 frontend featuring 3-tier Design Tokens, SmartTheme bridge, 3-breakpoint CSS Grid App Shell, `Cmd/Ctrl+K` global command palette, virtualized block-incremental streaming chat canvas, unified `<dialog>` primitives, and Vitest test coverage.
