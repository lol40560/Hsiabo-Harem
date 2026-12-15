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

## v3.6B Limited Real Production Art Pilot (24 Files)
- **Approved Pilot Scope (`Option C`)**: `24` verified Muse `Muse_Baseline_174` entries (`4` VN/POV backgrounds, `4` Hsiabo VN portraits, `10` Hsiabo SE chibi idle/walk, `6` QVB Rizz frames) overlaid via [`assets/production-pack.json`](assets/production-pack.json) (`packVersion: 3.6b-pilot-24`) with `32` optimized WebP derivatives in gitignored `assets/runtime/`. Frozen `Muse_Baseline_174` and all `427/427` SHA-256 checksums preserved untouched.
- **Importer Refinements & Hardening**: [`scripts/import-production-assets.mjs`](scripts/import-production-assets.mjs) updated with gesture-invariant portrait crown + central torso core registration, two-foot 25-row isometric chibi stance + `bodyCenterX` anchor checks, `--sha256-sums` verification, atomic `.tmp.webp` derivative writes with `ffprobe` size/dimension checks, and `bytes > 12` idempotency guards.
- **QVB Rizz Visual `turn_04.png` Sub-Frame**: [`apps/game/src/ui/minigames/RizzMinigame.tsx`](apps/game/src/ui/minigames/RizzMinigame.tsx) displays `turn_03 → turn_04` inside the preserved `420 * reactionMult` turning cue (`turn_03`: `226 ms`, `turn_04`: `203 ms`, total `430 ms` measured; artist-authorized source FPS remains `null`).
- **Real-Art Optimization Measurements**: `30,589,655 B` source → `1,496,624 B` desktop WebP (`95.11%` reduction; `55.98 MiB` decoded GPU RGBA) and `926,332 B` mobile WebP (`96.97%` reduction; `28.56 MiB` decoded GPU RGBA).
- **Verified Commands & Results (v3.6B Pilot)**:
  - `python3 tools/validate_handoff.py`: PASS (`0` errors)
  - `pnpm run validate:content`: PASS (`1,000` scenes, `1,150` keys, `0` errors)
  - `pnpm run typecheck`: PASS (`4/4` projects)
  - `pnpm run build`: PASS (`1,150` greybox SVGs + `32` runtime derivatives; zero private/raw source directories in `dist`)
  - `pnpm run test`: PASS (`8/8` files, `46/46` tests including [`tests/asset-readiness-v36a.test.ts`](tests/asset-readiness-v36a.test.ts))
  - `npx tsx scripts/run-balance-sim.ts`: PASS (`45` runs, `0` `invErr`, `0` `impBlk`)
  - `pnpm run test:e2e`: PASS (all `10` sections across `7` viewports `360×740`..`1920×1080`, `0` errors)
  - `node tests/e2e/capture-v36b-real-pilot.mjs`: PASS (all `8` real-art screenshot categories in [`tests/e2e/screenshots-v36b-pilot/`](tests/e2e/screenshots-v36b-pilot/), `0px` VN drift, `preferGreybox` revert verified, `0` errors)
- **Pilot & Contract Reports**: [`REAL_ASSET_PILOT_REPORT.md`](REAL_ASSET_PILOT_REPORT.md) & [`SPECIAL_ANIMATION_CONTRACT.md`](SPECIAL_ANIMATION_CONTRACT.md) (52-frame canonical `se` contract pending owner approval before Muse generation).

