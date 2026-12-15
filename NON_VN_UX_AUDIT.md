# HSIABO'S HAREM — NON-VN UI/UX ARCHITECTURE AUDIT (PHASE 1B)

**Status:** Read-only UI/UX & architecture audit (zero non-VN code modified in this milestone)  
**Baseline:** `83ca1ba` on `main` (`@hsiabo/game` · React + TypeScript + Zustand)  
**Companion Architecture Doc:** [`GAME_INTERFACE_ARCHITECTURE.md`](./GAME_INTERFACE_ARCHITECTURE.md)  
**Reference Board:** `/Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6C_SAKURA_II/DESIGN_REFERENCES_PHASE1B/NON_VN_FUTURE_SURFACES_REFERENCE_BOARD.png`

---

## 1. Executive Summary

While production character portraits (`characters/*/vn/*.png`), VN backgrounds (`backgrounds/*`), and completed Rizz/standard Chibi frames are now live, the surrounding non-VN game surfaces still feel like **browser-based SaaS/administrative software** layered around a 2.5D tile map:

1. **Chrome & Box Overload:** Every non-VN modal opens inside a heavy `ModalHost.tsx` dialog box with nested `surface-glass`, `surface-paper`, and `seg-tabs` panels—even the in-world smartphone (`PhoneOS.tsx`), which sits inside an outer `ModalHost` chrome frame (`"Hsiabo Phone OS · 隨身手機"` + X close button) instead of sliding up cleanly like a handheld prop.
2. **Three-Way Navigation Duplication:** The player currently faces overlapping entry points across **RightToolbar** (`apps/game/src/ui/RightToolbar.tsx`), **GameHud** (`apps/game/src/ui/GameHud.tsx`), **PhoneOS** (`apps/game/src/ui/phone/PhoneOS.tsx` — 12 apps), and **MenuModal** (`apps/game/src/ui/modals/MenuModal.tsx` — Save Slots, Endings/Memories Gallery, Settings), creating confusion about where a mechanic "lives."
3. **HUD Density & Persistent Clutter:** On `1440×900` desktop (`GameHud.tsx`), 4 corner clusters (`hud-top-left-stack` with date/semester/location + next-event pill, `hud-vitals-card` with energy meter + Rizz + NT$ + Manual/Autopilot status + "整理思緒", bottom-left `hud-autopilot-card`, bottom-right `hud-camera-bar` + context CTA) plus the 8-button `RightToolbar` crowd the world viewport before a single interactive object stands out.
4. **Administrative Presentation of Narrative Systems:** `WalletModal.tsx` displays a banking-style limit meter (`家長模擬副卡月限額`); `MenuModal.tsx` puts raw slot JSON export/import and `Developer Mode` switches right inside the player Save/Settings drawer; `CalendarView.tsx` packs utility wait buttons (`+5m/+15m/+30m/+60m`) inside the notebook header.

Importantly, **more than 70% of these issues are structural React/CSS UX problems solvable immediately without waiting for new artwork**, while the remaining visual ceiling (2.5D isometric rooms/props, illustrated regional maps, title screen splash/logo, and phone wallpapers) maps cleanly to existing unproduced asset contracts.

---

## 2. Commercial Reference Mapping (Inspected Phase 1B References)

All reference screenshots were downloaded to `/Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6C_SAKURA_II/DESIGN_REFERENCES_PHASE1B/` and visually inspected prior to this audit.

