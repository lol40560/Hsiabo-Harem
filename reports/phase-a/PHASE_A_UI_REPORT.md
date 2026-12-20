# Project Sakura III — Phase A Implementation Report

**Branch**: `feat/sakura-iii-phase-a`  
**Scope**: Asset-Independent UI Revamp, Shared State Stabilization & Early Canonical Export  
**Phase Boundary**: Phase A Complete (stopped prior to art-dependent Phase B features)

---

## 1. Executive Summary

Phase A delivered the full asset-independent stabilization and Galgame-grade redesign across all prioritized surfaces without modifying canonical story content (`src/content/**`) or balance parameters (`config/gameplay.json`):

1. **Early Canonical Narrative Export**: Generated deterministic narrative handoff package at `~/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/SAKURA_III_CANON_EXPORT/SAKURA_III_CANON_EXPORT_20261216_b1d3095.zip` (SHA256 `85d7a0746a26fbb7a9583e0344ac5f1a82d2ef7ae2bb434bae67cb6807f4ccbb`, 91 files, verified `unzip -t`, `pnpm run validate:content` PASS with 1,000 scenes / 6,859 lines / 32 endings). Note: `python3 tools/validate_content.py` lacked `jsonschema` in local Python and is recorded in `BASELINE.md`.
2. **Shared State Bug Fixes (B2–B6, B9–B14)** & **Device Access Policy (`packages/game-core/src/deviceAccess.ts`)**:
   - **Home (`bedroom`)**: Both Phone OS and `SakuraDesk OS` desktop enabled.
   - **School Ordinary Maps**: Ordinary phone locked cleanly to a contextual screen with next-class glance card & one-click `CampusBook OS` laptop handoff (`classInSession` context, hiding home-only games/rest).
   - **VEX (`vex_lab`, `vex_venue`)**: Both Phone OS and Laptop allowed.
   - **MUN (`mun_venue`)**: Explicitly tagged `policyStatus: 'unresolved_canonical'` pending canonical decision from ChatGPT (never invented).
3. **Sakura III Material System** (`apps/game/src/ui/styles/sakura-iii-materials.css`, `tokens.css`, `themes.css`):
   - Distinct tactile materials: `phone-os` (dark smoked glass), `diary-paper` (warm ivory stitched Techo stationery), `computer-os` (`SakuraDesk OS` & `CampusBook OS`), and `galgame-stage` (crisp translucent visual-novel cards).
   - Fixed `[data-theme-family='student-notebook']` dark-on-dark `.sakura-tabs` contrast regression.
   - Added `UI_ASSET_SLOT_MANIFEST.json` tracking procedural CSS/SVG fallbacks ready for Phase B Muse UI/CG replacement.
4. **Redesigned Core Surfaces**:
   - **Phone OS (`PhoneOS.tsx`)**: Frameless single-chassis presentation (`s3-phone-modal-host`), Dynamic Island + live unread notifications banner + 4-icon glass dock + school lockout state + landscape 2-column grid.
   - **Shared Messages Client (`MessagesClient.tsx`)**: Unified across Phone OS (list -> chat) and Computer OS (split-pane inbox + chat), synced via `markMessageThreadRead` (`lastReadMinute` + `unreadCount: 0`).
   - **Contacts & Full-Height Character Profiles (`ContactsProfileHub.tsx`, `SocialModal.tsx`)**: Full-height unclipped VN portrait showcase, qualitative bond tier (raw numbers hidden outside Developer Mode), schedule windows, unlocked memories & replayable scenes, outing booking drawer.
   - **Personal School Diary Calendar (`CalendarView.tsx`)**: Warm ivory stitched two-page spread with Day/Week/Month/Agenda views, fixed 4-week Mon–Sun grid (`D1..D28`), mutually exclusive rubber stamps (`已完成` / `未參與` / `今天截止`), B3-guarded `前往上課`, tucked-away `時間快轉` toggle, and pure read-only browsing (0 clock mutation).
   - **Shared Fictional Computer OS (`ComputerOS.tsx`, `OsWindow.tsx`)**: `SakuraDesk OS` (Home) and `CampusBook OS` (School Laptop) with bounded draggable/minimizable/maximizable/closable windows, taskbar dock, and compact mobile `< 900px` full-pane fallback.
