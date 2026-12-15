# Hsiabo's Harem — Project Sakura Build Status

## Source Precedence
1. `START_HERE_ANTIGRAVITY.md` defines the web preview scope and non-negotiables.
2. `docs/01-MASTER-GDD.md` through `docs/07-ROADMAP-ACCEPTANCE.md` define engine, UI, asset-swap, and QA specifications.
3. Canonical immutable content in `src/content/` (verified by `config/content-sha256.json`) overrides general defaults on scene text, IDs, choices, and conditions.
4. `config/dialogue-expansion-v3.json` supplies scheduling/pacing sidecar metadata for the 693 `exp3.*` expansion scenes and 35 optional story arcs.
5. `PROJECT_SAKURA_PLAN.md`, `UI_AUDIT.md`, `DESIGN_SYSTEM.md`, `RESPONSIVE_LAYOUT.md`, and `UI_ASSET_GAP_MANIFEST.json` govern the Project Sakura UI/UX overhaul starting with v3.4 Foundation.
6. `reference/` and `scripts_readable/` are historical/reading references only and are never bundled into `apps/game/public/` or `dist/`.

## Architecture & Packages
- `packages/content`: Merged 1,000-scene loaders (`ALL_SCENES` = 307 base + 693 `exp3.*` across 27 scene files), `EXPANSION_V3_METADATA` / `EXPANSION_ARCS` / `EXPANSION_SCENE_META`, and `AssetResolver` (`approvedPath` -> `placeholderPath` -> runtime SVG fallback).
- `packages/game-core`: Pure deterministic TypeScript engine including action clock, calendar scheduler, 111 external flags, `expansionDispatcher.ts`, `coverage.ts`, `longSession.ts`, `autopilot.ts` (Autopilot 2.0), `progression.ts`, Zod save validation & lossless migration (`contentVersion: 2.0.0 -> 3.0.0`), plus backward-compatible `AccountMeta.settings.presentationThemeMode` (`'follow_time' | 'light' | 'dark'`).
- `packages/cloud-client`: Provider interfaces + Dexie/IndexedDB local persistence + explicit `LOCAL PREVIEW` account/invite/sync conflict/social adapters + future Supabase SQL schema (`supabase/migrations/0001_initial_schema.sql`).
- `apps/game`:
  - **Sakura Design System (`src/ui/styles/tokens.css`, `themes.css`, `themeResolver.ts`, `components/sakura/*`)**: Official brand tokens (`#E5A9BD`, `#292638`, `#FFF7EC`, `#9DBCD8`, `#B5A3D1`, `#E8C65B`), 8 character accents, 4 visual theme families (`school-life`, `visual-novel`, `student-notebook`, `memories`), and visual-only time-of-day themes (`morning`, `afternoon`, `dusk`, `night`) with `follow_time` / `light` / `dark` selector in Settings.
  - **Overlay & Modal Architecture (`App.tsx`, `ModalHost.tsx`)**: Single persistent Phaser canvas, layout categories (`gameplay_panel`, `system_dialog`, `phone_overlay`), keyboard focus trap/restoration, `Escape` precedence for nested `SakuraConfirmDialog`, scroll containment, and non-occluding toast lanes.
  - **Desktop HUD, Right Dock & Dedicated Mobile Shell (`GameShell.tsx`, `GameHud.tsx`, `RightToolbar.tsx`, `hudLocalization.ts`, `useViewportProfile.ts`)**: Primary/secondary HUD hierarchy with localized labels, real remaining virtual time, and spoiler-guarded Next Event strip; Desktop right vertical dock; Mobile portrait bottom 7-item dock, compact floating HUD + expandable drawer, `44×44px` touch D-pad (hold-to-walk, zero time advance), and full-screen Phone OS; Mobile landscape single-row HUD + slim scrollable right icon dock.
  - **Phaser World Camera & Lighting (`WorldScene.ts`)**: `auto` / `follow` / `overview` modes with map bounds, dock-aware framing, wheel & HUD zoom controls, mobile portrait default follow framing, foreground prop occlusion fade, proximity interaction highlight ring, redundant `Hsiabo` label cleanup, and time-of-day background/sunbeam/ambient lighting.

