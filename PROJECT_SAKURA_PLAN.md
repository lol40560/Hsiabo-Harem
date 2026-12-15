# Project Sakura — Production UI/UX Overhaul Master Plan

## Overview
**Project Sakura** transforms *Hsiabo's Harem* from a functional greybox web application into a cohesive Japanese school-life Galgame × Cozy Life Simulator × Student Notebook × Comedy RPG while preserving 100% of the v3.3 simulation engine, 1,000-scene narrative database, 32 endings, 7 main routes, Autopilot 2.0, progression balance, save migrations, and Asset Resolver contracts.

---

## Core Design Direction
- **Identity**: Japanese school-life Galgame × Cozy Life Simulator × Student Notebook × Comedy RPG.
- **Official Palette**:
  - Sakura Pink `#E5A9BD`
  - Midnight Plum `#292638`
  - Warm Ivory `#FFF7EC`
  - School Sky `#9DBCD8`
  - Dream Lavender `#B5A3D1`
  - Hsiabo Yellow `#E8C65B`
- **Four Visual Theme Families**:
  1. `school-life` — World HUD, Game Dock, Region Maps, Interaction, Wallet, System Menu.
  2. `visual-novel` — Galgame dialogue stage, portraits, choices, CG & dream presentation.
  3. `student-notebook` — Student Planner (Calendar), Vocabulary, Annotation, VEX study/prep.
  4. `memories` — Character Bond Journal (Social), Collection Journal (Items & Shelf), Gallery, Sleep Report.
- **Time-of-Day Presentation Themes**:
  - Visual-only presentation shifts tied to the existing virtual clock (`morning`, `afternoon`, `dusk`, `night`) with player settings: `follow_time`, `light`, `dark`. Zero fake weather or calendar mutation.

---

## Milestone 1: v3.4 — Project Sakura Foundation (Current Scope)
Goal: Build the production UI foundation, visual composition, responsive game shells, overlay discipline, and camera/world lighting without altering gameplay rules or implementing v3.5 screen-by-screen rewrites.

### Deliverables & Architecture
1. **UI & Rendering Architecture Audit (`UI_AUDIT.md`)** + **v3.3 Baseline Screenshots & Perf Metrics**.
2. **Unified Game Design System (`DESIGN_SYSTEM.md`, `tokens.css`, `themes.css`, `themeResolver.ts`, `sakura/*` primitives)**:
   - Semantic tokens for surface, text, accent, border, focus, disabled, status, 8 character accents, and time-of-day themes.
   - Four distinct theme family CSS scopes (`[data-theme-family="..."]`).
   - Accessible reusable primitives: `SakuraButton`, `SakuraSurface`, `SakuraMeter`, `SakuraBadge`, `SakuraTabs`, `SakuraConfirmDialog`.
   - Zero external font/asset requests; crisp CJK/English/Japanese/tabular numeric typography stack.
3. **Time-of-Day Presentation Settings (`@hsiabo/game-core` + `App.tsx` + `MenuModal.tsx`)**:
   - Backward-compatible `presentationThemeMode: 'follow_time' | 'light' | 'dark'` in `AccountMeta['settings']`.
4. **Coordinated Overlay, Modal & Toast Architecture (`ModalHost.tsx`, `App.tsx`)**:
   - Single persistent Phaser canvas (never remounted).
   - Layout categories: `gameplay_panel` (centered in playable area), `system_dialog` (centered in full viewport), `phone_overlay` (frame on desktop, full-screen on mobile), `visual-novel` full-screen, mobile bottom/full-height sheets.
   - Keyboard focus trap & restoration, Escape precedence (nested confirmation dialog closes before parent modal), scroll containment (`overscroll-behavior: contain`), non-occluding toast lane (never covers close buttons or modal headers).