## v3.6B Visible Production Art Integration (`412` Verified Entries, Production-First Default)
- **Production-First Rendering**: `preferGreybox` defaults to `false` for all new profiles ([`createDefaultAccountMeta`](packages/game-core/src/activities.ts)), untouched legacy profiles migrate to `preferGreybox: false` while explicit user greybox choices (`preferGreyboxExplicit: true`) are preserved ([`validateAccountMeta`](packages/game-core/src/save.ts)), and [`WorldScene.ts`](apps/game/src/world/WorldScene.ts) rebuilds `npcContainers` cleanly when toggling `preferGreybox`.
- **Full Available Overlay (`assets/production-pack.json`, `packVersion: 3.6b-visible-art`)**: Imported **412** verified `Muse_Baseline_174` entries (`388` newly encoded + `24` pilot idempotent; Pass 3 idempotency `0` encoded / `412` skipped; `0` rejected / `0` incomplete sequences; `15` unmatched extras preserved untouched; `738` unproduced registry keys on fallback; `508` runtime WebPs in gitignored `assets/runtime/`, `0` empty files).
  - **VN Portraits (`76`)**: All 8 principals (`hsiabo` `13`, `qvb` `9`, `big_c` `9`, `big_a` `9`, `gia` `9`, `jj` `9`, `big_j` `9`, `melody` `9`).
  - **Backgrounds & POV (`20`)**: `4` direct VN (`bedroom_morning`, `bedroom_night`, `classroom_morning`, `classroom_sunset`), `14` semantic aliases via [`config/muse-asset-aliases.json`](config/muse-asset-aliases.json), and `2` POV (`classroom_forward`, `classroom_target`).
  - **Rizz Minigame (`18`)**: Complete 6-frame turning sets for `qvb`, `big_c`, and `big_a`.
  - **Standard Chibi Sequences (`298` frames / `60` complete sequences)**: Full 4-dir sets for `hsiabo`, `qvb`, `big_c`, `big_a`, `gia`, `jj`; partial complete sets for `big_j` (`34`: `se`/`sw`/`ne` + `nw` idle), `melody` (`20`: `se`/`sw`), and `npc_male_gray` (`4`: `se` idle).
- **Real Optimization Totals**: `539,838,266 B` source → `21,207,364 B` desktop WebP (`96.07%` reduction) & `13,667,116 B` mobile WebP.
- **Visual Quality Fixes**: Eliminated dimmed non-speaker ghosting (`opacity: 1; filter: brightness(0.66) saturate(0.82)`) and fixed `844×390` landscape VN portrait head clipping in [`global.css`](apps/game/src/ui/styles/global.css); improved circular avatar head framing (`objectPosition: '50% 14%'`) in [`VNOverlay.tsx`](apps/game/src/ui/vn/VNOverlay.tsx) and [`PhoneOS.tsx`](apps/game/src/ui/phone/PhoneOS.tsx).
- **Verified Commands & Results (Post-Final Edit)**:
  - `Muse_Baseline_174` SHA-256 verification: PASS (`427/427` OK, `0` failed)
  - `python3 tools/validate_handoff.py`: PASS (`0` errors)
  - `pnpm run validate:content`: PASS (`1,000` scenes, `1,150` keys, `0` errors)
  - `pnpm run typecheck`: PASS (`4/4` projects)
  - `pnpm run build`: PASS (`508` runtime WebPs in `apps/game/dist/assets/runtime`; `0` private/raw source directories)
  - `pnpm run test`: PASS (`8/8` files, `47/47` tests)
  - `npx tsx scripts/run-balance-sim.ts`: PASS (`45` runs, `0` `invErr`, `0` `impBlk`)
  - `pnpm run test:e2e`: PASS (`7` viewports, `0` errors on `http://127.0.0.1:4173`)
  - `node scripts/capture-ui-ux-art-review.mjs`: PASS (`24` desktop, `11` mobile, `11` character, `12` before/after PNGs + `4` contact sheets, `0` console/page/HTTP errors)
- **Full Integration & Screenshot Review Package**: [`V36B_VISIBLE_ART_INTEGRATION_REPORT.md`](V36B_VISIBLE_ART_INTEGRATION_REPORT.md), `/Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6B/UI_UX_ART_REVIEW/`, and `/Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6B/HSIABO_UI_UX_ART_REVIEW.zip`.

