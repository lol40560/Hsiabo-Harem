# Project Sakura — Current UI & Rendering Architecture Audit (v3.3 Baseline)

**Baseline Git Checkpoint**: `7e75ab3`  
**Audit Date**: 2026-12-15  
**Baseline Artifacts**: `tests/e2e/screenshots-v33-baseline/` & `tests/e2e/screenshots-v33-baseline/perf-baseline.json`

---

## 1. Current Architecture Inventory

### React + Zustand Layer (`apps/game/src/`)
- **Entry & Root (`App.tsx`)**: Routes between `LandingPage` (`/`), `InviteAndMenu` (`/play` invite/title), and `GameShell` (`/play` active world). Mounts global `.toast-stack`.
- **World Shell (`GameShell.tsx`)**: Renders `<WorldCanvasHost />` persistently alongside `<GameHud />`, `<RightToolbar />`, `<ModalHost />`, and `<VNOverlay />`.
- **HUD (`GameHud.tsx`)**: Renders top-left Date/Clock/Next-Event pill, top-right Energy/Rizz/Cash pill, bottom-left mobile D-pad + Autopilot panel, and bottom-right mixed-event/interact/location pills.
- **Navigation Dock (`RightToolbar.tsx`)**: Renders 7 fixed buttons (`map`, `phone`, `social`, `items`, `calendar`, `wallet`, `menu`) plus collapse toggle on the right edge.
- **Modal Host (`ModalHost.tsx`)**: Single centered backdrop excluding `--rail-width`; handles `Escape` key and switches between 16 modal IDs.
- **Styling (`tokens.css`, `global.css`)**: Single dark-purple `#292638` palette with `--surface-ivory` and `--accent-sakura`/`--accent-sky`/`--accent-lavender` accents.

### Phaser 3 Isometric Layer (`apps/game/src/world/`)
- **`WorldCanvasHost.tsx`**: Mounts a single `Phaser.Game` (`Phaser.Scale.RESIZE`, `antialias: true`) inside `.world-canvas-host` and keeps it alive across React modal transitions.
- **`WorldScene.ts`**: 2.5D isometric tile grid (`isoToScreen` `(col - row) * 32`, `(col + row) * 16`), 24 maps from `mapCatalog.ts`, BFS grid pathfinding (`pathfinding.ts`), schematic procedural furniture (`isoFurniture.ts`) with AssetResolver swap support, NPC schedule sync, and player walk/idle frame cycling.

---

## 2. Verified Visual, Architectural & Usability Findings

### 2.1 Styling & Design System Gaps
1. **Undefined CSS Variables & Classes**: `InviteAndMenu.tsx` references `var(--font-display)`, `var(--accent-gold)`, `.input-light`, and `.btn-light`, none of which are defined in `tokens.css` or `global.css`, causing silent fallbacks.
2. **Uniform SaaS/Dark-Purple Aesthetic**: Every modal (`CalendarView`, `SocialModal`, `ItemsModal`, `MapModal`, `WalletModal`, `MenuModal`) shares identical dark-plum `#2b273c` panels and generic pill badges (`badge`), losing visual identity across academic notebook, memories journal, and school-life HUD contexts.
3. **No Time-of-Day Presentation Themes**: Regardless of virtual time (07:00 morning vs. 22:00 night), the React HUD and Phaser canvas void (`#1b1828`) remain dark midnight plum.

### 2.2 Overlay, Focus & Toast Bugs
1. **Toast Occlusion Bug (Confirmed in `calendar_1280x720.png` & `bedroom_360x740.png`)**: `.toast-stack` is fixed at `top: 66px; right: calc(var(--rail-width) + 18px)` (`z-index: 95`), which directly covers the modal close button (`✕ 關閉 (Esc)`) on desktop and overlaps top HUD vitals on narrow mobile (`360×740`).
2. **Missing Focus Trap & Restoration**: `ModalHost.tsx` sets `role="dialog"` and `aria-modal="true"`, but does not trap `Tab` focus inside the modal or restore focus cleanly on close.
3. **Native `window.prompt` & Inline Delete Confirm**: `MenuModal` uses `window.prompt` for renaming and inline state without a unified accessible confirmation overlay.

