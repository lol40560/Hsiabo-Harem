# Region Map Artist & Loading Spinner Specifications (`v3.6A`)

**Machine-Readable Topology**: [`config/region-map-topology.json`](../config/region-map-topology.json)  
**Manifest Reference**: [`UI_ASSET_GAP_MANIFEST.json`](../UI_ASSET_GAP_MANIFEST.json) v1.2.0  
**Authoritative Travel Graph**: [`config/world-layouts.json`](../config/world-layouts.json) & [`packages/game-core/src/calendar.ts`](../packages/game-core/src/calendar.ts)

---

## 1. Global Map Artwork Requirements (All 4 Region Maps)

1. **Canvas & Format**: `1200 × 720 px` (`16:10` / `5:3`), opaque `.webp` (`alphaRequired: false`), anchor `[0.5, 0.5]`.
2. **Safe Area**: `top: 48px`, `right: 48px`, `bottom: 48px`, `left: 48px` (all interactive hotspots lie inside `x ∈ [48, 1152]`, `y ∈ [48, 672]`).
3. **Zero Baked Text Labels**: Do **not** paint Chinese/English building names, travel times, or UI badges into the artwork. [`MapModal.tsx`](../apps/game/src/ui/modals/MapModal.tsx) renders localized labels, NPC presence dots, current-location rings, and lock badges dynamically over the base art.
4. **Keep-Out Detail Zones**: Keep a low-contrast clear circular pad (`radius = keepOutRadiusPx`, `56–64px`) centered at each node's `(x, y)` coordinate so circular hotspot pins remain crisp without colliding with high-frequency roof edges or dark outlines.
5. **Travel Graph Consistency Rules (Must Never Contradict Engine)**:
   - **Within `campus`**: `0 minutes` (walking between buildings is free; portals follow the exact undirected graph below).
   - **`home` ↔ `campus`**: `15 minutes` transit.
   - **To/within `city`**: `20 minutes` hub transfer (no direct walking corridors between city venues).
   - **Within `japan`**: `15 minutes` between Japan locations (locked until `gameState.inJapan === true`).

---

## 2. Map 1 — Home Region (`ui/maps/region_home.webp`)

- **Region ID**: `home` (`居家區`)
- **Scene**: Cozy residential neighborhood block showing Hsiabo's home on the left-center with a quiet street/bus-stop corridor leading east toward school/city transit gateways.

| Node / Gateway | Type | Normalized `(u, v)` | Pixel `(x, y)` on `1200×720` | Keep-Out Radius | Notes |
|---|---|---:|---:|---:|---|
| `bedroom` (Hsiabo 的房間) | Location Pin | `(0.42, 0.56)` | `(504, 403)` | `64px` | Primary home marker |
| Outbound → `school_gate` | Gateway Cue | `(0.84, 0.48)` | `(1008, 346)` | `48px` | `15m` commute edge (dashed visual road) |
| Outbound → `cafe` (Taipei) | Gateway Cue | `(0.84, 0.70)` | `(1008, 504)` | `48px` | `20m` city transit edge |

---

## 3. Map 2 — School Campus (`ui/maps/region_campus.webp`)

- **Region ID**: `campus` (`校園生活圈（步行免費）`)
- **Exact Walk Portal Edges (100% parity with `config/world-layouts.json`)**:
  - `school_gate ↔ courtyard`
  - `courtyard ↔ cafeteria`, `courtyard ↔ corridor`, `courtyard ↔ vex_lab`, `courtyard ↔ sports_field`
  - `corridor ↔ school_library`, `corridor ↔ science_lab`, `corridor ↔ classroom`, `corridor ↔ english_classroom`
- **Important**: Do **not** draw direct indoor doors/hallways bypassing `courtyard` or `corridor` (e.g., `classroom` connects only via `corridor`, `vex_lab` connects via `courtyard`).

| Map ID | Label (`zh-Hant`) | Normalized `(u, v)` | Pixel `(x, y)` on `1200×720` | Keep-Out Radius | Visual Placement Guidance |
|---|---|---:|---:|---:|---|
| `school_gate` | 校門口 | `(0.14, 0.68)` | `(168, 490)` | `56px` | Front gate with sakura trees opening NE to courtyard |
| `courtyard` | 校園中庭 | `(0.34, 0.62)` | `(408, 446)` | `56px` | Central plaza hub connecting 5 paths |
| `cafeteria` | 學生餐廳 | `(0.18, 0.46)` | `(216, 331)` | `56px` | West pavilion branching from courtyard |
| `sports_field` | 操場與運動場 | `(0.34, 0.84)` | `(408, 605)` | `56px` | Track & field south of courtyard |
| `vex_lab` | VEX 機器人實驗室 | `(0.56, 0.72)` | `(672, 518)` | `56px` | Engineering annex SE of courtyard |
| `corridor` | 教學樓走廊 | `(0.56, 0.42)` | `(672, 302)` | `56px` | Academic building spine north-east of courtyard |
| `school_library` | 學校圖書館 | `(0.36, 0.28)` | `(432, 202)` | `56px` | NW wing attached to `corridor` |
| `science_lab` | 自然科學實驗室 | `(0.60, 0.20)` | `(720, 144)` | `56px` | Upper science wing attached to `corridor` |
| `classroom` | 教室 (G11) | `(0.78, 0.28)` | `(936, 202)` | `56px` | East homeroom wing attached to `corridor` |
| `english_classroom` | 英文專科教室 | `(0.82, 0.48)` | `(984, 346)` | `56px` | SE classroom wing attached to `corridor` |