- **Project Sakura II — Phase 1B Gate & Phase 2A (HUD + Galgame Save/Load + Clean Menu)** (`26ddb04`, `ecf7553` -> Phase 2A):
  - **Step 1 New Game Opening Investigation & Fix**: Reproduced via real Playwright wizard clicks on `/play` (`common.01` over `bedroom_morning.webp`); eliminated cold WebGL + IndexedDB contention by deferring `<WorldCanvasHost />` mount until after the initial fullscreen VN completes ([`GameShell.tsx`](apps/game/src/ui/GameShell.tsx)), preloading `bedroom_morning.webp` during the wizard ([`InviteAndMenu.tsx`](apps/game/src/ui/InviteAndMenu.tsx)), committing VN state before async slot save/refresh, and suppressing the redundant intro toast ([`useGameStore.ts`](apps/game/src/store/useGameStore.ts)).
    - **Cold startup**: `tOverlay = 965ms`, first BG = `982ms`, first readable text = `1132ms`, input responsive = `1933ms` (`0` lingering toast).
    - **Warm startup**: `tOverlay = 215ms`, first BG = `227ms`, first readable text = `505ms`, input responsive = `723ms` (`0` lingering toast).
  - **Step 2 Default VN Promotion & Borderless Box**: Promoted Compact Floating Treatment A (`aokana`) to the default VN mode with legacy `AccountMeta` migration and explicit preference preservation ([`save.ts`](packages/game-core/src/save.ts)); removed outer/glowing border strokes on `.s2-aokana-box` and dark `.s2-unified-rail` ([`sakura-ii-vn.css`](apps/game/src/ui/vn/sakura-ii-vn.css)) while keeping `senren` and `classic` modes selectable.
  - **Step 3 Quiet Exploration HUD & Dock**: Streamlined desktop HUD into a single top-left Time/Date/Location/Energy capsule + Next Event strip and a quiet bottom-left assistant/telemetry trigger popover ([`GameHud.tsx`](apps/game/src/ui/GameHud.tsx)), grouped the navigation dock ([`RightToolbar.tsx`](apps/game/src/ui/RightToolbar.tsx)), and added world shortcuts `M/P/J/I/C/B/Esc` ([`GameShell.tsx`](apps/game/src/ui/GameShell.tsx)).
  - **Step 4–5 Visual Galgame Save/Load & Clean Menu**: Replaced text-only save boxes with `16:9` production scene-thumbnail cards + optional character portrait cameos & legacy fallback ([`saveThumbnail.ts`](apps/game/src/ui/modals/saveThumbnail.ts), [`MenuModal.tsx`](apps/game/src/ui/modals/MenuModal.tsx)), preserving all 10 slots, 3 checkpoints, rename/overwrite/delete confirmation, and NG+, while separating JSON Import/Export & Developer Tools into `進階資料備份與開發者工具`.
  - **Verified Commands (Milestone 1 `ecf7553` & Phase 2A)**: `pnpm run typecheck && pnpm run build && pnpm run test` (`8/8` Vitest files, `49/49` tests including VN default & legacy save migration), `pnpm run test:e2e` (all 10 stages & 7 viewports pass), and [`scripts/capture-sakura-ii-phase2a.mjs`](scripts/capture-sakura-ii-phase2a.mjs).
  - **Review Pack Folder**: `/Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6C_SAKURA_II/PHASE_2A_HUD_MENU_REVIEW/`

