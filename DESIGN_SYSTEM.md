# Project Sakura — Unified Game Design System (`DESIGN_SYSTEM.md`)

**Milestone**: v3.4 — Project Sakura Foundation  
**Source Files**:
- `apps/game/src/ui/styles/tokens.css`
- `apps/game/src/ui/styles/themes.css`
- `apps/game/src/ui/theme/themeResolver.ts`
- `apps/game/src/ui/components/sakura/*`

---

## 1. Official Brand Color Palette

| Token | Hex | Role |
|---|---|---|
| `--brand-sakura` | `#E5A9BD` | Primary brand accent, selected tab/dock highlight, primary CTA |
| `--brand-midnight` | `#292638` | Primary dark plum ink & night-time frame |
| `--brand-ivory` | `#FFF7EC` | Warm paper surface & daylight ink-on-dark primary text |
| `--brand-sky` | `#9DBCD8` | Secondary campus sky accent, academic & map highlights |
| `--brand-lavender` | `#B5A3D1` | Memories, dreams, and quiet reflection accents |
| `--brand-hsiabo-yellow` | `#E8C65B` | Hsiabo character signature, focus indicator, notebook highlighter |

### Character Accent Tokens (8 Main Cast)
- `--char-hsiabo`: `#E8C65B`
- `--char-qvb`: `#E5A9BD`
- `--char-big_c`: `#9DBCD8`
- `--char-big_a`: `#89CFA3`
- `--char-gia`: `#F0B07A`
- `--char-jj`: `#B5A3D1`
- `--char-big_j`: `#E58B88`
- `--char-melody`: `#C9A6E8`

---

## 2. Four Visual Theme Families

All panels and overlays share the same component architecture while scoping `data-theme-family` to establish clear visual identity:

| Family | `data-theme-family` | Surfaces & Panels | Visual Signature |
|---|---|---|---|
| **School Life** | `school-life` | World HUD, Game Dock, Map, Wallet, Menu, Interaction, Rizz/VEX/HSR | Time-of-day adaptive stationery HUD/Dock; Midnight Plum & Sky/Sakura frames |
| **Visual Novel** | `visual-novel` | `VNOverlay` & Phone Chat VN | Deep plum stage vignette, speaker accent nameplate, high-legibility dialogue box |
| **Student Notebook** | `student-notebook` | Calendar, Vocabulary Quiz, Annotation | Warm Ivory ruled paper (`#FFF7EC`), left sakura binder stripe, Midnight Plum ink (`#292638`) |
| **Memories** | `memories` | Social Bond Journal, Items & Shelf, Sleep Report | Velvet twilight album frame with Dream Lavender (`#B5A3D1`) dashed border & ivory mounts |

---

## 3. Time-of-Day Presentation Themes

`resolvePresentationTheme(virtualMinute, inJapan, mode)` computes visual-only presentation attributes on `#root` app shell and Phaser world:

- **`morning` (05:00–11:29)** — Light mode: Warm Ivory HUD (`rgba(255,247,236,0.94)`), Midnight Plum text, sunlit canvas `#EBE0D2`.
- **`afternoon` (11:30–16:29)** — Light mode: Crisp sky-washed ivory HUD, School Sky accent, canvas `#E2E9F1`.
- **`dusk` (16:30–19:29)** — Dark mode: Warm twilight plum HUD, peach/sakura sunset glow, canvas `#2E2236`.
- **`night` (19:30–04:59)** — Dark mode: Calm Midnight Plum HUD, Dream Lavender highlights, canvas `#1B1828`.
- **Player Settings (`AccountMeta.settings.presentationThemeMode`)**:
  - `follow_time` (default): follows virtual clock phase.
  - `light`: locks daylight warm-ivory presentation.
  - `dark`: locks calm twilight/night plum presentation.

---

## 4. Typography & Offline Font Evaluation

Project Sakura strictly forbids external network requests (`externalRequests === []` in E2E). We evaluated system/local licensed candidates that render Traditional Chinese (`zh-Hant`), English, Japanese kana/kanji, and tabular numerals cleanly across macOS, Windows, and Linux:

| Role | Token | Stack | Rationale |
|---|---|---|---|
| UI & Dialogue Sans | `--font-sans` | `'PingFang TC', 'Hiragino Sans', 'Noto Sans TC', 'Microsoft JhengHei', -apple-system, BlinkMacSystemFont, sans-serif` | Consistent stroke weight between CJK (`繁體中文` / `日本語`) and Latin without external CDN downloads |
| Display / Titles | `--font-display` | `'Hiragino Mincho ProN', 'Songti TC', 'Noto Serif TC', 'Yu Mincho', Georgia, serif` | Editorial school-chronicle warmth for titles, chapter headers, and notebook headings |
| Literary Serif | `--font-serif` | `'Songti TC', 'Hiragino Mincho ProN', 'Noto Serif TC', Georgia, serif` | Used in narrator mode and Literature Annotation reading passages |
| Tabular Numerals | `--font-num` / `.num-tabular` | `ui-rounded, 'SF Pro Rounded', 'PingFang TC', 'Noto Sans TC', sans-serif` (`tabular-nums`) | Prevents horizontal jitter on live clock (`07:00`), Energy (`100/100`), Cash (`NT$1800`), and countdowns |

*Note*: If local licensed WOFF2 branding fonts are bundled into `apps/game/public/fonts/` in a later branding milestone, they can be prepended to `--font-display` / `--font-sans` via `@font-face` without modifying components.

---

## 5. Semantic Tokens & Accessibility

- **Focus Ring**: `--sakura-focus-ring: #E8C65B` (`2.5px solid`, `2px` offset) in dark surfaces and `#9B7718` in light surfaces for >= 4.5:1 visibility.
- **Disabled States**: `opacity: var(--sakura-disabled-opacity)` (`0.44`) + `cursor: not-allowed`.
- **Touch Targets**: `--touch-min: 44px` enforced on mobile D-pad directional buttons, center `E` button, mobile interact CTA, mobile modal close button, and mobile dock buttons.
- **Reduced Motion**: Both `.reduced-motion` (user setting) and `@media (prefers-reduced-motion: reduce)` collapse animations/transitions to `0.01ms`.

---

## 6. Reusable Primitives (`apps/game/src/ui/components/sakura/`)

1. **`SakuraButton`**: `primary | secondary | paper | ghost | danger`, sizes `sm | md | touch`.
2. **`SakuraSurface`**: `hud | card | paper | notebook | album` containers.
3. **`SakuraMeter`**: Accessible `role="progressbar"` with automatic low-energy warning state (`<= 20`).
4. **`SakuraBadge`**: Grounded stationery stamp (`neutral | sakura | sky | gold | warn | success`).
5. **`SakuraTabs`**: Keyboard-accessible `role="tablist"` / `role="tab"` control.
6. **`SakuraConfirmDialog`**: `role="alertdialog"` nested confirmation modal capturing `Escape` before parent dialogs.
