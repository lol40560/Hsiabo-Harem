# Hsiabo's Harem — Greybox Build Status

## Source Precedence
1. `START_HERE_ANTIGRAVITY.md` defines the greybox web preview scope and non-negotiables.
2. `docs/01-MASTER-GDD.md` through `docs/07-ROADMAP-ACCEPTANCE.md` define engine, UI, asset-swap, and QA specifications.
3. Canonical immutable content in `src/content/` (verified by `config/content-sha256.json`) overrides general defaults on scene text, IDs, choices, and conditions.
4. `config/dialogue-expansion-v3.json` supplies scheduling/pacing sidecar metadata for the 693 `exp3.*` expansion scenes and 35 optional story arcs.
5. `config/` provides baseline balancing, 24 provisional world templates, 21 starter achievements, and 6 original annotation practice passages.
6. `reference/` and `scripts_readable/` are historical/reading references only and are never bundled into `apps/game/public/` or `dist/`.

## Architecture & Packages
- `packages/content`: Merged 1,000-scene loaders (`ALL_SCENES` = 307 base + 693 `exp3.*` across 27 scene files), `EXPANSION_V3_METADATA` / `EXPANSION_ARCS` / `EXPANSION_SCENE_META`, and `AssetResolver` (`approvedPath` -> `placeholderPath` -> runtime SVG fallback).
- `packages/game-core`: Pure deterministic TypeScript engine including action clock, calendar scheduler, 111 external flags, `expansionDispatcher.ts` (multi-day/single-visit arcs, co-present campus schedules via `npcSchedule.ts`, unseen-first stage/daily chats, outing & seasonal/birthday/dream variant selection, boys & opt-in remote group chats, NG+ gating), `coverage.ts` narrative reachability diagnostics, autopilot, Zod save validation & lossless migration (`contentVersion: 2.0.0 -> 3.0.0`).
- `packages/cloud-client`: Provider interfaces + Dexie/IndexedDB local persistence + explicit `LOCAL PREVIEW` account/invite/sync conflict/social adapters + future Supabase SQL schema (`supabase/migrations/0001_initial_schema.sql`).
- `apps/game`: React 19 + TypeScript + Vite + Zustand + Phaser 3 isometric world, landing shell (`/`), `/play` title screen, right vertical toolbar, centered modals, realistic Phone OS, >3-speaker dynamic VN overlay, all minigames, and Developer Mode 1,000-scene browser + Coverage Dashboard.

## Verified Commands & Results
- `python3 tools/validate_handoff.py`: PASS (1000 scenes, 1150 registry keys, 1150 SVGs, 221 calendar events, 196 words, 567 questions, 70 memories, 24 map templates)
- `pnpm run validate:content`: PASS (all updated SHA-256 hashes matched, 1000 scenes, 6859 lines, 162 choices, 331 choiceOptions, 32 endings, 1150 registry keys, 110 external flags covered, 693 expansion metadata & 35 arc links verified, 0 errors)
- `pnpm run typecheck`: PASS (4/4 TypeScript projects exit 0)
- `pnpm run build`: PASS (`apps/game/dist` clean, no reference/ or scripts_readable/)
- `pnpm run test`: PASS (Vitest 4 files / 24 tests passed, including all 1,000 scene walks, 32 endings, 7 routes, v3.1 save migration, multi-day & single-visit arcs, co-present NPC schedule coverage of all 35 mixed campus scenes, Japan presence gating, outing variant single-charge & duplicate reward prevention, seasonal/dream cooldowns, NG+, 10 slots, Device A/B conflict)
- `pnpm run test:e2e`: PASS (Chrome headless E2E across `/`, `/play`, 3-step New Game wizard, VN typewriter, Phaser movement + mobile D-pad check at 390×844, 7-button modal persistence without Phaser remount, responsive 1440×900 / 1280×720 / 1024×768 / 390×844 screenshots in `tests/e2e/screenshots/`, Classroom travel, Phone dynamic group chat, Calendar/Vocab, reload persistence, Device A/B sync conflict, Developer Mode QA Asset Swap, 1,000-scene Coverage Dashboard `coverage_dashboard_1280x720.png`, 4-speaker dynamic VN `exp3_multichar_vn_1280x720.png`, Boys Group phone expansion `exp3_group_phone_1280x720.png`, 0 console errors, 0 page errors, 0 404s, 0 external requests)

## Live Local Preview URL
- `http://127.0.0.1:5173/` (Landing shell)
- `http://127.0.0.1:5173/play` (Game entry / Invite & Main Menu / World)

## Known Limitations & Remaining Release Gates
- Numerical tuning in `config/gameplay.json` is proposed baseline tuning (balance patch intentionally not applied yet).
- Vocabulary semantic review is pending (`189` provisionally eligible words; `7` flagged words excluded from graded pool).
- Visual assets are programmatic greybox SVGs (`1,150` keys in `assets/asset-registry.json`); Muse final art is deferred.
- Online auth, invite codes (`HSIABO-DEMO`), friends, feed, casual leaderboard, and Device A/B sync conflicts run through explicitly labeled local preview providers.
- While all 1,000 scene graphs have valid entries/ends and all expansion pools are wired into normal gameplay and tested in Vitest + multi-day simulation, long-term seasonal dates (Valentine/Lantern/Moon/Christmas/New Year and Year-2+ cycles) require clock advancement past Day 30 in long playthroughs (`first30.json` Days 1–30 stay immutable).
- Procedural audio files are intentionally excluded per direction; future release gates remain Muse final art import, balance patch, live Supabase/OAuth/RLS setup, and Tauri v2 desktop installers.

## Milestone Tracker
- [x] Milestone 0: Workspace, `sync:assets`, `validate:content`
- [x] Milestone 1: `@hsiabo/content` & `@hsiabo/game-core`
- [x] Milestone 2: `@hsiabo/cloud-client` & Supabase migration SQL
- [x] Milestone 3: Phaser 3 24-map isometric world
- [x] Milestone 4: Polished UI, Phone OS, VN, Minigames & Platform Screens
- [x] Milestone 5–7: Vitest, Playwright E2E, Visual Screenshot Audit, Live Preview Launch
- [x] Milestone v3.1 UI & Experience Overhaul (Git checkpoint `47ad2cd`)
- [x] Milestone v3.2 Full Narrative Expansion: 1,000 scenes integrated (`307` base + `693` `exp3.*`), full expansion dispatcher & NPC schedules, >3-speaker VN rotation, lossless v3.1 save migration, 1,000-scene Developer Browser & Coverage Dashboard.