5. **Desktop HUD & Right-Side Game Dock (`GameHud.tsx`, `RightToolbar.tsx`, `hudLocalization.ts`)**:
   - Primary HUD: Virtual time, localized current location, Energy meter, localized Next Event with real start time & remaining virtual time (with strict spoiler guard).
   - Secondary HUD: Date, Semester, Rizz, Money, Manual/Autopilot state.
   - Right vertical Game Dock preserving all 7 entries (`地圖`, `手機`, `社交`, `物品`, `行事曆`, `錢包`, `選單`) + collapse toggle.
6. **Camera Follow, Overview, Zoom & World Lighting (`WorldScene.ts`)**:
   - `auto` / `follow` / `overview` camera modes with map bounds, dock-aware framing offsets, wheel + HUD zoom controls, and mobile portrait default follow framing.
   - Foreground prop occlusion fade, cleaner single-label NPC presentation (hiding redundant `Hsiabo` nameplate in normal play), proximity interaction highlight, and time-of-day world sky/backdrop & sunbeam lighting.
7. **Dedicated Mobile Game Shell (`useViewportProfile.ts`, `RESPONSIVE_LAYOUT.md`)**:
   - Mobile portrait (`360×740`, `390×844`): spacious unobstructed world center, compact floating top HUD with expandable details/Autopilot drawer, bottom 7-item navigation dock, floating `>=44px` touch D-pad + context interaction CTA + camera toggle, full-screen Phone OS, bottom/full-height sheets.
   - Mobile landscape (`844×390`): ultra-compact top bar + slim right icon dock + `>=44px` touch controls.
8. **Gap-Only UI Asset Request Manifest (`UI_ASSET_GAP_MANIFEST.json`)**:
   - Audits existing 1,150-key registry and specifies only true UI/branding gaps with exact dimensions, alpha, 9-slice, safe area, format, fallback, and provenance metadata.
9. **QA & Git Checkpoint**:
   - Full Vitest, `validate_handoff.py`, `validate:content`, `run-balance-sim.ts`, expanded 7-viewport Playwright E2E, before/after performance comparison, and manual visual screenshot inspection before commit.

---

## Milestone 2: v3.5 — Project Sakura Game Experience (Next Milestone — Not Yet Started)
To be implemented only after v3.4 is tested, visually reviewed, and committed:
1. **VN Production Presentation**: Larger waist-up portrait framing, dynamic 3-slot spacing & speaker focus, expression crossfades, nameplate ribbon, refined choice cards, CG presentation, backlog & control bar polish, 22–26px desktop / 16–20px mobile dialogue typography.
2. **Calendar — Student Planner**: Notebook paper tabs, timeline ruler, task progress bars, deadline stamps, localized event names, and anti-spoiler filtering.
3. **Map — Illustrated Region Maps**: Illustrated region canvases (Home, Campus, Taipei, Japan) with runtime interactive hotspots, travel cost/duration, and permitted NPC indicators.
4. **Social — Character Bond Journal**: Character-focused journal spreads with portrait, character accent theme, stage & unlocked memories, secondary expandable numeric stats, separated online preview.
5. **Items & Memories — Collection Journal**: 70-item illustrated album & 20-slot bedroom display integration with mystery silhouettes for locked items.
6. **Phone OS**: Full fictional phone status bar, time-of-day wallpapers, consistent app icons, group chat polish, subtle scripted typing indicators, full-screen mobile OS.
7. **Minigame Visual Themes**: Distinct visual identities for Vocabulary (exam paper), Annotation (textbook & margin notes), VEX (engineering control panel), Rizz (playful reaction cues), and Star Journey PC (in-world desktop UI) preserving all v3.3 math/rules.
8. **Branding & Entry Screen Slots**: Integration slots for Production Branding Pack (`ui/brand/*`) on splash, title desk, petals, and loading states.

---

## Milestone 3: Final Muse Asset Integration (Separate Future Milestone)
- Audit and ingest approved Muse artwork (`approvedPath`) via `assets/asset-registry.json` and `UI_ASSET_GAP_MANIFEST.json`, validate alpha/dimensions/anchors, and run full visual + gameplay regression without altering rules or saves.
