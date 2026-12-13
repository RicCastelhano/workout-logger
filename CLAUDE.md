# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

This repository is a **Workout Logger**: a personal PWA for logging strength sessions live at the gym. It doubles as a learning project for the agentic software development flow. The spec is issue #2; domain terms are in `GLOSSARY.md`, decisions in `docs/adr/`.

For UI work, follow `docs/screens.html`: the screen map, with the navigation flow and a low-fidelity wireframe of every first-release screen. Each screen is marked Built or Planned and lists its issue and user stories. It shows layout and flow, not final visual design. When you build a Planned screen, change its tag to Built in the same change.

Stack: SvelteKit 3 as a static SPA (`adapter-static`, `ssr = false`), Svelte 5 runes, TypeScript, Vitest, and `@sqlite.org/sqlite-wasm` for storage. SvelteKit is configured in `vite.config.ts` (there is no `svelte.config.js`).

## Commands

- `npm run dev`: dev server
- `npm run build`: static build into `build/`. Set `BASE_PATH=/workout-logger` to build for GitHub Pages
- `npm run preview`: serve the build locally
- `npm run check`: typecheck (`svelte-check`)
- `npm run lint`: Prettier check + ESLint. `npm run format` fixes formatting
- `npm test`: run all tests once. `npm run test:unit` runs Vitest in watch mode
- One test file: `npx vitest run src/lib/logbook/exercises.test.ts`. One test by name: add `-t "rejects an invalid Movement Pattern"`

## Architecture

- **Logbook** (`src/lib/logbook/logbook.ts`): the deep core. Every domain rule is behind one interface of commands and queries, created by `openLogbook(database)`, which first runs the migrations. Methods are synchronous. Broken domain rules come back as a typed `Result` (`{ ok: false, error: LogbookError }`, see `errors.ts`), never as thrown strings. Unexpected failures still throw.
- **Database adapter** (`src/lib/db/database.ts`): the small synchronous `Database` interface (`exec`, `all`, `transaction`) the Logbook depends on. `sqlite-wasm-database.ts` adapts a `@sqlite.org/sqlite-wasm` connection to it.
- **Migrations** (`src/lib/db/migrations.ts`): an append-only list of SQL migrations. The schema version is stored in `PRAGMA user_version`. The app and the tests run the same migrations. Never edit a migration that has shipped. Add a new one.
- **Database worker** (`src/lib/worker/`): per ADR-0001, all database access runs in a Web Worker. `logbook.worker.ts` opens SQLite in OPFS through the `opfs-sahpool` VFS and runs the Logbook there. `logbook-client.ts` gives the page an async proxy with the same methods (`LogbookClient`), over the messages defined in `protocol.ts`. A new Logbook method must also be added to the client's method list, and the typecheck fails until it is.
- **Pages** (`src/routes/`): thin. They get the `LogbookClient` from `getLogbook()`, render what comes back, and map `LogbookError` kinds to messages (`#lib/logbook-error-messages.ts`). No domain logic. The OPFS pool allows one connection, so every page shares that one client.
- **Routes** take parameters as query strings (`/exercise?id=N`), never `[param]` segments: the static build on GitHub Pages has no fallback page, so dynamic segments break on reload. A link with a query string can't satisfy `svelte/no-navigation-without-resolve`, so it carries an `eslint-disable-next-line` for that rule with the reason.
- **Data flow**: page → `LogbookClient` → `postMessage` → worker → `Logbook` → SQLite (OPFS). Every command writes to the database right away. The UI keeps no unsaved state.

Imports always carry an explicit `.ts` extension. Use the `#lib/...` alias across folders (e.g. `#lib/db/database.ts`) and plain relative paths within the same folder (e.g. `./errors.ts`).

## Testing

- The one test seam is the Logbook's public interface, run against a real in-memory SQLite database (the same sqlite-wasm build, running in Node) with the app's migrations. Use `openTestLogbook()` / `openTestDatabase()` from `src/lib/logbook/test-logbook.ts`.
- Before writing tests, read the Tests section of `CODING_STANDARDS.md`.
- Svelte components and the worker/OPFS adapter aren't unit-tested. They're checked by hand, including on iOS Safari.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues (`RicCastelhano/workout-logger`) via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the default label names: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
