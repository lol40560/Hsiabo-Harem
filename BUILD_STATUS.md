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

- **Live Experience Overhaul (`v3.5`)**: [`VNOverlay.tsx`](apps/game/src/ui/vn/VNOverlay.tsx) (day/night tones, portrait anchors, history drawer, CG stage, 110ms advance debounce), [`CalendarView.tsx`](apps/game/src/ui/calendar/CalendarView.tsx) (Student Planner), [`SocialModal.tsx`](apps/game/src/ui/modals/SocialModal.tsx) (Character Bond Journal), [`ItemsModal.tsx`](apps/game/src/ui/modals/ItemsModal.tsx) (Collection Journal & 20-cubby Shelf), [`MapModal.tsx`](apps/game/src/ui/modals/MapModal.tsx) (Illustrated Region Maps), [`PhoneOS.tsx`](apps/game/src/ui/phone/PhoneOS.tsx) (Smartphone frame, widget, 12 apps), 5 themed minigames, [`MenuModal.tsx`](apps/game/src/ui/modals/MenuModal.tsx) / [`WalletModal.tsx`](apps/game/src/ui/modals/WalletModal.tsx), and [`BrandSlot.tsx`](apps/game/src/ui/components/BrandSlot.tsx).
- **Production Asset Integration Readiness (`v3.6A`)**:
  - [`scripts/import-production-assets.mjs`](scripts/import-production-assets.mjs) & [`config/asset-pipeline-spec.json`](config/asset-pipeline-spec.json): Deterministic, non-destructive import CLI with dry-run, idempotency, SHA-256 provenance, alpha/checkerboard check, chibi foot-anchor check (`128, 224`), VN expression drift check (`<= 4px`), and animation sequence completeness validation; overlays cleanly via [`assets/production-pack.json`](assets/production-pack.json) (`entries: {}` in repo) without modifying `assets/asset-registry.json`.
  - [`packages/content/src/assetResolver.ts`](packages/content/src/assetResolver.ts), [`apps/game/src/world/textureCacheManager.ts`](apps/game/src/world/textureCacheManager.ts), [`WorldScene.ts`](apps/game/src/world/WorldScene.ts), [`AssetImage.tsx`](apps/game/src/ui/components/AssetImage.tsx), & [`BrandSlot.tsx`](apps/game/src/ui/components/BrandSlot.tsx): Responsive `desktop`/`mobile` WebP variant routing, `BrandSpriteStripSlot` for sprite-strip loaders, LRU GPU texture eviction, and safe `preferGreybox` revert.
  - [`config/region-map-topology.json`](config/region-map-topology.json), [`UI_ASSET_GAP_MANIFEST.json`](UI_ASSET_GAP_MANIFEST.json) (v1.2.0), [`docs/08-RUNTIME-ASSET-OPTIMIZATION-SPEC.md`](docs/08-RUNTIME-ASSET-OPTIMIZATION-SPEC.md), [`docs/09-REGION-MAP-ARTIST-SPECS.md`](docs/09-REGION-MAP-ARTIST-SPECS.md), [`docs/10-AUDIO-INTEGRATION-CONTRACT.md`](docs/10-AUDIO-INTEGRATION-CONTRACT.md), and [`config/audio-contract.json`](config/audio-contract.json) + [`soundEngine.ts`](apps/game/src/audio/soundEngine.ts) multi-bus contracts (all production audio remains unapproved/excluded).

