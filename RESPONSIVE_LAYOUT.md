# Project Sakura — Responsive Layout Specification (`RESPONSIVE_LAYOUT.md`)

**Milestone**: v3.4 — Project Sakura Foundation  
**Tested Viewports**: `360×740`, `390×844`, `844×390`, `1024×768`, `1280×720`, `1440×900`, `1920×1080`

---

## 1. Breakpoint & Shell Matrix (`useViewportProfile.ts`)

| Shell Mode | Condition | Navigation Dock | Camera Default (`cameraMode === 'auto'`) | Modal Layout |
|---|---|---|---|---|
| **Desktop** | `!isMobile` (`width >= 768` & `height > 500`) | Right vertical Game Dock (`82px` / `56px` collapsed) | `overview` on fixed rooms, `follow` on large scrolling maps | `gameplay_panel` centered in playable area; `system_dialog` full-viewport centered; `phone_overlay` centered bezel frame |
| **Mobile Portrait** | `width <= 767 && height >= width` | Bottom 7-column Navigation Dock (`62px + safe-area-bottom`) | **`follow`** (zoom `1.12`) so player & nearby furniture stay clear | Bottom/full-height sheet (`mobile-sheet-panel`); Phone OS renders **full-screen** (`100vw × 100dvh`) |
| **Mobile Landscape** | `height <= 500 && width > height` | Slim right vertical icon-only Dock (`56px`, scrollable) | `overview` on fixed rooms, `follow` on large maps (zoom `0.92`) | Compact sheet inset from `56px` dock; Phone OS renders **full-screen** |

---

## 2. Viewport-by-Viewport Layout Rules

### `1920×1080` / `1440×900` / `1280×720` (Primary Desktop)
- **Top-Left**: Primary Time (`07:00`) + Location (`Hsiabo 的房間`), secondary Day/Date/Semester row, clickable Next Event strip (`title · startTime · remainingTime`).
- **Top-Right**: Energy `SakuraMeter`, Rizz, Cash, Manual/Autopilot badge, `整理思緒`.
- **Bottom-Left**: Compact Autopilot 2.0 control card.
- **Bottom-Right**: Co-present event chip, `[E]` context interact CTA, Camera controls (`Follow/Overview`, `-`, `+`, `Reset`).
- **Right Dock**: Vertical 7-button Game Dock + collapse toggle.
- **Toast Lane**: Top-center during exploration; bottom-center (`z-index: 95`) when any modal/VN is active (zero close-button overlap).

### `1024×768` (Compact Desktop / Tablet Landscape)
- Same structural hierarchy as Desktop; HUD top bar wraps cleanly without colliding with the `82px` right dock; Phaser `usableW` reserves `88px` right margin and centers the room in the open playable region.

### `390×844` & `360×740` (Mobile Portrait & Small Mobile)
- **Top Floating HUD (`<= 86px`)**:
  - Row 1: Time + truncated Location + compact Energy meter + `44×44px` expandable details/Autopilot toggle button.
  - Row 2: Single-line truncated Next Event bar (`min-height: 28px`, full calendar opens on tap).
- **Playable Center**: Unobstructed world area (~68% of viewport height) with `follow` camera tracking Hsiabo smoothly above the bottom controls.
- **Bottom Touch Controls** (anchored above `62px` bottom dock + `env(safe-area-inset-bottom)`):
  - Bottom-Left: Touch D-pad (`44×44px` directional & `E` buttons; tap or press-and-hold repeat; never advances virtual time) + collapsible toggle pill for pure tap-to-move play.
  - Bottom-Right: `>=44px` primary `[E]` interaction button + `44×44px` Camera Follow/Overview button.
- **Bottom Navigation Dock**: 7 equal columns (`地圖`, `手機`, `社交`, `物品`, `行程`, `錢包`, `選單`), each `min-height: 46px`, zero horizontal overflow down to `360px`.

### `844×390` (Mobile Landscape)
- **Top Single-Row HUD (`<= 46px`)**: Time + Location + compact Energy + inline Next Event + `44×44px` drawer toggle.
- **Right Edge**: `56px` slim vertical icon dock with `overflow-y: auto` so all 7 `44×44px` buttons stay accessible without clipping off the `390px` height.
- **Bottom Corners**: `44×44px` Touch D-pad (bottom-left) and interact CTA + camera toggle (bottom-right, inset `64px` from right edge).

---

## 3. Safe Areas & Dynamic Viewport Height
- Root shell uses `height: 100vh; height: 100dvh;` to handle mobile browser URL bars cleanly.
- Insets use `env(safe-area-inset-top/right/bottom/left, 0px)` across HUD bars, floating touch controls, bottom dock, full-screen Phone OS, and toast lanes.
- Single `<WorldCanvasHost />` remains mounted across all breakpoint transitions; Phaser `Scale.RESIZE` recalculates usable insets and camera framing automatically.