| Surface Target | Commercial Reference | Specific UX Problem Solved | Pattern to Adapt | Reconstruction With Hsiabo's Original Assets | Additional Production Art Required? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **World Exploration HUD** | **Littlewood** (`ref_littlewood_hud.jpg`) | Heavy desktop SaaS corners & tiny playable viewport; clutter obscuring NPCs and paths | Corner-tucked compact day/clock emblem + single slim energy bar + clear contextual action prompt only near interactables; zero permanent autopilot/camera utility bars on-screen | Keep crisp corner time-of-day badge (`Sun/Moon` + `Day N · HH:MM` + neighborhood tag), slim Sakura energy ribbon, bottom-right contextual `[E] Label` chip; collapse Camera/Autopilot into a single expandable micro-pill | **CSS/React first** for HUD cleanup; **Isometric world pack** (`24 room guides + 72 props`) needed for visual richness of the room canvas |
| **In-World Smartphone** | **Animal Crossing: New Horizons — NookPhone** (`ref_acnh_nookphone.jpg`) | `PhoneOS` is trapped inside a redundant `ModalHost` dark window (`layout: 'phone_overlay'`), double-boxing the phone bezel | Floating bezel-less / rounded diegetic handheld emerging bottom-right over dimmed live world; bold 3×4 squircle app icons, zero outer modal header/X bar (tap scrim or bottom Home bar to stow) | Keep Hsiabo's 12 pastel tile gradients & Lucide icons (or swap `ui/icons/phone_pack.png` via `BrandSlot`); apply `wallpaper_morning/dusk/night` behind translucent clock widget | **UX solvable immediately** (`ModalHost` dock bypass); **3 Phone wallpapers + `phone_pack.png`** optional enhancement (`UI_ASSET_GAP_MANIFEST.json`) |
| **Save / Load Screen** | **Death Becomes You** (`ref_death_becomes_you_saveload.jpg`) | `MenuModal` slot cards look like DB table rows mixed with JSON backup textareas and `Rename/Delete` SaaS buttons | Visual 2-column (or 3×2) gallery of large scene-thumbnail cards showing current background artwork + speaker silhouette, prominent `Day · HH:MM · Location` stamp, clean page/slot pills | Composite actual production VN background thumbnails (`backgrounds/{mapId}.webp`) + heroine portrait thumbnail onto each slot card directly from `rec.state.currentMapId` & active character | **ZERO new art needed!** Existing `backgrounds/*.webp` & `characters/*/vn/*.png` immediately power slot thumbnails |
| **Bonds, Planner & Travel Menu** | **Persona 5 Royal** (`ref_p5r_classroom.jpg`, `ref_p5r_cafe.jpg`) | Detached multi-modal sprawl (`SocialModal`, `CalendarView`, `MapModal` feel unrelated); weak spatial/character identity | Character-centric full-height spread with expressive portrait anchor + stylish date/weather corner bug + location-first travel pins showing who is present right now | Anchor `SocialModal` around full/half-body Muse `characters/{id}/vn/*.png` expressions over warm Sakura stationery paper with collapsible numeric meters; show live heroine portrait chips right on `MapModal` location pins | **Bonds & Planner:** ZERO new art (Muse VN masters already imported). **Map:** `ui/maps/region_*.webp` (4 keys) needed to replace SVG block rectangles |

---

## 3. Component-by-Component Audit (Read-Only Findings)

### 3.1 World Exploration HUD & Navigation (`GameHud.tsx` & `RightToolbar.tsx`)

* **Observed Implementation (`apps/game/src/ui/GameHud.tsx`, `RightToolbar.tsx`):**
  * **Desktop HUD (`L453-612`)** mounts 4 separate floating `.hud-card` islands simultaneously:
    1. Top-left stack: Clock + Location + Day/Date/Phase + `"下個行程：..."` button (`data-testid="hud-next-event"`) + optional Academic Warning chip.
    2. Top-center/right vitals card (`data-testid="hud-status-pill"`): Energy `SakuraMeter` + `Rizz` + `NT$cash` + `手動/託管中` pill + `"整理思緒"` button (`scratchHead`).
    3. Bottom-left Autopilot card (`hud-autopilot-card`): `"手動 / 自動託管"` segmented switch + `"執行建議"` + expand chevron for priority selector (`均衡/學業/社交/星旅/VEX·MUN`) + warning banner.
    4. Bottom-right cluster: `"群體事件"` CTA + nearby `[E]` CTA (`data-testid="context-interact-btn"`) + 4-button camera bar (`跟隨/全景`, `ZoomOut`, `ZoomIn`, `Reset`).
  * **Right Dock (`RightToolbar.tsx`, `L15-99`)**: 7 top-level destinations (`map`, `phone`, `social`, `items`, `calendar`, `wallet`, `menu`) plus `Collapse` toggle (desktop right, portrait bottom, landscape slim right).
