# Project Sakura v3.5 — Game Experience Report

**Milestone:** `v3.5 — Project Sakura: Game Experience` (built on v3.4 checkpoint `571b235`, preserving v3.3 balance/mechanics at `7e75ab3`)
**Scope:** Cohesive Japanese Visual Novel × Cozy School-Life RPG presentation overhaul across VN, World HUD, Student Planner, Character Bond Journal, Collection Journal & 20-Cubby Shelf, Illustrated Region Maps, Hsiabo Phone OS, 5 Minigames, Save/Load & Wallet, Production Branding Slots, and reconciled Asset Gap Manifest.

---

## 1. Deliverables & Artifact Index

| Deliverable | Path |
| --- | --- |
| Game Experience Implementation | [`apps/game/src/`](apps/game/src/) (Phases A–D across VN, HUD, Calendar, Social, Items, Map, Phone OS, Minigames, Menu, Wallet, `BrandSlot`) |
| v3.4 Before-Baseline Screenshots & Perf | [`tests/e2e/screenshots-v34-baseline/`](tests/e2e/screenshots-v34-baseline/) ([`perf-after.json`](tests/e2e/screenshots-v34-baseline/perf-after.json)) |
| v3.5 After Screenshots (36 captures) | [`tests/e2e/screenshots-v35/`](tests/e2e/screenshots-v35/) |
| Visual Contact Sheet | [`tests/e2e/screenshots-v35/CONTACT_SHEET.md`](tests/e2e/screenshots-v35/CONTACT_SHEET.md) |
| v3.5 Comparable Performance Data | [`tests/e2e/screenshots-v35/perf-v35.json`](tests/e2e/screenshots-v35/perf-v35.json) |
| Experience Helper Unit Tests | [`tests/sakura-experience-v35.test.ts`](tests/sakura-experience-v35.test.ts) |
| E2E & Visual Capture Scripts | [`tests/e2e/run-e2e.mjs`](tests/e2e/run-e2e.mjs), [`tests/e2e/capture-v35-experience.mjs`](tests/e2e/capture-v35-experience.mjs) |
| Reconciled Asset Gap Manifest (v1.1.0) | [`UI_ASSET_GAP_MANIFEST.json`](UI_ASSET_GAP_MANIFEST.json) |
| Updated Design System Spec (Section 7) | [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) |
| Updated Build Status | [`BUILD_STATUS.md`](BUILD_STATUS.md) |

---

## 2. Phase Implementation Summary

### Phase A — Core Presentation (VN & World HUD)
- **Visual Novel (`apps/game/src/ui/vn/VNOverlay.tsx`, `apps/game/src/ui/styles/global.css`)**:
  - Coordinated daytime Warm Ivory / Sakura Pink (`.vn-tone-light`) and nighttime Midnight Plum / Dream Lavender (`.vn-tone-dark`) tones driven by `resolvePresentationTheme`.
  - Deterministic horizontal portrait anchoring via `getVnPortraitAnchorLeft`: 1 character (`50%`), 2 characters (`32%` / `68%`), 3 characters and 4+ cast dynamic 3-slot rotation (`20%` / `50%` / `80%`), speaker emphasis vs subtle non-speaker dimming, and no expression-dependent scale drift.
  - Responsive typography (`clamp(19px, 1.3vw, 24px)` desktop, `clamp(16px, 4.1vw, 19px)` mobile), distinct italic `--font-serif` narrator presentation, character-accented speaker nameplate, `110ms` input debounce (reveals current line cleanly without duplicate skip), hidden expression debug badges in normal player mode (`developerMode` only), read-only history drawer (`vn-history-modal`), choices, auto/skip safety gates, and ending/gallery CG stage (`vn-cg-layer`).
- **World HUD (`apps/game/src/ui/GameHud.tsx`, `apps/game/src/ui/styles/themes.css`)**:
  - Collapsed secondary Autopilot configuration behind `autopilot-config-toggle` while keeping Manual/Autopilot switch, start/stop controls, and Autopilot warnings immediately visible.
  - Added atmospheric time-of-day radial sky gradients around the room canvas while keeping the persistent Phaser world mounted without remounts.