### 2.3 HUD Information Hierarchy & Spoiler/Localization Leaks
1. **Primary vs. Secondary Hierarchy**: Location (`Hsiabo 的房間`) is relegated to the bottom-right corner while secondary stats (`Rizz`, `NT$`, `整理思緒`) crowd the top-right bar.
2. **Internal Identifiers Exposed**:
   - Next-event chip shows raw English internal titles (`School arrival`, `math`, `D1 Volume control`).
   - Calendar rows expose internal category chips (`story`, `class`).
   - Travel notifications emit raw map IDs (`移動至 classroom（交通耗時 15 分鐘）`).
3. **Missing Remaining Time & Spoiler Guard**: Next-event chip displays `Day X HH:MM` without remaining virtual time (`40 分鐘後`) and does not filter out unrevealed story/opportunity events.

### 2.4 Mobile Portrait (`390×844`, `360×740`) & Landscape (`844×390`) Failures
1. **Cramped Portrait World (`bedroom_390x844.png`, `bedroom_360x740.png`)**:
   - Desktop right toolbar (`60px`) stays on the right edge, squeezing the viewport horizontally.
   - Top HUD wraps into 3 tall stacked pills; bottom stacks D-pad + Autopilot card + `[E]` button + Location pill. Only ~30% of vertical screen height remains clear for the isometric room, and `bedroom` uses `fixed` overview zoom, shrinking the room to a small island.
2. **Sub-44px Touch Targets**: `.mobile-dpad` buttons are `38×38px` (`<=768px`) and shrink to **`32×32px`** (`<=640px`), below the ~44 CSS px touch accessibility target.
3. **Landscape Clipping (`bedroom_844x390.png`)**: Right toolbar items (`錢包`, `選單`, `收合`) overflow off the bottom of the 390px-tall screen because `.right-toolbar` lacks scroll containment/compact landscape sizing, and top-left HUD overlaps the room corner.
4. **Phone OS on Mobile (`phone_390x844.png`)**: Renders inside a miniature phone bezel next to the 60px right rail instead of using a full-screen mobile phone presentation.

### 2.5 Phaser Camera & World Presentation Gaps
1. **Zoom Locked on `fixed` Maps**: Mouse wheel zoom only checks `if (map?.camera === 'follow')`, preventing inspection zoom on 17 of 24 maps (including `bedroom` and `classroom`), and there are no UI zoom or follow/overview toggle controls.
2. **No Mobile Portrait Follow Framing**: On narrow portrait screens, `fixed` maps zoom out aggressively (`0.36–0.65`) instead of following Hsiabo comfortably.
3. **Redundant Nameplate**: Phaser renders a dark `Hsiabo` nameplate pill directly above a placeholder sprite that already displays `Hsiabo`.
4. **Missing Foreground Occlusion Fade**: Tall props (bookshelves, cabinets) sit at `footY + 6`, and when Hsiabo stands behind them (`playerContainer.depth < prop.depth`), the prop remains 100% opaque with no occlusion fade.
5. **Static Lighting**: World background and window beams ignore virtual clock time of day.

---

## 3. Baseline Performance Metrics (v3.3 `7e75ab3`)

Measured in headless Chrome (`SwiftShader` WebGL) via `tests/e2e/capture-sakura-audit.mjs`:

| Sample | Load / DCL (ms) | Avg Frame (ms) | P95 Frame (ms) | Est. FPS | JS Heap Used | Phaser Asset Textures |
|---|---:|---:|---:|---:|---:|---:|
| `bedroom_390x844` | 4,455 / 4,519 | 16.67 | 16.80 | 60.0 | 28.11 MB | 4 |
| `bedroom_1280x720` | 4,455 / 4,519 | 18.33 | 33.40 | 54.5 | 29.15 MB | 4 |
| `classroom_1280x720` | 4,455 / 4,519 | 20.83 | 33.40 | 48.0 | 30.43 MB | 4 |

- Console Errors: `0`
- Page Errors: `0`
- Failed HTTP Responses (`>= 400`): `0`
- External Network Requests: `0`