- **Milestone v3.6C — Incremental Standard Chibi Integration & World Art Feasibility (`237/249` Verified Snapshot)**:
  - **Immutable Staging & Hash Integrity**: Created [`Muse_Snapshot_237`](file:///Users/quentinchih/Documents/HSIABO_PRODUCTION/02_GAME_ASSETS/Muse_Snapshot_237) from Google Drive `Deliverables` (`2026-12-16 05:48 Asia/Taipei`, `237/249` APPROVED, `572` files), verified `572/572` SHA-256 checksums (`0` missing, `0` mismatches; [`snapshot_237_sha256_verification.json`](file:///Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6C_INCREMENTAL_ART/snapshot_237_sha256_verification.json)) while keeping [`Muse_Baseline_174`](file:///Users/quentinchih/Documents/HSIABO_PRODUCTION/02_GAME_ASSETS/Muse_Baseline_174) untouched (`427/427` files intact).
  - **Complete 80-Sequence Standard Chibi Integration (`400/400` Frames)**: Incrementally imported the remaining `102` validated chibi frames via [`scripts/import-production-assets.mjs`](scripts/import-production-assets.mjs) (`514` scoped keys = `412` idempotently skipped + `102` newly encoded; `0` rejected; `0` incomplete sequences; `610` runtime WebPs in `apps/game/public/assets/runtime/`). Completes 4-direction `idle` (4f) + `walk` (6f) coverage for `big_j`, `melody`, `npc_male_gray` (`bro_01..08`), and `npc_female_gray`, alongside `hsiabo`, `qvb`, `big_c`, `big_a`, `gia`, `jj` (`543,138,867 B` source → `23,117,606 B` desktop WebP, `95.74%` overall reduction).
  - **NPC Idle Breathing (`WorldScene.ts`) & Regression Test**: Updated [`WorldScene.ts`](apps/game/src/world/WorldScene.ts) so visible NPCs cycle `idle_00..03` on desktop (`idle_00/02` on mobile to stay within mobile's 24-texture GPU cap) without altering speed/collision/pathfinding/rules; added [`tests/chibi-coverage-v36c.test.ts`](tests/chibi-coverage-v36c.test.ts). Unapproved special animations, CGs, title key art, and world concepts/props remain excluded from [`assets/production-pack.json`](assets/production-pack.json).
  - **Isometric Feasibility & Representative Room Proposal**: Inspected all `12/12` isometric scene concepts and `24/24` `512×512` RGBA props delivered in Snapshot 237; documented findings and the `bedroom` (+ `classroom`) phased Phaser rendering proposal in [`WORLD_ART_FEASIBILITY_REPORT.md`](file:///Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6C_INCREMENTAL_ART/WORLD_ART_FEASIBILITY_REPORT.md), [`REPRESENTATIVE_ROOM_RENDERING_PROPOSAL.md`](file:///Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6C_INCREMENTAL_ART/REPRESENTATIVE_ROOM_RENDERING_PROPOSAL.md), and [`V36C_INCREMENTAL_INTEGRATION_REPORT.md`](file:///Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6C_INCREMENTAL_ART/V36C_INCREMENTAL_INTEGRATION_REPORT.md).
  - **Deferred Phase 2A UX Concerns Preserved for Future Milestones**: (1) 7 navigation destinations remain visible; (2) Save/Load still resembles a management modal; (3) mobile exploration camera composition needs tighter framing & chibi prominence; (4) contextual interactions should become more visually integrated into the world.
  - **Verified Commands & Visual Deliverables (v3.6C)**: `python3 tools/validate_handoff.py` PASS, `pnpm run validate:content` PASS (`1,000` scenes / `1,150` keys), `pnpm run typecheck` PASS (`4/4`), `pnpm run build` PASS (`610` runtime WebPs), `pnpm run test` PASS (`9/9` files, `52/52` tests), `pnpm run test:e2e` PASS (`10` stages × `7` viewports), plus contact sheets (`ISOMETRIC_SCENE_CONCEPTS_CONTACT_SHEET.png`, `ISOMETRIC_PROPS_24_CONTACT_SHEET.png`, `CHIBI_80_SEQUENCES_CONTACT_SHEET.png`, `V36C_CHIBI_GAMEPLAY_CONTACT_SHEET.png`) & `v36c_chibi_movement_clip.webm` (`1280×720` VP8, `13.40 s`, `1,135,750 B`).

## Live Local Preview URL
- `http://127.0.0.1:4173/` (Landing shell)
- `http://127.0.0.1:4173/play` (Compact Floating Treatment A active by default)
- `http://127.0.0.1:4173/play?vnProto=senren` / `?vnProto=classic` (Alternative/legacy VN presentation overrides)

## Known Limitations & Remaining Release Gates
- **Unproduced / Unintegrated Scope Before Full Release**: `636` of `1,150` registry keys remain on greybox/placeholder fallback (`ui/title.webp`, `12` isometric concepts & `24` delivered props staged in Snapshot 237 pending world renderer milestone, `6` delivered milestone CGs + `cg_melody_milestone_01` + `300` expansion CGs, `amusement_park_day.webp`, `mun_committee_day.webp`, `9` Hsiabo special animations per [`SPECIAL_ANIMATION_CONTRACT.md`](SPECIAL_ANIMATION_CONTRACT.md), and `118` memory items). Audio (`58` SFX conflicts / `BGM`) also remains excluded.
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
- [x] Milestone v3.6B-pilot Limited Real Production Art Pilot (24 Files): Real-art pilot overlay, importer validation hardening, QVB Rizz `turn_04` visual interpolation, special-animation contract, and full regression verification.
- [x] Milestone v3.6B Visible Production Art Integration (`412` Entries): Production-first defaults, full VN & Rizz sets, 14 BG aliases, 60 complete chibi sequences, CSS visual fixes, and standalone UI/UX & Art Review pack.
- [x] Milestone v3.6C Incremental Standard Chibi Integration (`514` Entries / `80/80` Sequences) & World Art Feasibility Review (`Muse_Snapshot_237` verified, `WorldScene` NPC idle breathing, isometric feasibility + `bedroom`/`classroom` rendering proposal).
- [ ] Milestone v3.6D+ World Room Renderer Implementation, Remaining CG/Title/Special Animations & Release Gate (Special animations, Dream alt sprites, CGs, world room renderer, memories, and audio pending future authorization)