### Phase B — Student Life
- **Student Planner (`apps/game/src/ui/calendar/CalendarView.tsx`, `apps/game/src/ui/hudLocalization.ts`)**: Paper-ruled daily timeline rows with localized categories (`localizeCalendarKind`), completion stamps (`.planner-stamp`), spoiler-guarded deadline reminders (`isSpoilerCalendarEvent`), plus 7-day week and 28-day month views.
- **Character Bond Journal (`apps/game/src/ui/modals/SocialModal.tsx`)**: Split NPC journal spread (`--char-*` bookmark list + ivory dossier with portrait mount, localized stage stamp, real `ownedMemoryIds` shared memories, known interaction counts, and collapsible secondary stats via `bond-stats-toggle`), kept separate from the `本地社群預覽` tab.
- **Collection Journal & Memory Shelf (`apps/game/src/ui/modals/ItemsModal.tsx`)**: Photo-framed unlocked items paired with zero-spoiler locked silhouettes across the 70-item catalog, integrated with the 20-cubby wooden bedroom shelf board (`memory-shelf-board`).
- **Illustrated Region Maps (`apps/game/src/ui/modals/MapModal.tsx`)**: Regional tabs (`居家區`, `校園生活圈`, `台北街區與競技會場`, `日本區域`), optional `ui/maps/region_*.webp` illustration mounts, handcrafted SVG corridors/hotspots with travel duration and NPC presence dots, plus accessible quick-travel buttons.

### Phase C — Interactive Systems
- **Hsiabo Phone OS (`apps/game/src/ui/phone/PhoneOS.tsx`)**: Physical smartphone bezel, earpiece & status bar with energy telemetry, time-of-day wallpapers, live Next-Event calendar widget (`phone-calendar-widget`), 12 pastel app tiles, character avatars & `D{day} HH:MM` message timestamps, embedded `student-notebook` calendar, and persistent home/desktop footer nav.
- **Five Themed Minigames**: Exam paper (`VocabQuizModal.tsx`), literature book spread (`AnnotationModal.tsx`), VEX telemetry workbench with live initial blueprint canvas (`VexArenaMinigame.tsx`), classroom reaction POV stage (`RizzMinigame.tsx`), and fictional launcher window (`HsrPcModal.tsx`), preserving 100% of v3.3 scoring, timing, difficulty, and energy rules.
- **Save/Load & Wallet (`apps/game/src/ui/modals/MenuModal.tsx`, `apps/game/src/ui/modals/WalletModal.tsx`)**: 10-slot cards displaying timeline name, active badge, Day & `HH:MM`, localized map name, difficulty, last saved timestamp, inline rename, and nested `SakuraConfirmDialog` delete protection; Wallet cash pouch, simulated parent allowance card, and ruled passbook ledger.

### Phase D — Production Branding Slots, Manifest Reconciliation & QA
- **`BrandSlot` (`apps/game/src/ui/components/BrandSlot.tsx`)**: Integrated non-blocking branding slots for `ui/brand/logo_primary.png`, `icon_h.png`, `splash_school_bg.webp`, `title_desk_bg.webp`, `title_desk_fg.png`, `falling_petals_sheet.png`, `loading_illustration.webp`, and `loading_spinner_sheet.png` across [`App.tsx`](apps/game/src/App.tsx), [`LandingPage.tsx`](apps/game/src/ui/LandingPage.tsx), and [`InviteAndMenu.tsx`](apps/game/src/ui/InviteAndMenu.tsx) without mutating `assets/asset-registry.json` or logging missing-asset errors.
- **`UI_ASSET_GAP_MANIFEST.json` v1.1.0**: Updated with explicit `anchor` coordinates and `queueCategory` (`muse_branding_queue` vs `gap_request`), confirmed zero overlap against the 1,150 keys in `assets/asset-registry.json`.

---

## 3. Comparable Performance Comparison (v3.4 Baseline vs. v3.5)

Measured under equivalent headless Chrome (`--use-gl=angle --use-angle=swiftshader`) preview conditions on `http://127.0.0.1:4173` (`tests/e2e/screenshots-v34-baseline/perf-after.json` vs. `tests/e2e/screenshots-v35/perf-v35.json`):

| Metric / Sample | v3.4 Baseline | v3.5 Experience | Notes |
| --- | --- | --- | --- |
| `bedroom_390x844` Avg / P95 Frame | 16.67 ms / 16.80 ms (60.0 FPS) | 16.59 ms / 16.70 ms (60.3 FPS) | Within normal run-to-run jitter; 26.68 MB heap vs 25.93 MB |
| `bedroom_1280x720` Avg / P95 Frame | 21.66 ms / 33.40 ms (46.2 FPS) | 22.91 ms / 33.40 ms (43.7 FPS) | Within normal jitter; 27.49 MB heap vs 27.80 MB |
| `classroom_1280x720` Avg / P95 Frame | 24.44 ms / 33.40 ms (40.9 FPS) | 22.24 ms / 33.40 ms (45.0 FPS) | Lower heap (30.26 MB vs 34.74 MB) |
| Initial `loadEventEndMs` | 1,034 ms | 1,059 ms | Single-bundle Vite build |
| Phaser Texture Count | 4 | 4 | Zero texture bloat |
| Phaser Remounts Across Modals/Camera/Maps | 0 | 0 | Single `instanceId` preserved |
| Console / Page / HTTP >= 400 / External Reqs | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 | Offline-safe |