## Verified Commands & Results (v3.4 Foundation)
- `python3 tools/validate_handoff.py`: PASS (1000 scenes, 1150 registry keys, 1150 SVGs, 221 calendar events, 196 words, 567 questions, 70 memories, 24 map templates)
- `pnpm run validate:content`: PASS (all SHA-256 hashes matched, 1000 scenes, 6859 lines, 162 choices, 331 choiceOptions, 32 endings, 1150 registry keys, 110 external flags covered, 693 expansion metadata & 35 arc links verified, 0 errors)
- `pnpm run typecheck`: PASS (4/4 TypeScript projects exit 0)
- `pnpm run build`: PASS (`apps/game/dist` clean, no reference/ or scripts_readable/)
- `pnpm run test`: PASS (Vitest 6 files / 34 tests passed, including `tests/sakura-foundation-v34.test.ts` and legacy `AccountMeta` migration check in `tests/cloud-and-saves.test.ts`)
- `npx tsx scripts/run-balance-sim.ts`: PASS (45 real-engine simulation runs across 30d/100d/365d × 5 policies × 3 difficulties, 0 invariant errors, 0 impossible long-event blocks)
- `pnpm run test:e2e`: PASS (Chrome headless E2E across all v3.3 flows + 7 viewports `360×740`, `390×844`, `844×390`, `1024×768`, `1280×720`, `1440×900`, `1920×1080`, zero horizontal overflow, mobile bottom dock, `>=44px` touch D-pad, full-screen Phone OS, auto-follow mobile framing, desktop camera controls without Phaser remount, time-of-day theme mode switching, toast non-occlusion bounding-box check, nested confirmation Escape check, 0 console errors, 0 page errors, 0 404s, 0 external requests)

## Before vs. After Performance Comparison (Headless Chrome SwiftShader)
Baseline (`tests/e2e/screenshots-v33-baseline/perf-baseline.json`) vs. v3.4 (`tests/e2e/screenshots/perf-after.json`):

| Sample | v3.3 Avg / P95 Frame (ms) | v3.4 Avg / P95 Frame (ms) | v3.3 Heap | v3.4 Heap | Phaser Asset Textures |
|---|---:|---:|---:|---:|---:|
| `bedroom_390x844` | 16.67 / 16.80 (60.0 FPS) | 16.67 / 16.80 (60.0 FPS) | 28.11 MB | 25.93 MB | 4 → 4 |
| `bedroom_1280x720` | 18.33 / 33.40 (54.5 FPS) | 21.66 / 33.40 (46.2 FPS) | 29.15 MB | 27.80 MB | 4 → 4 |
| `classroom_1280x720` | 20.83 / 33.40 (48.0 FPS) | 24.44 / 33.40 (40.9 FPS) | 30.43 MB | 34.74 MB | 4 → 4 |

- `loadEventEndMs`: 4,519 ms (v3.3) → 1,034 ms (v3.4)
- `consoleErrors` / `pageErrors` / `failedResponses` / `externalRequests`: all `0` before & after.

## Live Local Preview URL
- `http://127.0.0.1:5173/` (Landing shell)
- `http://127.0.0.1:5173/play` (Game entry / Invite & Main Menu / World)

## Known Limitations & Remaining Release Gates
- **v3.5 Game Experience Overhaul (Deferred to next milestone)**: Detailed screen-by-screen redesigns for VN stage/portrait scaling, Student Planner timeline/stamps, Illustrated Region Maps, Character Bond Journal, 70-item Collection Journal, Phone OS apps/typing indicators, Minigame theme visuals, and Title/Splash branding slots remain for v3.5 after v3.4 is committed.
- **Asset & Audio Gates**: Visual assets remain programmatic greybox SVGs (`1,150` keys in `assets/asset-registry.json`); `UI_ASSET_GAP_MANIFEST.json` defines the 21 gap-only UI/branding asset requests for Muse. Unapproved audio remains excluded.
- **Balance & Content Notes**: `config/gameplay.json` initial starting values remain unchanged; vocabulary semantic review pending (`189` eligible words; `7` excluded); local preview providers remain used for auth/invite/sync/social until live Supabase/OAuth/RLS & Tauri packaging.

## Milestone Tracker
- [x] Milestone 0: Workspace, `sync:assets`, `validate:content`
- [x] Milestone 1: `@hsiabo/content` & `@hsiabo/game-core`
- [x] Milestone 2: `@hsiabo/cloud-client` & Supabase migration SQL
- [x] Milestone 3: Phaser 3 24-map isometric world
- [x] Milestone 4: Polished UI, Phone OS, VN, Minigames & Platform Screens
- [x] Milestone 5–7: Vitest, Playwright E2E, Visual Screenshot Audit, Live Preview Launch
- [x] Milestone v3.1 UI & Experience Overhaul (Git checkpoint `47ad2cd`)
- [x] Milestone v3.2 Full Narrative Expansion: 1,000 scenes integrated (Git checkpoint `8c2ba03`)
- [x] Milestone v3.3 Gameplay Balance & Quality Update (Git checkpoint `7e75ab3`)
- [x] Milestone v3.4 Project Sakura Foundation: Design System, 4 Theme Families, Time-of-Day Themes, Overlay/Focus/Toast Architecture, Desktop HUD & Dock, Camera Controls/Occlusion/Lighting, Mobile Game Shell, Gap-Only UI Asset Manifest.
- [ ] Milestone v3.5 Project Sakura Game Experience Overhaul (Next)
- [ ] Milestone v3.6 Final Muse Asset Integration & Release Gate
