# Hsiabo's Harem — Greybox Build Status

## Source Precedence
1. `START_HERE_ANTIGRAVITY.md` defines the greybox web preview scope and non-negotiables.
2. `docs/01-MASTER-GDD.md` through `docs/07-ROADMAP-ACCEPTANCE.md` define engine, UI, asset-swap, and QA specifications.
3. Canonical immutable content in `src/content/` (verified by `config/content-sha256.json`) overrides general defaults on scene text, IDs, choices, and conditions.
4. `config/` provides baseline balancing, 24 provisional world templates, 21 starter achievements, and 6 original annotation practice passages.
5. `reference/` and `scripts_readable/` are historical/reading references only and are never bundled into `apps/game/public/` or `dist/`.

## Architecture & Packages
- `packages/content`: Immutable data loaders + `AssetResolver` (`approvedPath` -> `placeholderPath` -> runtime SVG fallback).
- `packages/game-core`: Pure deterministic TypeScript engine (action clock, calendar scheduler, 111 external flags, VN/phone state machine, 7 routes + 32 endings, vocab/annotation/rizz/VEX/MUN/HSR/Japan/dreams, autopilot, Zod save validation & migration).
- `packages/cloud-client`: Provider interfaces + Dexie/IndexedDB local persistence + explicit `LOCAL PREVIEW` account/invite/sync conflict/social adapters + future Supabase SQL schema (`supabase/migrations/0001_initial_schema.sql`).
- `apps/game`: React 19 + TypeScript + Vite + Zustand + Phaser 3 isometric world, landing shell (`/`), `/play` entry, right vertical toolbar, centered modals, realistic Phone OS, VN overlay, and all minigames.

## Verified Commands & Results
- `python3 tools/validate_handoff.py`: PASS (307 scenes, 1150 registry keys, 1150 SVGs, 221 calendar events, 196 words, 567 questions, 70 memories, 24 map templates)
- `pnpm run validate:content`: PASS (all SHA-256 hashes matched, 307 scenes, 2684 lines, 92 choices, 191 choiceOptions, 32 endings, 1150 registry keys, 110 external flags covered, 0 errors)
- `pnpm run typecheck`: PASS (4/4 TypeScript projects exit 0)
- `pnpm run build`: PASS (`apps/game/dist` clean, no reference/ or scripts_readable/)
- `pnpm run test`: PASS (Vitest 3 files / 14 tests passed, including all 307 scene walkability, 32 endings, 7 routes, calendar boundaries, MUN prepared/unprepared, minigames, 10 slots, Device A/B conflict)
- `pnpm run test:e2e`: PASS (Chrome headless E2E across `/`, `/play`, 3-step New Game wizard, VN typewriter, Phaser movement + mobile D-pad check at 390×844, 7-button modal persistence without Phaser remount, responsive 1440×900 / 1280×720 / 1024×768 / 390×844 screenshots in `tests/e2e/screenshots/` with v3.0 baselines preserved in `tests/e2e/screenshots-before/`, Classroom travel, Phone/Calendar/Vocab, reload persistence, Device A/B sync conflict, Developer Mode hiding/enable, QA Asset Swap, 0 console errors, 0 page errors, 0 404s, 0 external requests)

## Live Local Preview URL
- `http://127.0.0.1:5173/` (Landing shell)
- `http://127.0.0.1:5173/play` (Game entry / Invite & Main Menu / World)

## Known Limitations & Remaining Release Gates
- Numerical tuning in `config/gameplay.json` is proposed baseline tuning (not externally playtested).
- Vocabulary semantic review is pending (`189` provisionally eligible words; `7` flagged words excluded from graded pool).
- Visual assets are programmatic greybox SVGs (`1,150` keys in `assets/asset-registry.json`); Muse final art is deferred.
- Online auth, invite codes (`HSIABO-DEMO`), friends, feed, casual leaderboard, and Device A/B sync conflicts run through explicitly labeled local preview providers.
- Future release gates: Muse final art inspection/import, vocabulary semantic review, live Supabase/OAuth/RLS setup, and Tauri v2 desktop installers.

## Milestone Tracker
- [x] Milestone 0: Workspace, `sync:assets`, `validate:content`
- [x] Milestone 1: `@hsiabo/content` & `@hsiabo/game-core`
- [x] Milestone 2: `@hsiabo/cloud-client` & Supabase migration SQL
- [x] Milestone 3: Phaser 3 24-map isometric world
- [x] Milestone 4: Polished UI, Phone OS, VN, Minigames & Platform Screens
- [x] Milestone 5–7: Vitest, Playwright E2E, Visual Screenshot Audit, Live Preview Launch
- [x] Milestone v3.1 UI & Experience Overhaul: 2.5D schematic isometric furniture (`isoFurniture.ts`) + real depth-sorting + indoor walls/sunbeams + Developer Mode gating, Anime School-Life Palette & HUD/Toolbar redesign, Purpose-built 7 Sidebar Panels, Vector Icon Phone OS + Chat UI, Galgame Multi-Portrait Typewriter VN, Bespoke 5 Mini-game modes, Cinematic Title Screen + 3-Step New Game Flow, Mobile 390×844 touch D-pad & responsive spacing.