---

## 4. Automated Regression & Validation Results

Executed sequentially against final v3.5 sources (`apps/game/dist` rebuilt before Playwright runs):
- `python3 tools/validate_handoff.py`: **PASS** (`1000` scenes, `1150` registry keys, `1150` SVGs, `221` calendar events, `196` words, `567` questions, `70` memories, `24` mapTemplates, `0` errors).
- `pnpm run validate:content`: **PASS** (`1000` scenes, `6859` lines, `162` choices, `331` choiceOptions, `32` endings, `1150` registryKeys, `110` externalFlagsCovered, `0` errors).
- `pnpm run typecheck`: **PASS** (`4/4` TypeScript workspace projects exit `0`).
- `pnpm run build`: **PASS** (`apps/game/dist` built cleanly).
- `pnpm run test`: **PASS** (`7/7` test files, `38/38` tests passed including [`tests/sakura-experience-v35.test.ts`](tests/sakura-experience-v35.test.ts)).
- `npx tsx scripts/run-balance-sim.ts`: **PASS** (`45` deterministic engine runs across 30d/100d/365d × 5 policies × 3 difficulties, `0` `impBlk`, `0` `invErr`). *(Verified prior to final UI/CSS-only polish edits; `packages/game-core` and `src/content` were unchanged after.)*
- `pnpm run test:e2e`: **PASS** (all 10 sections cleanly across 7 viewports `1920x1080`, `1440x900`, `1280x720`, `1024x768`, `844x390`, `390x844`, `360x740`, 0 horizontal overflow, 0 remounts, 0 runtime errors).
- `node tests/e2e/capture-v35-experience.mjs`: **PASS** (captured 36 screenshots + [`CONTACT_SHEET.md`](tests/e2e/screenshots-v35/CONTACT_SHEET.md) + [`perf-v35.json`](tests/e2e/screenshots-v35/perf-v35.json)).

---

## 5. Manual Visual Inspection & Fixes Caught

Screenshots across desktop (`1280x720`) and mobile (`390x844`, `844x390`) were inspected directly via `read_file`. Visual inspection and Playwright pointer hit-testing identified six real issues that were fixed and re-verified on re-captured screenshots:
1. **Rizz Classroom POV Pointer Interception (`RizzMinigame.tsx`, `global.css`)**: Added `position: relative; overflow: hidden` to `.mg-rizz-stage` and `pointerEvents: 'none'` on the background POV `<img>` so it no longer escaped `.mg-rizz-stage` to block clicks on `rizz-start-btn`.
2. **Overlay Toast Overlap (`global.css`)**: Relocated `.toast-stack.toast-lane-overlay` from bottom (`18px`) to top (`14px`) so notifications float cleanly above modals and never clip the bottom edge of `.vn-textbox` (verified on `vn_day_1280x720.png`).
3. **Student Notebook Tab Contrast & Reminder Localization (`global.css`, `hudLocalization.ts`)**: Styled `[data-theme-family="student-notebook"] .seg-tabs` with warm sand surface + high-contrast ink tabs and localized `'Review upcoming deadlines'` / `'The Boys group outing offer'` (verified on `planner_1280x720.png`).
4. **Phone OS Thread Label Truncation & Member IDs (`PhoneOS.tsx`)**: Replaced `th.title.split(' ')[0]` (which truncated `Big C` / `Big A` / `Big J` to `Big`) with character display names, and mapped internal `bro_01..bro_08` IDs in the Boys group header to display names (verified on `phone_chat_1280x720.png`).
5. **Wallet Passbook Ruled-Line Alignment (`global.css`)**: Scoped horizontal ledger lines to `.wallet-ledger-list` so they no longer strike through `零用金存摺明細` in the card header (verified on `wallet_1280x720.png`).
6. **VEX Workbench Initial Canvas (`VexArenaMinigame.tsx`)**: Extracted `drawVexArena(ctx, st)` so the field grid, autonomous divider, scoring zone, rings, and robots render immediately on modal mount (verified on `mg_vex_1280x720.png`).

---

## 6. Known Limitations & Deferred Dependencies

- **Art Direction Ownership**: All layout, palette, and component treatments remain subject to owner review; final visual art direction has not been declared approved on the owner's behalf.
- **Muse Asset & Audio Dependencies**: All characters, world props, 22 backgrounds, 70 memory icons, and 307 CG slots continue to run through `AssetResolver` greybox SVG placeholders until Muse delivers approved artwork (`UI_ASSET_GAP_MANIFEST.json` v1.1.0 tracks the `muse_branding_queue` and `gap_request` items). Production audio remains deferred to v3.6.
- **Unchanged Gameplay Scope**: Zero balance changes, zero new narrative/endings/characters, and no live backend, OAuth, or desktop packaging in this milestone.