* **UX Problems:**
  * Too many persistent utility pills (`Autopilot`, `Camera Bar`, `整理思緒`, `Rizz`, `NT$`) compete for attention during relaxed campus walking.
  * Mobile portrait HUD (`L325-451`) already puts a smart expandable drawer (`mobile-hud-drawer-toggle`), whereas desktop forces every control open permanently.
  * **High cognitive load overlap:** `整理思緒` is a manual character fidget/counter button sitting right next to vital stamina (`Energy`), making a fun animation cue look like a core stat action.
* **Solvable Now (React/CSS) vs Blocked by Assets:**
  * *Immediate:* Consolidate HUD into Littlewood-style minimal corner islands (Top-left compact Time/Day/Location + slim Energy meter; hide Autopilot priority/camera controls behind compact single popover triggers; merge `Rizz/NT$` badges cleanly).
  * *Asset-Blocked:* World tilemap visuals themselves (`Bedroom`, `Classroom`, campus walkways) still lack the `24` room environment plates and `72` isometric prop sprites (`UI_ASSET_GAP_MANIFEST.json` / `asset-registry.json` unproduced scope).

---

### 3.2 Navigation & Modal Duplication (`RightToolbar.tsx` vs `PhoneOS.tsx` vs `MenuModal.tsx`)

Auditing all clickable destinations reveals heavy **three-way overlap**:

| Player Function | RightToolbar (`7` buttons) | PhoneOS (`12` apps) | MenuModal / Other | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **Schedule / Planner** | `calendar` (`CalendarView`) | `calendar` (embeds **exact same** `CalendarView`!) | HUD `Next Event` chip opens `calendar` | **3× Redundant.** Keep HUD chip + Planner icon (or Phone Calendar), stop duplicating identical UI in two shells |
| **Wallet / Transactions** | `wallet` (`WalletModal`) | `wallet` (simpler inline list of cash/cap/history) | Top HUD shows `NT$cash` | **2× Split-brain!** `WalletModal` has `eatMeal` & `restNap` & HSR desktop shortcut; `PhoneOS` wallet is read-only |
| **Relationships / Bonding** | `social` (`SocialModal` bonds + mock cloud feed) | `contacts` (stage, familiarity/trust/affection, `bookOuting`) | `InteractionModal` in world | **Split journey!** Player inspects Bond Journal in `SocialModal` then gets booted (`openModal('phone', { phoneApp: 'contacts' })` L260) just to book a date! |
| **Memories & Endings** | `items` (`ItemsModal`: 70 memories, shelf, stats, achievements) | `gallery` (completed scenes replay) & `hsiabopedia` (Hsiabopedia counters) | `MenuModal` `gallery` tab (32 endings + 21 memory chips + NG+) | **3× Fragmented!** Endings in System Menu, Scene Replay in Phone, Memory Album in Items, Hsiabopedia duplicated in BOTH Items and Phone! |
| **Settings & Accessibility** | — | `settings` (4 toggles: mute, untimedVocab, accessibleRizz, reducedMotion) | `MenuModal` `settings` tab (all 4 toggles + Difficulty, Theme, Speed, Autopilot, Dev Mode) | **Partial subset confusion.** Phone Settings lacks theme/speed/difficulty |
| **Travel / Map** | `map` (`MapModal`) | — | Travel portals on map / bedroom door | Clean, single modal — needs illustrated art & portrait pins |
| **VEX / MUN / Vocab / Messages** | — | `messages`, `tasks`, `grades`, `vex`, `mun`, `vocab` | Classroom/Lab world portals | Good Phone OS exclusives — keep these as the core smartphone identity |

