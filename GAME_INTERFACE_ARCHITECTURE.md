# HSIABO'S HAREM — GAME INTERFACE ARCHITECTURE (SAKURA II)

**Purpose:** Unified experience-first UI architecture across World, Phone, Navigation, Character Bonds, Planner, Belongings, Collections, and Save/System flows — preserving 100% of existing `@hsiabo/game-core` state, saves, mechanics, and accessibility (`reducedMotion`, keyboard shortcuts, `preferGreybox`).

> **Anti-AI-Slop Craft Rule (All Phases):** Never use thick single-side colored border stripes (`border-left: 3px solid` or `border-top: 2.5px–3px solid` on rounded containers/cards/modals — which curve unnaturally at corner radii and look template-generated). Use uniform `1px` frames, crisp hairline dividers (`1px border-bottom` between flat backlog rows), and dedicated structural elements (nameplates, badges, ruled paper lines) for speaker or category accents.

---

## 1. Ten Architectural Pillars (Experience-First Redesign Blueprint)

| # | Pillar | Current Antipattern | Target Sakura II Experience Architecture |
| :--- | :--- | :--- | :--- |
| **1** | **Reduced Persistent HUD & Contextual Controls** | 4 heavy `.hud-card` islands + camera buttons + permanent Autopilot card + `整理思緒` cluttering `1440×900` | **Littlewood-inspired Quiet Corners:** Top-left single compact **Time/Day/Location** pill + slim **Energy** meter + **Next Event** pill. Bottom-left collapsed **Autopilot** toggle chip (expands on click). Bottom-right context CTA `[E]` only when near interactable; Camera controls hidden inside a 1-icon magnifying popover |
| **2** | **Consolidated Primary Navigation (7 → 4 Pillars + Phone)** | 7 right-dock buttons duplicating 12 Phone apps + Menu tabs | **4 Top-Level Player Pillars** on the dock + explicit Smartphone shortcut: **(1) 地圖 Travel**, **(2) 隨身手機 Phone (Quick Hub)**, **(3) 校園記事 Notebook** *(Schedule / Bonds / Memories tabs unified or fast-switched)*, **(4) 系統 System** *(Save/Load, Endings & Settings)* — with Wallet & Belongings accessible cleanly without losing quick `data-testid` / keyboard access |
| **3** | **Diegetic Smartphone Without Outer Modal Chrome** | `ModalHost` wraps `PhoneOS.tsx` in a dark header bar + X button (`layout: 'phone_overlay'`) | **NookPhone Slide-Up Dock:** Clicking Phone (or hotkey `P`) blurs the live world slightly (`backdrop-filter: blur(4px)`) and slides the handheld `.phone-os-shell` smoothly up in the bottom-right / centered mobile frame with **zero outer modal header**. Dismiss via world click, Escape, or Home-button swipe bar |
| **4** | **Illustrated World Map & Location-Focused Travel** | Dark `#1b1828` SVG rectangles with tiny `9.5px` labels and `3.5px` yellow dots | **Persona-Inspired Travel Board:** Full-bleed warm illustrated canvas (interim illustrated watercolor SVG terrain until Muse paints `ui/maps/region_*.webp`), clear neighborhood silhouettes, clickable **Heroine Avatar Badges** floating directly over locations they currently occupy, and 1-click travel card showing travel time (`分`) & active story cues |
| **5** | **Character-Centric Relationship Journal** | Tiny `136px` portrait thumbnail + HR stats panel + simulated cloud sync tab | **Confidant Character Spread:** Left frosted Sakura character tabs; Right **full/tall Muse VN portrait (`320–420px`)** breathing against soft paper grain + handwritten role quote, shared scene/memory snapshots, **inline** `"約定外出"` scheduler (no jumping away to Phone Contacts!), and collapsible 4-stat gauges |
| **6** | **Notebook-Inspired Student Planner** | Utility `+5m/+15m` wait buttons inside calendar header; full desktop calendar crammed inside Phone | **Spiral Stationery Agenda:** Preserve `student-notebook` warm ivory ruling (`Day / Week / Month / Focus`), keep Annotation assignment strip clean, relocate `"待機打發時間 (+15m/+30m)"` to an intuitive HUD Clock popover, and render a dedicated slim **Pocket Agenda** card inside `PhoneOS` |
| **7** | **Belongings-Inspired Student Wallet** | Banking dashboard with two dark debit cards, credit-limit bar & financial disclaimer | **Student Pouch & EasyCard Pass:** Restyle cash into a stitched canvas pouch counter + custom fictional **北高學生證 / 悠遊卡 (EasyCard)** allowance tracker + torn paper convenience-store receipt slip (`明細`), keeping `"買餐 / 小憩 / 星旅桌機"` framed clearly as Quick Student Breaks |
| **8** | **Illustrated Memory Album & Unified Collection** | Memories (`ItemsModal`), Scene Replays (`PhoneOS`), and 32 Endings (`MenuModal`) split across 3 modals | **Memories Polaroid Scrapbook & Shelf:** Single unified `回憶紀念冊` drawer with chapter tabs: **(a) Polaroid Memory Album (70)** with character filters & soft kraft-paper silhouettes for locked slots, **(b) 20-Slot Wooden Bedroom Shelf**, **(c) Ending CG & Scene Replay Theater (32)**, and **(d) Hsiabopedia / Achievements** |
| **9** | **Galgame Save/Load Gallery With Scene Thumbnails** | Text-only `save-slot-card` rows mixed with JSON paste boxes | **Visual Chapter Memory Cards (`Death Becomes You` ref):** Larger frosted cards topped by **16:9 composite preview thumbnail** (`backgrounds/{mapId}.webp` + active route heroine silhouette if in VN), crisp `Day N · HH:MM · Map Name` badge, 1-click Save/Load/Checkpoint chips, and safe delete confirm |
| **10** | **Strict Player vs. Developer / Technical Separation** | `Save JSON Export/Import <textarea>`, `corruptBackups`, `Developer Mode`, `World Debug`, `preferGreybox`, `vnProtoMode` visible in main Menu | **Two-Layer Separation:** Normal `系統選單` shows ONLY player-facing `存檔讀取 / 音量光影設定 / 回標題`. Raw `JSON 匯入匯出` moves behind an explicit `"進階資料備份"` collapsible disclosure; `QA / Asset Swap / World Debug / preferGreybox / VN Proto Switch` stay strictly gated under Developer Mode |

