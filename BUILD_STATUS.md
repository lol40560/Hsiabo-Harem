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
- `packages/game-core`: Pure deterministic TypeScript engine including action clock, calendar scheduler (with vacation-safe pre-break Annotation issuance and strict midnight crossing guard), 111 external flags, `expansionDispatcher.ts`, `coverage.ts`, `longSession.ts` (session-based Energy with scheduled recovery breaks for 180m/540m events), `autopilot.ts` (Autopilot 2.0 72-hour rolling planner with deadline prep, busy-weekend pre-staging, configurable priorities & 120m free-time reserve, explicit warnings, and strict non-auto-decision guardrails), `progression.ts` (smooth skill/Rizz diminishing returns and Rizz-optional ordinary friendship outings), Zod save validation & lossless migration (`contentVersion: 2.0.0 -> 3.0.0`).
- `packages/cloud-client`: Provider interfaces + Dexie/IndexedDB local persistence + explicit `LOCAL PREVIEW` account/invite/sync conflict/social adapters + future Supabase SQL schema (`supabase/migrations/0001_initial_schema.sql`).
- `apps/game`: React 19 + TypeScript + Vite + Zustand + Phaser 3 isometric world, landing shell (`/`), `/play` title screen, right vertical toolbar, centered modals, realistic Phone OS, >3-speaker dynamic VN overlay, all minigames, and Developer Mode 1,000-scene browser + Coverage Dashboard.

## Verified Commands & Results
- `python3 tools/validate_handoff.py`: PASS (1000 scenes, 1150 registry keys, 1150 SVGs, 221 calendar events, 196 words, 567 questions, 70 memories, 24 map templates)
- `pnpm run validate:content`: PASS (all SHA-256 hashes matched, 1000 scenes, 6859 lines, 162 choices, 331 choiceOptions, 32 endings, 1150 registry keys, 110 external flags covered, 693 expansion metadata & 35 arc links verified, 0 errors)
- `pnpm run typecheck`: PASS (4/4 TypeScript projects exit 0)
- `pnpm run build`: PASS (`apps/game/dist` clean, no reference/ or scripts_readable/)
- `pnpm run test`: PASS (Vitest 5 files / 31 tests passed, including `tests/balance-v33.test.ts`: 540m/180m session Energy on Hard with break recovery, duplicate charge prevention, Autopilot 2.0 72h planner & Day 19–22 busy-weekend pre-staging, impossible-schedule warnings, strict pause guardrails, 0-Rizz ordinary friendship outings, pre-vacation Annotation skipping Day 124/292, midnight boundary safety, Day 365+/NG+ rollover, Japan self-fund vs family-sponsored affordability, v3.2 save migration, deterministic 30d engine simulation)
- `npx tsx scripts/run-balance-sim.ts`: PASS (45 real-engine simulation runs across 30d/100d/365d × 5 policies × 3 difficulties, 0 invariant errors, 0 impossible long-event blocks; Autopilot 365d `annOK` 0 -> 34/34, `<120mDays` 365 -> 8, `firstSkillCap100Day` delayed from Day 3–4 to Day 14–43)
- `pnpm run test:e2e`: PASS (Chrome headless E2E across `/`, `/play`, 3-step New Game wizard, VN typewriter, Phaser movement + mobile D-pad check at 390×844, 7-button modal persistence without Phaser remount, responsive 1440×900 / 1280×720 / 1024×768 / 390×844 screenshots, Classroom travel, Phone dynamic group chat, Calendar/Vocab, reload persistence, Device A/B sync conflict, Developer Mode QA Asset Swap, 1,000-scene Coverage Dashboard, 4-speaker dynamic VN, Boys Group phone expansion, 0 console errors, 0 page errors, 0 404s, 0 external requests)

## Live Local Preview URL
- `http://127.0.0.1:5173/` (Landing shell)
- `http://127.0.0.1:5173/play` (Game entry / Invite & Main Menu / World)

## Known Limitations & Remaining Release Gates
- `config/gameplay.json` initial starting values (`stem: 65`, `gaming: 70`) remain untouched for backward test compatibility; long-term skill pacing relies on engine diminishing-return curves in `packages/game-core/src/progression.ts` (academic paths still reach STEM 100 around Day 14–20 while avoiding Day 3 instant saturation).
- Self-funded Japan travel (NT$20,000 cash threshold via allowances) becomes affordable around Day 163–318 across Year-1 runs depending on spending, whereas Year-1 family-sponsored approval remains available anytime via `approve_plan`.
- Vocabulary semantic review is pending (`189` provisionally eligible words; `7` flagged words excluded from graded pool).
- Visual assets are programmatic greybox SVGs (`1,150` keys in `assets/asset-registry.json`); Muse final art is deferred.
- Online auth, invite codes (`HSIABO-DEMO`), friends, feed, casual leaderboard, and Device A/B sync conflicts run through explicitly labeled local preview providers.
- While all 1,000 scene graphs have valid entries/ends and all expansion pools are wired into normal gameplay and tested in Vitest + 365-day simulation, long-term seasonal dates require clock advancement past Day 30 (`first30.json` Days 1–30 stay immutable).
- Rejected procedural audio and unapproved Muse audio remain excluded; future release gates remain Muse final art/audio approval, live Supabase/OAuth/RLS setup, and Tauri v2 desktop installers.

## Milestone Tracker
- [x] Milestone 0: Workspace, `sync:assets`, `validate:content`
- [x] Milestone 1: `@hsiabo/content` & `@hsiabo/game-core`
- [x] Milestone 2: `@hsiabo/cloud-client` & Supabase migration SQL
- [x] Milestone 3: Phaser 3 24-map isometric world
- [x] Milestone 4: Polished UI, Phone OS, VN, Minigames & Platform Screens
- [x] Milestone 5–7: Vitest, Playwright E2E, Visual Screenshot Audit, Live Preview Launch
- [x] Milestone v3.1 UI & Experience Overhaul (Git checkpoint `47ad2cd`)
- [x] Milestone v3.2 Full Narrative Expansion: 1,000 scenes integrated (Git checkpoint `8c2ba03`)
- [x] Milestone v3.3 Gameplay Balance & Quality Update: Session-based long-activity Energy, Autopilot 2.0 72h rolling planner, diminished skill/Rizz curves, Rizz-optional friendship outings, calendar/economy hardening, real-engine 30d/100d/365d simulation harness & regression suite.