**Key Structural Diagnosis:** Right now `RightToolbar` has **7 buttons** because every feature built in early sprints got its own top-level toolbar icon AND also got stuffed into `PhoneOS` and `MenuModal`. Consolidating down to **4–5 crisp player pillars** eliminates dead clicks and clarifies the player's mental model.

---

### 3.3 Diegetic Phone (`PhoneOS.tsx` + `ModalHost.tsx`)

* **Observed Implementation (`ModalHost.tsx:39-44`, `PhoneOS.tsx:135-680`):**
  * `ModalHost` renders `phone` with `layout: 'phone_overlay'`, adding an outer dark dialog header (`Hsiabo Phone OS · 隨身手機 · [X]`) around `.phone-os-shell`.
  * Inside `PhoneOS.tsx`, `APPS` renders 12 icon buttons, `calendar` embeds full desktop `CalendarView` inside `.phone-embedded-notebook`, and `gallery`/`hsiabopedia`/`wallet`/`settings` show plain `.surface-glass` / `.surface-paper` text divs.
* **UX Problems:**
  * Double-framed window (dialog chrome around a smartphone bezel) breaks the diegetic illusion (`Animal Crossing: NookPhone` sits directly over the blurred world with zero outer OS modal bar).
  * `PhoneOS` currently acts as a secondary mini-launcher for screens better experienced fullscreen (Full `CalendarView` crammed into a narrow smartphone container).
  * `messages` & `contacts` feel lightweight compared to the heroine cast because `contacts` uses tiny `46×64` thumbnails and text-only outing rows.

---

### 3.4 Region Map (`MapModal.tsx`)

* **Observed Implementation (`apps/game/src/ui/modals/MapModal.tsx`):**
  * Renders 4 region tabs (`all`, `home`, `campus`, `city`, `japan`), an optional `useBrandSlotSrc('ui/maps/region_*.webp')` background image, and an SVG `<svg viewBox="0 0 720 245">` containing 4 translucent colored rectangles (`居家區`, `校園生活圈`, `台北街區與競技會場`, `日本區域`), dashed connecting lines, circular node dots, and dense overlapping labels on `campus`/`city`.
  * Beneath the map: a 2-column grid showing selected location card + an `"區域地點清單（無障礙快選）"` wrap-list of up to 24 buttons.
* **UX Problems:**
  * Even with region coloring, `MAP_PIN_COORDS` inside `viewBox 720×245` looks like an engineering network topology graph (flat `#1b1828` dark slate with rectangles and tiny `9.5px` SVG text).
  * `hasNpc` only renders a tiny `3.5px` yellow dot (`<circle r="3.5" fill="#E8C65B" />`) instead of showing *which* heroine is actually hanging out there with a mini portrait badge (a signature strength of Persona 5 / school sims!).
  * Notice: Selecting `'all'` explicitly passes `regionArtKey = ''`, meaning even if all 4 illustrated maps exist, `'全區總覽'` would STILL show `#1b1828` wireframe rectangles!

---

### 3.5 Relationship Journal (`SocialModal.tsx`)

* **Observed Implementation (`apps/game/src/ui/modals/SocialModal.tsx`):**
  * Two tabs: `人物羈絆手札` (`bonds`) and `本地社群預覽` (`platform` — guest/device cloud sync preview, friend requests, leaderboard).
  * In `bonds`: left roster of 7 heroines + Hsiabo/bros (`30×36` tiny icons), right spread showing `136px` portrait (`characters/{id}/vn/smile.png`), flavor role, scene/memory counts, action bar (`階段對話`, `推進專屬劇情`, `約定外出` -> jumps to Phone Contacts!), and collapsible CP + 4 stat bars (`Familiarity`, `Trust`, `Affection`, `Awkwardness`).