## Verified Commands & Results (v3.6A Asset Integration Readiness)
- `python3 tools/validate_handoff.py`: PASS (1000 scenes, 1150 registry keys, 1150 SVGs, 221 calendar events, 196 words, 567 questions, 70 memories, 24 map templates)
- `pnpm run validate:content`: PASS (all SHA-256 hashes matched, 1000 scenes, 6859 lines, 162 choices, 331 choiceOptions, 32 endings, 1150 registry keys, 110 external flags covered, 693 expansion metadata & 35 arc links verified, 0 errors)
- `pnpm run typecheck`: PASS (4/4 TypeScript projects exit 0)
- `pnpm run build`: PASS (`apps/game/dist` clean, no reference/ or scripts_readable/ or .private-staging/)
- `pnpm run test`: PASS (Vitest 8 files / 43 tests passed, including [`tests/asset-readiness-v36a.test.ts`](tests/asset-readiness-v36a.test.ts))
- `npx tsx scripts/run-balance-sim.ts`: PASS (45 real-engine simulation runs across 30d/100d/365d × 5 policies × 3 difficulties, 0 invariant errors, 0 impossible long-event blocks)
- `pnpm run benchmark:assets` & `pnpm run pilot:synthetic`: PASS ([`reports/v36a-optimization-benchmark.json`](reports/v36a-optimization-benchmark.json), [`reports/v36a-synthetic-dry-run-report.json`](reports/v36a-synthetic-dry-run-report.json), [`reports/v36a-synthetic-import-report.json`](reports/v36a-synthetic-import-report.json), [`reports/v36a-synthetic-idempotent-report.json`](reports/v36a-synthetic-idempotent-report.json))
- `pnpm run test:e2e`: PASS (Chrome headless E2E across v3.3 + v3.4 + v3.5 flows across 7 viewports `360×740`..`1920×1080` with 0 overflow, 0 Phaser remounts, 0 console/page/HTTP/external errors)
- `node tests/e2e/capture-v36a-readiness.mjs`: PASS (7-viewport readiness, cache hit/eviction metrics, and isolated synthetic WebP pilot across desktop `1280×720` & mobile `390×844` + [`perf-v36a.json`](tests/e2e/screenshots-v36a/perf-v36a.json))

## Before vs. After Performance Comparison (Headless Chrome SwiftShader)
Baseline v3.5 ([`perf-v35.json`](tests/e2e/screenshots-v35/perf-v35.json)) vs. v3.6A ([`perf-v36a.json`](tests/e2e/screenshots-v36a/perf-v36a.json)):

| Sample | v3.5 Avg / P95 Frame (ms) | v3.6A Avg / P95 Frame (ms) | v3.5 Heap | v3.6A Heap | Phaser Textures / Est. Decoded |
|---|---:|---:|---:|---:|---|
| `bedroom_390x844` | 16.59 / 16.70 (60.3 FPS) | 16.34 / 16.80 (61.2 FPS) | 26.68 MB | 29.42 MB | 4 → 10 (`0.462 MiB`, preloads facing idle+walk) |
| `bedroom_1280x720` | 22.91 / 33.40 (43.7 FPS) | 26.18 / 33.40 (38.2 FPS) | 27.49 MB | 26.44 MB | 4 → 10 (`0.462 MiB`; `10.9 ms` transition) |
| `classroom_1280x720` | 22.24 / 33.40 (45.0 FPS) | 53.52* / 33.40 (22.29 post-cache) | 30.26 MB | 32.07 MB | 4 → 10 (`0.462 MiB`; `17.0 ms` transition) |

- `loadEventEndMs`: 1,059 ms (v3.5) → 1,005 ms (v3.6A); initial transfer `843,983 B` (`836,183 B` encoded).
- `consoleErrors` / `pageErrors` / `failedResponses` / `externalRequests`: all `0` before & after.
- Full readiness report: [`ASSET_INTEGRATION_READINESS_REPORT.md`](ASSET_INTEGRATION_READINESS_REPORT.md) (and v3.5 report: [`PROJECT_SAKURA_EXPERIENCE_REPORT.md`](PROJECT_SAKURA_EXPERIENCE_REPORT.md))

## Live Local Preview URL
- `http://127.0.0.1:5173/` (Landing shell)
- `http://127.0.0.1:5173/play` (Game entry / Invite & Main Menu / World)

## Known Limitations & Remaining Release Gates
- **Asset & Audio Gates**: Visual assets remain programmatic greybox SVGs (`1,150` keys in `assets/asset-registry.json`); `UI_ASSET_GAP_MANIFEST.json` (v1.1.0) separates the `muse_branding_queue` and supplementary v3.5 `gap_request` items. Unapproved audio remains excluded until v3.6.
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
- [x] Milestone v3.4 Project Sakura Foundation (Git checkpoint `571b235`)
- [x] Milestone v3.5 Project Sakura Game Experience Overhaul: VN, World HUD, Student Planner, Character Bond Journal, Collection Journal & 20-Cubby Shelf, Illustrated Region Maps, Hsiabo Phone OS, 5 Minigames, Save/Load, Wallet Passbook & Production Branding Slots.
- [x] Milestone v3.6A Production Asset Integration Readiness: Import pipeline, optimization spec & benchmarks, map topology & audio contracts, texture cache LRU, responsive `AssetResolver`, and isolated synthetic browser pilot.
- [ ] Milestone v3.6B Final Muse Asset Integration & Release Gate (Requires separate authorization and owner-approved Muse assets/audio)