Outbound visual gateways: Home (`(96, 518)`, `15m`), Taipei City (`(1080, 518)`, `20m`).

---

## 4. Map 3 — Taipei City & Venues (`ui/maps/region_taipei.webp`)

- **Region ID**: `city` (`台北街區與競技會場`)
- **Transit Rule**: `20m` hub-to-hub transfer; no direct walk portals. Draw clean city avenue blocks rather than continuous indoor hallways.

| Map ID | Label (`zh-Hant`) | Normalized `(u, v)` | Pixel `(x, y)` on `1200×720` | Keep-Out Radius | Visual Placement Guidance |
|---|---|---:|---:|---:|---|
| `cafe` | 街角咖啡廳 | `(0.18, 0.30)` | `(216, 216)` | `56px` | Cozy corner cafe block |
| `mall` | 城市購物中心 | `(0.46, 0.22)` | `(552, 158)` | `56px` | Central shopping atrium |
| `airport` | 國際機場 | `(0.82, 0.22)` | `(984, 158)` | `56px` | NE airport terminal (Japan departure gateway) |
| `park` | 市民公園 | `(0.42, 0.44)` | `(504, 317)` | `56px` | Green sakura park center-left |
| `amusement_park` | 遊樂園 | `(0.72, 0.46)` | `(864, 331)` | `56px` | East recreation district (Ferris wheel silhouette) |
| `cinema` | 電影院大廳 | `(0.24, 0.58)` | `(288, 418)` | `56px` | Entertainment block west |
| `arcade` | 大型電玩遊樂場 | `(0.50, 0.68)` | `(600, 490)` | `56px` | Neon arcade plaza |
| `restaurant` | 聚餐餐廳 | `(0.16, 0.78)` | `(192, 562)` | `56px` | SW dining street |
| `mun_venue` | MUN 模擬聯合國會場 | `(0.36, 0.86)` | `(432, 619)` | `56px` | Civic conference hall south |
| `vex_venue` | VEX 競技會場 | `(0.72, 0.78)` | `(864, 562)` | `56px` | Exhibition arena hall SE |

---

## 5. Map 4 — Japan Trip (`ui/maps/region_japan.webp`)

- **Region ID**: `japan` (`日本行程區域`)
- **Gating & Transit**: Locked until `inJapan === true`; `15m` local transit between the 3 Japan spots.

| Map ID | Label (`zh-Hant`) | Normalized `(u, v)` | Pixel `(x, y)` on `1200×720` | Keep-Out Radius | Visual Placement Guidance |
|---|---|---:|---:|---:|---|
| `japan_station` | 日本車站 | `(0.34, 0.28)` | `(408, 202)` | `60px` | Spring commuter station arrival plaza |
| `japan_street` | 日本商店街 | `(0.66, 0.50)` | `(792, 360)` | `60px` | Lantern-lined shopping street |
| `japan_riverside` | 日本河畔步道 | `(0.46, 0.76)` | `(552, 547)` | `60px` | Sakura riverside promenade |

---

## 6. Resolved Loading Spinner Specification (`ui/brand/loading_spinner_sheet.png`)

- **Format**: PNG with real alpha channel (runtime derivative: lossless alpha WebP), **horizontal 4-frame sprite strip**.
- **Dimensions**: `512 × 128 px` (`4` frames × `128 × 128 px` each, center anchor `[0.5, 0.5]`, `8px` safe margin per frame).
- **Playback**: [`BrandSpriteStripSlot`](../apps/game/src/ui/components/BrandSlot.tsx) renders one frame at a time via CSS `steps(4)` over `600ms` (`150ms`/frame, `~6.67 FPS` UI cadence).
- **Reduced Motion**: `.reduced-motion` and `@media (prefers-reduced-motion: reduce)` freeze on frame `0` (`background-position-x: 0%`).
- **Fallback Behavior**: If unapproved or absent, renders localized loading copy cleanly (`載入 Hsiabo's Harem 本地資源與存檔中...`) with **zero fake progress percentage** and zero missing-asset error logs.