* **UX Problems:**
  * **`136px` portrait height** wastes the gorgeous full-resolution Muse VN masters (`characters/{id}/vn/*`), making the spread look like an HR employee card instead of Persona 5 Royal / Senren Banka character showcase.
  * `"本地社群預覽"` (simulated cloud push, `simulateDivergentDeviceEdit`, friend handle moderation) sits right next to romantic Character Bonds as Tab 2 (`platform`), exposing technical multi-device test harnesses in the main social screen.
  * Clicking `"約定外出"` closes/switches the journal to Phone Contacts instead of completing outing scheduling inline.

---

### 3.6 Student Planner (`CalendarView.tsx`)

* **Observed Implementation (`apps/game/src/ui/calendar/CalendarView.tsx`):**
  * Notebook cream header with 4 tabs (`日誌`, `週課表`, `月曆`, `近期重點`), prev/today/next day controls, a `"待機推進 [+5m] [+15m] [+30m] [+60m]"` bar + `"Annotation 本週作業"` progress chip, reminders strip, and a vertical event timeline (`renderEventRow`).
* **UX Problems:**
  * Structurally one of the stronger Sakura surfaces (`student-notebook` lined timeline!), **except**:
    1. **Time-wait buttons (`+5m/+15m/+30m/+60m`)** live inside the Planner modal instead of near the clock HUD / world rest action, forcing players to open Calendar just to pass 15 minutes before a class/meetup.
    2. Embedding full `CalendarView` inside `PhoneOS` (`width ~340–420px`) crams the 4-tab bar + utility strip + date nav into an awkward vertical stack.

---

### 3.7 Wallet (`WalletModal.tsx`)

* **Observed Implementation (`apps/game/src/ui/modals/WalletModal.tsx`):**
  * Top 2-column cards: Dark cash card (`NT$cash`, next allowance countdown) + Dark card-limit card (`家長模擬副卡月限額 NT$ spent / 5000` with progress bar & `"僅供校內與日常記帳模擬（無真實扣款）"` legal-style disclaimer).
  * Middle row: 3 action buttons (`外出買餐 NT$120`, `免費小憩 30 分`, `星旅桌面遊戲 (星瓊 count)`).
  * Bottom: Ruled notebook ledger (`零用金存摺明細`) listing transactions.
* **UX Problems:**
  * Looks and reads like a **fintech banking dashboard** (two dark debit cards + progress bar + transaction statement + legal disclaimer) rather than a playful Taiwanese high schooler's **physical leather/canvas wallet, Metro EasyCard (悠遊卡) & receipt pocket**!
  * Odd placement of gameplay actions (`免費小憩 30 分 (+15 ⚡)` and `星旅桌面遊戲`) inside `WalletModal` solely because they affect energy/jade.

---

### 3.8 Memory Collection & Gallery (`ItemsModal.tsx` + `MenuModal.tsx` Gallery Tab)

* **Observed Implementation (`ItemsModal.tsx`, `MenuModal.tsx:303-362`):**
  * `ItemsModal` has 4 tabs: `回憶圖鑑 (X/70)` (filterable by character, 2-column grid of unlocked thumbnails + lock placeholders + detail pane), `臥室記憶架 (20格)` (4×5 CSS wooden cubby board), `能力與 Hsiabopedia` (skill bars + stat counters), and `成就`.
  * Meanwhile `MenuModal` `gallery` tab renders `32 結局收藏圖鑑` (`cg/{end.id}.webp`) + `New Game+` + 21 hardcoded memory badges.
* **UX Problems:**
  * **Fragmented Collection Mentality:** A player wanting to browse "Everything I've unlocked with Big A" has to visit *three* separate modals: `SocialModal` (shared memories/scenes), `ItemsModal` (memory album & shelf), and `MenuModal` (unlocked Endings CGs & NG+).
  * Locked items in `ItemsModal` render up to 24 identical dark padlock squares, creating repetitive visual noise instead of charming taped polaroid silhouettes or per-character chapter spreads.

---

### 3.9 System Menu, Save/Load & Technical Controls Mixing (`MenuModal.tsx`)

