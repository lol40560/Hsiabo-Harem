# DESIGN_SAKURA_II_VN.md — Project Sakura II Reference-Driven VN Vertical Slice

**Checkpoint Base**: `8b170ae` (`main`)  
**Impeccable Audit**: Loaded `impeccable` v4.8.0 (`reference/new-work.md`, `reference/craft-floor.md`) and recorded [`PRODUCT.md`](PRODUCT.md). Because prior v3.4/v3.5 milestones inherited dashboard/web-card habits (`.vn-textbox` inside an opaque `31%` bottom bar, `.vn-control-strip` web toolbar across the top, web-style CTA button `繼續 >`), Project Sakura II explicitly establishes **Experience-first Commercial Galgame Direction** for the VN vertical slice: no simulator HUD, no detached bottom slab, no web card framing.

---

## 1. Audited Commercial Reference Board & Quantitative Spatial Targets

Reference captures stored cleanly outside runtime/Git in:
`/Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6C_SAKURA_II/DESIGN_REFERENCES/`

| Reference | Official Source | Stage Coverage | Char Height (% Viewport) | Char Bottom Flow | Inactive Speaker | Dialogue Box Geometry | Nameplate & Quick Menu |
|---|---|---:|---:|---|---|---|---|
| **Aokana: Four Rhythms Across the Blue** (`ref_01..04`) | [Steam App 1044620](https://store.steampowered.com/app/1044620/) · [Classroom Shot](https://shared.steamstatic.com/store_item_assets/steam/apps/1340130/ss_017441315bdeab77bc504ea3053053f10eb06018.1920x1080.jpg) | **100%** full-bleed | **~88–94%** | Extends cleanly behind dialogue glass to `y=100%` | Full brightness / minimal dim (`~0.92–1.0`) | `bottom: 2.8%`, `left: 3.2%`, `w: ~82%`, `h: ~22%`; frosted luminous white glass w/ ruled notebook lines | Flush top-left colored pill w/ 4-dot emblem + speech notch; **0 top bar**; paired bottom-right vertical icon + tactile pill quick menu matching dialogue height |
| **Senren Banka** (`ref_05..07`) | [Steam App 1144400](https://store.steampowered.com/app/1144400/) · [Nintendo Shot](https://www.nintendo.com/eu/media/images/06_screenshots/games_5/nintendo_switch_download_software_2/nswitchds_senrenbanka/NSwitchDS_SenrenBanka_05.jpg) | **100%** full-bleed | **~85–90%** | Extends behind feathered silk wash to `y=100%` | Un-dimmed (`brightness ~0.94`) | Full-bleed edge-to-edge translucent silk gradient (`h: ~24–27%`) fading upward into scene, faint subtle woven pattern | Borderless shadowed speaker name beside small **bottom-left mini-bust**; top-left notched **CHAPTER ribbon**; tiny collapsible top-right `<` tab |
| **Riddle Joker** (`ref_08`) | [Steam App 1277930](https://store.steampowered.com/app/1277930/) · [Steam UI Shot](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1277930/ss_091e810e6e8169a33739dc2f17b257eb90f17135.1920x1080.jpg) | **100%** full-bleed | **~86%** | Extends behind twilight edge wash | Un-dimmed | Edge-to-edge feathered twilight bottom wash (`h: ~21%`) with shadowed high-contrast white text | Small centered hexagonal advance indicator + subtle slim bottom utility strip |
| **Anti-Reference: Current `v3.6B` Hsiabo VN** | `09_vn_two_character.png` (`8b170ae`) | **69%** (clipped by `31%` opaque `#171324` bottom bar) | **~55%** | Hard-chopped at opaque black divider line | Too dark (`brightness(0.66)`) | Detached rounded ivory/plum web card (`max-w: 1040px`) + web CTA `[繼續 >]` | Top left/right web toolbar strips + oversized web pill nameplate (`-17px`) |

---

## 2. Two Prototype Dialogue Treatments (Switchable in Prototype)

Both treatments share the exact **100% full-bleed background**, **82–90dvh overlapping portrait stage** (`bottom: -3dvh`), **luminous speaker hierarchy** (`1.03` active vs `0.92` inactive brightness, zero muddy dimming), and **full Simulator HUD suppression** (`GameHud` + `RightToolbar` unmounted/hidden during immersive prototype VN):

1. **Treatment A (`aokana` — Aokana Classroom Glass, Primary Slice)**:
   - Translucent frosted glass sheet (`rgba(255, 252, 248, 0.86)` daytime / `rgba(24, 20, 40, 0.84)` nighttime, `backdrop-filter: blur(12px)`) spanning `left: 3%` to `right: 14.2%`, `bottom: 2.6dvh`, `height: clamp(174px, 22dvh, 218px)`.
   - Authentic delicate notebook rule lines pitched strictly to the text line-height (`40px` desktop) + integrated top-left **Sakura Pill Nameplate** with 4-dot geometric emblem and pointer triangle + animated **Sakura Diamond Advance Glyph** bottom-right inside text frame.
   - Docked bottom-right **Aokana-inspired Quick Menu Cluster** matching the dialogue box's vertical span (`bottom: 2.6dvh; height: 22dvh; right: 2.2%`): compact vertical mini circular icon rail (`Log`, `Hide`, `Quick Save` / `Save`) + outer compact labeled pills (`AUTO`, `SKIP`, `LOG`, `HIDE`, `SAVE`, and `EXIT` in replay mode). **Zero top bar clutter.**

2. **Treatment B (`senren` — Senren Banka Silk Wash, Secondary Slice)**:
   - Edge-to-edge bottom **Feathered Silk Gradient Wash** (`height: clamp(196px, 26dvh, 248px)`, smooth upward transparency feather + ultra-faint SVG geometric *asanoha*/sakura weave at `0.07` opacity — zero hard box border or corner radius!).
   - Integrated **Bottom-Left Active Speaker Mini-Bust** (`156×168px` feathered mask framing face/shoulders) next to open shadowed typography (`#FFFDF9` with crisp readable drop-halo `text-shadow`) and accent-underlined display name.
   - Delicate top-left **Sakura Scene Bookmark Ribbon** (notched right chevron) + unobtrusive top-right collapsible quick-menu tab (`<`).

---

## 3. Intentional Responsive Compositions

- **Desktop (`1440×900`)**: Full `16:10` cinema framing; portraits `90dvh` (`1` char `50%`), `86dvh` (`2` chars `27%/73%`), `82dvh` (`3` chars `19%/50%/81%`) flowing past `y=100%` behind dialogue glass.
- **Mobile Portrait (`390×844`)**: **Active-speaker-forward compositional staging** instead of shrinking desktop horizontally (`1` char `left: 50%; 70dvh`; `2+` chars: active speaker steps forward at `left: 56%; height: 67dvh; z-index: 4`, inactive speaker recessed beside at `left: 24%; height: 59dvh; z-index: 2`). Edge-anchored translucent dialogue sheet at `bottom: 0` (`height: 29dvh`, safe-area padded), flush top-left nameplate, and compact `44px`-accessible icon controls along the top-right lip of the dialogue sheet (`0` top bar chrome).
- **Mobile Landscape (`844×390`)**: Switch/Vita handheld galgame composition — portraits span **`88dvh`** (`bottom: -4dvh`) behind the compact `29dvh` translucent dialogue strip (`left: 16px; right: 74px`), paired with a single-column vertical icon-only quick-menu strip on the right (`right: 10px; width: 48px`) and **zero top ceiling bars**.