---

## 2. Information Architecture & Player Journey Deduplication

### 2.1 Proposed Clean Top-Level Surface Map (Zero Mechanics Lost)

```
WORLD EXPLORATION (Minimal Littlewood HUD)
 ├── Top-Left: [Day N · HH:MM · Location] (click clock -> Quick Wait +15m/+30m) + [Energy Meter] + [Next Event Pill -> Planner]
 ├── Bottom-Left: [Manual / Autopilot] single compact pill (expands priority dropdown only when opened)
 ├── Bottom-Right: Contextual [E] Talk / Enter / Mixed Event + 1-button Camera Popover
 └── Compact Quick Dock (4 Player Pillars + System):
      1. 地圖 Map      -> Location Travel Board (with Heroine Location Pins)
      2. 手機 Phone    -> Diegetic Slide-Up NookPhone (Messages, Instant Contacts/Outings, VEX, MUN, Vocab, Pocket Agenda)
      3. 手札 Journal  -> Unified Notebook Hub:
                           ├── Tab A: 人物羈絆 (Persona-style Portrait Spread + Inline Outing Booking)
                           ├── Tab B: 行事曆 (Daily Stationery Timeline / Week / Month)
                           ├── Tab C: 回憶藏櫃 (Polaroid Album + Bedroom 20-Slot Shelf + Endings CG + Hsiabopedia)
                           └── Tab D: 零用錢夾 (Canvas Coin Pouch + EasyCard Allowance + Receipt Slip)
      4. 系統 System   -> Visual VN Save/Load Slots + NG+ + Player Settings + tucked-away Advanced Backup / Dev Tools
```

> **Backward Compatibility Note:** Existing modal IDs (`map`, `phone`, `social`, `items`, `calendar`, `wallet`, `menu`) and `data-testid="rail-btn-*"` hooks remain intact in `useGameStore` so automated E2E tests and keyboard shortcuts (`M`, `P`, etc.) continue functioning seamlessly, OR open directly onto the matching tab of the unified notebook hub.

### 2.2 Streamlined Player Journeys (Before -> After)

1. **Booking a Weekend Date:**
   * *Before (5 hops):* Open RightToolbar `Social` -> inspect heroine affection -> click `"約定外出"` -> closes Social -> opens Phone Modal -> finds Contacts tab -> picks heroine again -> clicks `"預約明日"`.
   * *After (2 clicks):* In `人物羈絆`, click `"約定外出"` inline drawer right beneath the heroine's portrait (or directly inside Phone `聯絡人` with full portrait preview).