* **Observed Implementation (`apps/game/src/ui/modals/MenuModal.tsx`):**
  * Top tabs: `時間線存檔` | `回憶圖鑑 & NG+` | `遊戲設定`, plus `回標題畫面` / `官網` / conditional `QA / 資源替換工具`.
  * Inside **Save/Load (`slots`)**: clean 3-slot grid + checkpoints (`checkpoints.length/3`), **immediately surrounded by**:
    * `"匯出存檔 JSON"` button & raw `<textarea readOnly value={exportedText} />`
    * Full-width `"匯入備份 JSON"` panel with slot `<select>`, validation button, `<textarea placeholder="貼上存檔 JSON..." />`, and `corruptBackups` quarantine count!
  * Inside **Settings (`settings`)**: normal player options (Difficulty, Theme, Volume, Mute, Reduced Motion, Accessibility, Text Speed) share the tab with Autopilot tuning AND a permanent `Developer Mode` checkbox card (`toggle-developer-mode`), which when toggled expands `World Debug`, `preferGreybox`, and `vnProtoMode`.
* **UX Problems:**
  * **Zero visual scene memory on save slots:** Save slots display only text metadata (`Clock`, `Location`, `Difficulty`, `ISO timestamp`) — no scene thumbnail (`backgrounds/{mapId}.webp`), no active heroine badge, no emotional snapshot (unlike `Death Becomes You` where each slot is a visual chapter memory).
  * **Technical/QA clutter in player save flows:** Raw JSON paste `<textarea>` and SHA/checksum backup strings are visible to *every normal player* on first click into Save/Load, reinforcing the "web app admin panel" impression.

---

## 4. World Artwork Dependency Matrix (Solvable Now vs. Asset-Blocked)

From `/Users/quentinchih/Documents/HSIABO_PRODUCTION/04_GAME_UI/Repository/UI_ASSET_GAP_MANIFEST.json` (`1,150` planned registry keys) and verified `Muse_Baseline_174` runtime integration:

### A. Solvable Immediately Without Any New Muse Artwork (`Code & Layout Only`)
1. **HUD Consolidation (`GameHud.tsx`, `RightToolbar.tsx`):** Minimal Littlewood-style corner HUD, collapsible Autopilot/Camera micro-popovers, reducing right dock from 7 redundant items to 4–5 distinct pillars.
2. **Diegetic Framing (`ModalHost.tsx`, `PhoneOS.tsx`):** Removing outer window chrome from `PhoneOS` (`backdrop blur + slide-up handheld framing`), crisp 3×4 app focus.
3. **Galgame Save/Load Slots (`MenuModal.tsx`):** Rendering existing `backgrounds/*.webp` + active character `characters/*/vn/*.png` thumbnails directly inside save cards; moving JSON Import/Export + Dev QA out to an explicit `"資料備份 / 工程選項"` drawer.
4. **Character-Centric Relationship Journal (`SocialModal.tsx`):** EnlargingMuse VN portraits to dramatic Persona-style 45–60% spread anchors, adding expression toggles for unlocked scenes, inline outing booking, and separating local preview cloud sync from romance journaling.
5. **Physical Student Wallet & Polaroid Memory Album (`WalletModal.tsx`, `ItemsModal.tsx`):** Restyling debit-card dashboards into stitched school pocket/EasyCard passes, folded receipt slips, and scrapbook polaroid mounts (via pure CSS/SVG + Sakura tokens) plus unifying Endings CG + Memory Album + Shelf access.
6. **Student Planner Polish (`CalendarView.tsx`):** Extracting time-wait (`+15m/+30m`) to an in-world "Wait / Rest" action and keeping `PhoneOS` calendar as a slim Pocket Agenda preview instead of embedding the 4-tab desktop spreadsheet.

