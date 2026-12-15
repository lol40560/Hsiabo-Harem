# HSIABO'S HAREM — Visible Production Art Integration Report (`v3.6B`)

**Continuing From**: `27daa35` (`v3.6B` 24-file real-art pilot)  
**Authoritative Production Source (Read-Only)**: `/Users/quentinchih/Documents/HSIABO_PRODUCTION/02_GAME_ASSETS/Muse_Baseline_174/Masters/public/assets` (`174/249` `APPROVED`, `427` files, `427/427` SHA-256 verified against [`SHA256SUMS.txt`](file:///Users/quentinchih/Documents/HSIABO_PRODUCTION/00_PROJECT_HUB/Muse/HANDOFF_DOCS/SHA256SUMS.txt) before and after import)  
**Scope Executed**: Full available Character & VN integration + complete standard Chibi idle/walk integration, production-first rendering (`preferGreybox: false` default for normal players), semantic background alias resolution (`14` aliases), visual quality review & CSS fixes, full regression suite, and standalone UI/UX & Art Review Screenshot Pack.  
**Explicit Boundaries**: Does **not** claim `v3.6C` completion — unproduced special animations, isometric room/prop art, milestone CGs, memory items, title key art, incomplete chibi directions, and audio remain safely on greybox/placeholder fallback.

---

## 1. Production-First Rendering & Migration

- **Default Changed (`preferGreybox: false`)**:
  - Updated [`AccountMeta`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/packages/game-core/src/types.ts#L343-L355) with `preferGreyboxExplicit?: boolean`.
  - Updated [`createDefaultAccountMeta`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/packages/game-core/src/activities.ts#L100-L120) so all new profiles default to `preferGreybox: false` and `preferGreyboxExplicit: false` without requiring Developer Mode.
  - Updated [`validateAccountMeta`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/packages/game-core/src/save.ts#L230-L254) (`AccountMetaSchema`) so untouched legacy profiles (`preferGreybox: true`, `preferGreyboxExplicit: undefined`) auto-migrate to `preferGreybox: false`, while explicit user choices (`preferGreyboxExplicit: true`, set in [`MenuModal.tsx`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/apps/game/src/ui/modals/MenuModal.tsx)) are preserved.
  - Verified with unit tests in [`tests/cloud-and-saves.test.ts`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/tests/cloud-and-saves.test.ts).
- **World NPC Live Toggle Fix**:
  - Updated [`WorldScene.ts`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/apps/game/src/world/WorldScene.ts) (`syncNpcs`) so toggling `preferGreybox` rebuilds `npcContainers` immediately alongside the player sprite and texture cache eviction.

---

## 2. Import Summary & Optimization Measurements

Measured directly from [`reports/v36b-full-available-import-report.json`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/reports/v36b-full-available-import-report.json) and [`reports/v36b-full-available-idempotent-report.json`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/reports/v36b-full-available-idempotent-report.json) (gitignored `assets/runtime/`, `0` empty files out of `508` WebPs):

| Metric | Value | Notes |
|---|---:|---|
| Muse baseline files scanned | **427** | Verified `427/427` SHA-256 unchanged |
| **Imported & active (`assets/production-pack.json`)** | **412** | `76` VN portraits, `18` VN BGs, `2` POV BGs, `18` Rizz, `298` Chibi |
| Newly encoded in this run / pilot skipped | **388 / 24** | Reused all 24 existing pilot derivatives idempotently |
| Pass 3 idempotent re-run | **0 / 412** | `0` re-encoded, `412` skipped idempotently |
| Rejected / duplicate conflicts / incomplete sequences | **0 / 0 / 0** | Complete-sequence gate in [`scripts/import-production-assets.mjs`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/scripts/import-production-assets.mjs) |
| **Unmatched extras preserved untouched** | **15** | `4` extra BGs, `1` extra portrait (`hsiabo/vn/studying.png`), `10` `chibi/master.png` sheets |
| Registry keys remaining on fallback (`missingKeysInScope`) | **738** | Out of `1,150` registry keys (`ui/title.webp`, `2` BGs, `102` chibi frames, `160` special anims, `24` iso props, `24` world maps, `118` memories, `307` CGs) |
| Total runtime WebP derivative files (`assets/runtime/`) | **508** | Desktop + separate scaled mobile variants for VN & BGs |
| Source master bytes (`412` imported) | **539,838,266 B** | ~`514.83 MiB` |
| Desktop WebP derivative bytes | **21,207,364 B** | **`96.07%`** source-to-desktop byte reduction |
| Mobile WebP derivative bytes | **13,667,116 B** | ~`13.03 MiB` (`1280×720` BGs + `512×768` portraits) |
| Est. full-pack decoded GPU RGBA (Desktop / Mobile) | **578,535,424 / 290,258,944 B** | ~`551.73 MiB` / ~`276.81 MiB` total corpus (bounded at runtime by `TextureCacheManager` LRU) |

---

## 3. Character-by-Character Visual Coverage

| Character | VN Portraits | Rizz (`6` frames) | Chibi SE | Chibi SW | Chibi NE | Chibi NW | Total Active | Deferred / Unproduced Gaps |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| **`hsiabo`** | **13 / 13** *(+1 extra `studying.png` unmatched)* | — | 10 *(4 idle + 6 walk)* | 10 | 10 | 10 | **53** | `9` special animations (`160` registry slots / `52` per [`SPECIAL_ANIMATION_CONTRACT.md`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/SPECIAL_ANIMATION_CONTRACT.md)) |
| **`qvb`** | **9 / 9** | **6 / 6** | 10 | 10 | 10 | 10 | **55** | None in VN / Rizz / standard Chibi |
| **`big_c`** | **9 / 9** | **6 / 6** | 10 | 10 | 10 | 10 | **55** | None in VN / Rizz / standard Chibi |
| **`big_a`** | **9 / 9** | **6 / 6** | 10 | 10 | 10 | 10 | **55** | None in VN / Rizz / standard Chibi |
| **`gia`** | **9 / 9** | — | 10 | 10 | 10 | 10 | **49** | None in VN / standard Chibi |
| **`jj`** | **9 / 9** | — | 10 | 10 | 10 | 10 | **49** | None in VN / standard Chibi |
| **`big_j`** | **9 / 9** | — | 10 | 10 | 10 | 4 *(idle only)* | **43** | `nw/walk_00..05` (`6` frames) |
| **`melody`** | **9 / 9** | — | 10 | 10 | 0 | 0 | **29** | `ne` (`10`) & `nw` (`10`) idle + walk (`20` frames) |
| **`npc_male_gray`** | — | — | 4 *(idle only)* | 0 | 0 | 0 | **4** | `se/walk` + `sw`/`ne`/`nw` (`36` frames) |
| **`npc_female_gray`** | — | — | 0 | 0 | 0 | 0 | **0** | All `40` standard frames unproduced |

---

## 4. Background & POV Mapping Report

All **14** Muse semantic naming differences were reconciled deterministically without modifying [`assets/asset-registry.json`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/assets/asset-registry.json) using [`config/muse-asset-aliases.json`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/config/muse-asset-aliases.json):

- **Direct Exact Matches (`6`)**: `backgrounds/vn/bedroom_morning.webp`, `backgrounds/vn/bedroom_night.webp`, `backgrounds/vn/classroom_morning.webp`, `backgrounds/vn/classroom_sunset.webp`, `backgrounds/pov/classroom_forward.webp`, `backgrounds/pov/classroom_target.webp`.
- **Reconciled Semantic Aliases (`14`)**:
  - `arcade.webp` → `backgrounds/vn/arcade_day.webp`
  - `cafe.webp` → `backgrounds/vn/cafe_day.webp`
  - `cafeteria.webp` → `backgrounds/vn/school_cafeteria_day.webp`
  - `cinema_lobby.webp` → `backgrounds/vn/cinema_lobby_day.webp`
  - `corridor.webp` → `backgrounds/vn/school_corridor_day.webp`
  - `dream.webp` → `backgrounds/vn/dream_environment_night.webp`
  - `japanese_riverside.webp` → `backgrounds/vn/japan_riverside_sunset.webp`
  - `japanese_train_station.webp` → `backgrounds/vn/japan_station_day.webp`
  - `library.webp` → `backgrounds/vn/school_library_day.webp`
  - `park.webp` → `backgrounds/vn/park_day.webp`
  - `restaurant.webp` → `backgrounds/vn/restaurant_day.webp`
  - `school_entrance.webp` → `backgrounds/vn/school_entrance_day.webp`
  - `vex_lab.webp` → `backgrounds/vn/vex_lab_day.webp`
  - `vex_venue.webp` → `backgrounds/vn/vex_venue_day.webp`
- **Preserved Unmatched Extra Muse BGs (`4`)**: `classroom_afternoon.webp`, `cinema_interior.webp`, `japanese_street.webp`, `shopping_mall.webp`.
- **Remaining Unproduced Registry Keys (`3`)**: `ui/title.webp` (`title_key_art` `NOT_STARTED`), `backgrounds/vn/amusement_park_day.webp`, `backgrounds/vn/mun_committee_day.webp`.

---

## 5. Visual Quality Fixes Applied

Visual inspection of the live screenshots caught and fixed three concrete rendering issues while preserving the v3.5 Sakura design system:
1. **Non-Speaker Ghosting Bleed-Through ([`global.css`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/apps/game/src/ui/styles/global.css#L1780-L1785))**: Changed `.vn-portrait-card.dimmed` from `opacity: 0.72` to `opacity: 1; filter: brightness(0.66) saturate(0.82);`, eliminating background desk/chalkboard transparency through dimmed sprites in `09_vn_two_character.png`, `10_vn_three_character.png`, and `m10_vn_landscape_844x390.png`.
2. **Mobile Landscape VN Head Clipping ([`global.css`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/apps/game/src/ui/styles/global.css#L1551-L1559))**: Added `min-height: 0` on `.vn-stage` and dedicated `@media (max-height: 540px)` portrait/textbox bounds (`L3450-3475`) so landscape mobile (`844×390`) portraits keep full head headroom without clipping or colliding with top controls.
3. **Circular Avatar Head Framing ([`VNOverlay.tsx`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/apps/game/src/ui/vn/VNOverlay.tsx#L296), [`PhoneOS.tsx`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/apps/game/src/ui/phone/PhoneOS.tsx#L233))**: Added `objectPosition: '50% 14%'` so waist-up `2:3` portraits center cleanly on faces in `14_phone_messaging.png` and `16_relationship_journal.png`.

---

## 6. Performance Comparison (`v3.6A` vs. `v3.6B` Pilot vs. `v3.6B` Visible Art)

Measured in headless Chrome (`--use-gl=angle --use-angle=swiftshader`, [`reports/v36b-visible-art-perf.json`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/reports/v36b-visible-art-perf.json) vs [`perf-v36a.json`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/tests/e2e/screenshots-v36a/perf-v36a.json) vs [`perf-v36b-pilot.json`](file:///Users/quentinchih/Documents/HSIABO_MASTER_HANDOFF_v3/tests/e2e/screenshots-v36b-pilot/perf-v36b-pilot.json)):

| Metric | v3.6A Greybox | v3.6B Pilot (`24` entries) | v3.6B Visible Art (`412` entries, default ON) |
|---|---:|---:|---:|
| `loadEventEndMs` | `1,005 ms` (`1280×720`) | `1,123 ms` (`1280×720`) | `1,152 ms` (`1440×900`) |
| `bedroom` Textures / Est. GPU Mem | `10` SVG (`0.462 MiB`) | `10` WebP (`2.500 MiB`) | `10` WebP (`2.50 MiB`), `181` hits / `0` evictions |
| `classroom` Textures / Est. GPU Mem | `10` SVG (`0.462 MiB`) | `10` WebP (`2.500 MiB`) | **`24` WebP (`6.00 MiB` — 12 live chibis)**, `609` hits / `20` evictions |
| JS Heap (`bedroom` / `classroom` / `mobile`) | `26.44 / 32.07 / 29.42 MB` | `28.89 / 34.69 / 27.86 MB` | `29.28 / 35.41 / 34.44 MB` |
| Scene Transition (`classroom`) | `17.0 ms` | `18.6 ms` | `4.9 ms` (`5.6 ms` mobile) |
| Landing Approved Portraits | `0 / 9` | `1 / 9` (with Dev toggle) | **`8 / 9` by default** (only `title_key_art` unproduced) |
| Runtime Errors (`console` / `page` / `HTTP>=400`) | `0 / 0 / 0` | `0 / 0 / 0` | **`0 / 0 / 0`** |

*Note on SwiftShader FPS*: At `1440×900` CPU software SwiftShader (`avgFrameMs`: `87.1 ms` bedroom, `80.87 ms` classroom, `91.42 ms` mobile `390×844`), rasterizing `1440×900` WebGL canvas is ~1.27× larger pixel area than `1280×720` plus 12 active Classroom chibis (`24` WebP textures, `6.0 MiB` VRAM, `0` failed texture loads).

---

## 7. Full Regression Suite Results (Verified After Final Edit)

- `Muse_Baseline_174` SHA-256 check (`SHA256SUMS.txt`): **PASS** (`427/427` OK, `0` failed).
- `python3 tools/validate_handoff.py`: **PASS** (`1,000` scenes, `1,150` placeholder keys, `1,150` SVGs, `0` errors).
- `pnpm run validate:content`: **PASS** (`1,000` scenes, `6,859` lines, `162` choices, `331` choiceOptions, `32` endings, `1,150` registry keys, `110` external flags covered, `0` errors).
- `pnpm run typecheck`: **PASS** (`4/4` TypeScript workspace projects exit `0`).
- `pnpm run build`: **PASS** (`1,150` greybox SVGs + `508` runtime WebPs in `apps/game/dist/assets/runtime`; `0` private/raw source files in `dist`).
- `pnpm run test`: **PASS** (Vitest **`8/8` test files, `47/47` tests** passed).
- `npx tsx scripts/run-balance-sim.ts`: **PASS** (`45` simulation runs across `30d`/`100d`/`365d` × `5` policies × `3` difficulties, `0` `invErr`, `0` `impBlk`).
- `pnpm run test:e2e`: **PASS** (`[E2E] ALL CHECKS PASSED CLEANLY!` across all `7` viewports `360×740`..`1920×1080` on `http://127.0.0.1:4173/`, `0` errors).

---

## 8. UI/UX & Art Review Screenshot Pack Locations

- **Standalone Folder**: `/Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6B/UI_UX_ART_REVIEW/`
  - Contact sheets: `CONTACT_SHEET_DESKTOP.png`, `CONTACT_SHEET_MOBILE.png`, `CONTACT_SHEET_CHARACTERS.png`, `CONTACT_SHEET_BEFORE_AFTER.png`
  - Individual captures: `desktop/` (`24` PNGs), `mobile/` (`11` PNGs across `390×844` & `844×390`), `characters/` (`11` PNGs), `before_after/` (`12` PNGs across `6` pairs)
  - Review docs: [`SCREENSHOT_INDEX.md`](file:///Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6B/UI_UX_ART_REVIEW/SCREENSHOT_INDEX.md), [`UI_UX_SELF_CRITIQUE.md`](file:///Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6B/UI_UX_ART_REVIEW/UI_UX_SELF_CRITIQUE.md)
- **Downloadable ZIP Package**: `/Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6B/HSIABO_UI_UX_ART_REVIEW.zip`