5. **Secondary Scope**:
   - **Portrait Character Selection (`CharacterSelectOverlay.tsx`)**: Full-stage blurred location backdrop (`resolveMapBackgroundKey`), full-height live location cast portraits (`neutral.png`), floating bio & current activity card, quick dock switcher, triggered via HUD `場內人物` or hotkey `T`.
   - **VN Quick Controls & Mode Alignment (`VNOverlay.tsx`, `SakuraIIVNPrototype.tsx`)**: Added compact `快存`/`快讀` controls in `.s2-unified-rail`, cleared transient UI state on new scene transitions (`B12`), fixed `backlogHistory` `useMemo` ordering before early returns (`React #300`).
   - **Settings, Academic Copy & Wallet (`MenuModal.tsx`, `AnnotationModal.tsx`, `VocabQuizModal.tsx`, `WalletModal.tsx`)**: Grouped Galgame Settings with honest `語音系統：將於配音資源完成後開放` status, explicit `English Literature · 文學標註` vs `English · 英文單字` distinction, and Home Desktop game launch routing.

---

## 2. Before vs. After Architecture Comparison

| Area | Baseline Before (`4173`) | Phase A Redesign (`feat/sakura-iii-phase-a`) |
|---|---|---|
| **Phone OS Outer Chrome** | Double nested `modal-header` + `.phone-frame` border crowding viewport | Single frameless chassis (`phone_overlay`), crisp status strip, Dynamic Island & 4-icon dock |
| **School Device Rules** | Allowed full Phone everywhere | `evaluateDeviceAccess`: restricts ordinary school phone use + direct switch to `CampusBook OS` Laptop; explicit `unresolved_canonical` for `mun_venue` |
| **Messages & Unread** | Phone-only flat drawer; read state leaked across transitions | Shared `MessagesClient` across Phone & Desktop/Laptop synced to `gameState.messages.threads` |
| **Contacts / Profile** | Cramped top-cropped thumbnail & raw stat clutter | Full-height unclipped VN portrait + qualitative bond narrative + memories + booking drawer |
| **Calendar** | Generic pill-filled ledger list | Tactile ivory Techo two-page Diary (Day/Week/Month/Agenda) with mutually exclusive stamps |
| **Computer OS** | Missing dedicated Desktop/Laptop OS | Shared windowed OS (`SakuraDesk OS` Home / `CampusBook OS` School) with bounded drag/min/max/close |
| **World Character Selection** | Proximity button only | Dedicated `CharacterSelectOverlay` showcasing all on-map characters with full-height portraits |
| **Settings Voice & Contrast** | Dark-on-dark `.sakura-tab` contrast bug + ungrouped settings + white `select` mix | Grouped dark cards, crisp tabs, uniform inputs, honest `尚未實裝` voice status |

---

## 3. Verification Summary

- `pnpm run validate:content`: **PASS** (1,000 scenes, 6,859 lines, 32 endings, 0 errors).
- `pnpm run typecheck && pnpm run build`: **PASS** across all workspace packages and `apps/game` production Vite bundle.
- `pnpm run test` (`vitest run`): **10 / 10 files, 60 / 60 tests PASS** (including all 8 tests in `tests/sakura-iii-phase-a.test.ts`).
- `tests/e2e/run-e2e.mjs` (temporary preview on port `4175`): **ALL CHECKS PASSED cleanly** (Steps 1–10 including Home Phone -> School Restriction -> CampusBook Laptop -> Reload persistence -> Dev QA).
- `scripts/verify-sakura-iii-phase-a.mjs`: **PASS** across `1440x900`, `1280x720`, `390x844`, `360x740`, `844x390` — `0` console errors, `0` page errors, `0` external network requests, `0` horizontal overflow, `0` unintended Phaser canvas remounts, `.webm` walkthrough captured, side-by-side `contact-sheet.png` inspected via `read_file`.

---

## 4. Deferred to Phase B (Intentionally Excluded in Phase A)

- Final 4 illustrated regional maps (`school_campus`, `city_life`, `vex_venue`, `japan`)
- Scrollable Home bedroom & Classroom 2.5D/panoramic illustrations
- Seated classroom POV artwork & environmental sprite compositing
- New title key art, animated OP, and event CGs
- Narrative script expansions & `config/gameplay.json` parameter tuning (waiting on ChatGPT / Muse Phase B handoff)