### B. Genuinely Blocked or Constrained by Unavailable Production Artwork (External Asset Dependencies)
| Asset Group | Count / Logical Keys | Owner Approval / Production Status | Visual Impact When Missing | Fallback Until Produced |
| :--- | :--- | :--- | :--- | :--- |
| **Isometric World Rooms & Props** | `24` room guides + `72` prop keys (`world/*`) | Unproduced (`v3.6C` deferred) | Overworld exploration floors/furniture stay crisp stylized 2.5D tile/vector geometry (`WorldCanvas`) while **characters** already walk in real Muse chibi sprites | Completed Muse standard chibi sprites (`qvb`, `big_c`, `big_a`, `melody`) + styled vector architecture |
| **9 Special Chibi Animations** | `52`-frame contract (`SPECIAL_ANIMATION_CONTRACT.md`) | Pending owner contract sign-off / Muse generation | Special emotes (`scratch_head`, etc.) fall back gracefully to idle sprites | Keep `整理思緒` lightweight until real frames arrive |
| **Illustrated Regional Maps** | `4` keys: `ui/maps/region_{home,campus,taipei,japan}.webp` (`1200×720`) | `pending_owner_approval` in `UI_ASSET_GAP_MANIFEST.json` | `MapModal` renders procedural SVG district blocks on dark slate | Illustrated SVG watercolor map + live character portrait pins (interim Upgrade A) until Muse paints the 4 bases |
| **Branding Pack (Landing & Title)** | `10` keys (`logo_primary.png`, `icon_h.png`, `splash_school_bg.webp`, `title_desk_bg.webp`, `title_desk_fg.png`, `falling_petals_sheet.png`, `loading_illustration.webp`, `loading_spinner_sheet.png`, `dock_pack.png`, `phone_pack.png`) | `pending_owner_approval` in `UI_ASSET_GAP_MANIFEST.json` | Title/Landing screens rely on CSS gradients + fallback `ui/title.webp` + Lucide icons | Typography lockup (`BrandSlot`) + CSS Sakura stationery until Muse delivers Branding Pack |
| **Phone Wallpapers** | `3` keys: `ui/phone/wallpaper_{morning,dusk,night}.webp` (`750×1334`) | `pending_owner_approval` in `UI_ASSET_GAP_MANIFEST.json` | Phone Home renders CSS gradients | CSS gradient + clean blurred backdrop until generated |
| **Optional 9-Slice Ornaments (CSS/SVG OK)** | `4` keys (`dialogue_frame_ornament`, `nameplate_ribbon`, `album_frame_corner`, `stamp_completed`) | `css_svg_recommended_pending_owner` | Already cleanly superseded by Sakura CSS/SVG craft | **Do NOT block UI on these 4** — keep crisp retina CSS/SVG |

---

## 5. Recommended Best Next Non-VN Vertical Slice

**Recommendation:** Promote **`Save/Load + System Menu & HUD Consolidation`** OR **`Diegetic PhoneOS + Bonds Journal Consolidation`** — specifically:

1. **#1 Recommended Next Slice — "Galgame System Menu & Compact World HUD" (`MenuModal` + `GameHud` + `RightToolbar`):**
   * **Why First?** Zero blocked assets! Every existing `backgrounds/*.webp` & `characters/*/vn/*.png` thumbnail can be used immediately on day 1 to transform Save/Load (`Death Becomes You` reference) from JSON text boxes into an unmistakable visual novel gallery, clean out the `JSON/Developer` clutter into an isolated `"進階備份 / 開發者"` sub-drawer, shrink `RightToolbar` from 7 buttons to 4–5 clear destinations, and strip the desktop `GameHud` down to a serene Littlewood-style corner bar.
   * **High Player Visibility:** Every player hits the HUD and Pause/Save menu within the first 60 seconds of New Game.
2. **#2 Follow-Up Slice — "Diegetic NookPhone & Character-Centric Bonds Spread" (`ModalHost` phone dock + `PhoneOS` + `SocialModal`):**
   * Removes the outer modal window around `PhoneOS`, streamlines 12→8 focused Phone apps (moving duplicated Save-gallery/settings out), and rebuilds `SocialModal` around full Muse heroine portraits with inline outing booking (Persona 5 Royal confidant style).