2. **Checking Unlocked Story Progress & Endings:**
   * *Before (3 places):* `MenuModal` for 32 Endings, `PhoneOS` for scene replay, `ItemsModal` for 70 memories.
   * *After (1 place):* Unified `回憶藏櫃` tab bar (`紀念相冊 / 臥室陳列架 / 結局與劇情回顧 / Hsiabopedia`), while Phone keeps quick unread notifications.
3. **Saving & Backing Up a Run:**
   * *Before:* Player opens Save tab and immediately sees raw JSON import/export textareas beneath the slots.
   * *After:* Clean visual 3-slot + 3-checkpoint gallery immediately ready for 1-click Save/Load; raw JSON export/import tucked inside `"匯入與備份工具"` collapsible footer.

---

## 3. Prioritized Non-VN Redesign Roadmap (Post-Phase 1B Approval)

| Phase | Vertical Slice Scope | Files Touched | Asset Dependencies | Impact |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 2A** *(Recommended Next Slice)* | **Quiet Exploration HUD + Galgame Save/Load & Clean System Menu** | `GameHud.tsx`, `RightToolbar.tsx`, `MenuModal.tsx` | **None** (uses existing `backgrounds/*.webp` & `characters/*/vn/*.png`) | Transforms first-impression HUD clutter + system menu without blocking on Muse |
| **Phase 2B** | **Diegetic Slide-Up NookPhone & Character-Centric Bonds Spread** | `ModalHost.tsx`, `PhoneOS.tsx`, `SocialModal.tsx` | Optional (`3` phone wallpapers enhance home screen; UX works immediately) | Eliminates double modal chrome & tiny portrait cards |
| **Phase 2C** | **Illustrated Traveler Map, Student Pouch Wallet & Scrapbook Album** | `MapModal.tsx`, `WalletModal.tsx`, `ItemsModal.tsx`, `CalendarView.tsx` | `ui/maps/region_*.webp` (4 keys for Map; SVG fallback interim); zero new art needed for Wallet/Album | Unifies stationery/scrapbook brand across all remaining modals |
| **Phase 2D** | **Title Screen, Landing Hero & 2.5D Isometric Environments** | `LandingPage.tsx`, `InviteAndMenu.tsx`, `WorldCanvas` | **Blocked on Muse:** Branding Pack (`10` keys), `24` rooms + `72` props, `52`-frame special animations | Final commercial release polish once remaining Muse packs land |

---

## 4. Consolidated Asset Dependency Checklist (For Production Scheduling)

1. **Ready Today (Zero Asset Blockers — Pure React/CSS Implementation):**
   * Compact HUD & dock consolidation (`GameHud.tsx`, `RightToolbar.tsx`)
   * Visual VN Save/Load thumbnails (`MenuModal.tsx` reusing `backgrounds/*.webp`)
   * Diegetic bezel-less `PhoneOS` dock (`ModalHost.tsx`)
   * Tall-portrait Character Bonds Spread (`SocialModal.tsx` reusing `characters/*/vn/*.png`)
   * Student Pouch Wallet & Polaroid Memory Scrapbook styling (`WalletModal.tsx`, `ItemsModal.tsx`)
   * CSS/SVG ornament keys (`dialogue_frame_ornament`, `nameplate_ribbon`, `album_frame_corner`, `stamp_completed`) — recommended CSS/SVG permanently
2. **Tier 1 Owner-Approval Muse Backlog (High Visual ROI for Non-VN UI):**
   * `4` Regional Map Illustrations (`ui/maps/region_{home,campus,taipei,japan}.webp`, `1200×720`)
   * `10` Branding Pack Keys (`logo_primary.png`, `icon_h.png`, `splash_school_bg.webp`, `title_desk_bg.webp`, `title_desk_fg.png`, `falling_petals_sheet.png`, `loading_illustration.webp`, `loading_spinner_sheet.png`, `dock_pack.png`, `phone_pack.png`)
   * `3` Phone Wallpapers (`ui/phone/wallpaper_{morning,dusk,night}.webp`, `750×1334`)
3. **Tier 2 Full Content Production Backlog (`v3.6C+`):**
   * `9` Special Chibi Animations (`52`-frame spec in `SPECIAL_ANIMATION_CONTRACT.md`)
   * `24` Isometric Room Base Plates & `72` Environment Props (`world/*`)
   * Remaining incomplete standard chibi sheets, `307` CGs, and `70` memory item icons
