# HSIABO'S HAREM — Real Production Art Pilot Report (`v3.6B` Entry Gate)

**Base Checkpoint**: [`fc9e3783d02f10dda33d58dd8ef09cf98451eae3`](https://github.com) (`v3.6A — Production Asset Integration Readiness`)  
**Authoritative Production Source (Read-Only)**: `/Users/quentinchih/Documents/HSIABO_PRODUCTION/02_GAME_ASSETS/Muse_Baseline_174/Masters/public/assets` (`174/249` `APPROVED`, `427` files, verified `427/427` SHA-256 against [`SHA256SUMS.txt`](/Users/quentinchih/Documents/HSIABO_PRODUCTION/00_PROJECT_HUB/Muse/HANDOFF_DOCS/SHA256SUMS.txt))  
**Scope Executed**: Approved Option C limited pilot — **24 representative files** (21 Codex baseline files + `backgrounds/vn/bedroom_night.webp` + `backgrounds/pov/classroom_forward.webp` + `backgrounds/pov/classroom_target.webp`). Zero full-library replacement, zero new gameplay/narrative, zero UI redesign, zero audio integration, zero access to private reference photos or older `123/249` ZIP.

---

## 1. Approved 24-File Pilot Provenance & Validation Table

All 24 source files matched `SHA256SUMS.txt` before and after import (`427/427` verified post-import; `Muse_Baseline_174` untouched; all link counts intact).

| # | Manifest `asset_id` | Logical Registry Key | Source Dims / Format | Source Bytes | Desktop WebP (B) | Mobile WebP (B) | Source SHA-256 (prefix) |
|---:|---|---|---|---:|---:|---:|---|
| 1 | `bg_classroom_morning` | `backgrounds/vn/classroom_morning.webp` | `1920×1080` WebP | 213,058 | 161,208 | 72,686 | `91756b5261d6` |
| 2 | `bg_bedroom_night` | `backgrounds/vn/bedroom_night.webp` | `1920×1080` WebP | 189,694 | 133,814 | 60,986 | `37989f047de8` |
| 3 | `pov_classroom_forward` | `backgrounds/pov/classroom_forward.webp` | `1920×1080` WebP | 263,924 | 188,750 | 85,472 | `12f2026f1018` |
| 4 | `pov_classroom_target` | `backgrounds/pov/classroom_target.webp` | `1920×1080` WebP | 281,224 | 200,620 | 90,810 | `b9b29e10e62f` |
| 5 | `vn_master_hsiabo` | `characters/hsiabo/vn/master.png` | `1664×2496` PNG RGBA | 5,508,835 | 92,020 | 44,794 | `353298ce16ef` |
| 6 | `vn_expr_hsiabo_neutral` | `characters/hsiabo/vn/neutral.png` | `1664×2496` PNG RGBA | 5,764,979 | 94,346 | 45,598 | `d6b1856023f2` |
| 7 | `vn_expr_hsiabo_smile` | `characters/hsiabo/vn/smile.png` | `1664×2496` PNG RGBA | 5,508,835 | 92,020 | 44,794 | `353298ce16ef` |
| 8 | `vn_expr_hsiabo_embarrassed` | `characters/hsiabo/vn/embarrassed.png` | `1664×2496` PNG RGBA | 8,363,215 | 100,230 | 47,576 | `b943ce919ef3` |
| 9 | `chibi_idle_hsiabo_se` | `characters/hsiabo/chibi/se/idle_00.png` | `256×256` PNG RGBA | 30,584 | 20,212 | — *(shared)* | `5a9dc7cc8079` |
| 10 | `chibi_idle_hsiabo_se` | `characters/hsiabo/chibi/se/idle_01.png` | `256×256` PNG RGBA | 31,357 | 20,874 | — *(shared)* | `4f23909be3e8` |
| 11 | `chibi_idle_hsiabo_se` | `characters/hsiabo/chibi/se/idle_02.png` | `256×256` PNG RGBA | 30,176 | 20,096 | — *(shared)* | `830139092f7e` |
| 12 | `chibi_idle_hsiabo_se` | `characters/hsiabo/chibi/se/idle_03.png` | `256×256` PNG RGBA | 30,313 | 20,156 | — *(shared)* | `3799d914aaee` |
| 13 | `chibi_walk_hsiabo_se` | `characters/hsiabo/chibi/se/walk_00.png` | `256×256` PNG RGBA | 33,184 | 21,940 | — *(shared)* | `e0ca466ab86d` |
| 14 | `chibi_walk_hsiabo_se` | `characters/hsiabo/chibi/se/walk_01.png` | `256×256` PNG RGBA | 32,050 | 21,014 | — *(shared)* | `a18047055ba4` |
| 15 | `chibi_walk_hsiabo_se` | `characters/hsiabo/chibi/se/walk_02.png` | `256×256` PNG RGBA | 30,264 | 19,970 | — *(shared)* | `83aa7b6d221e` |
| 16 | `chibi_walk_hsiabo_se` | `characters/hsiabo/chibi/se/walk_03.png` | `256×256` PNG RGBA | 33,229 | 21,898 | — *(shared)* | `228a82934a4a` |
| 17 | `chibi_walk_hsiabo_se` | `characters/hsiabo/chibi/se/walk_04.png` | `256×256` PNG RGBA | 31,811 | 20,956 | — *(shared)* | `2db6d427ff0b` |
| 18 | `chibi_walk_hsiabo_se` | `characters/hsiabo/chibi/se/walk_05.png` | `256×256` PNG RGBA | 29,826 | 19,506 | — *(shared)* | `b855b69a7e25` |
| 19 | `rizz_turn_qvb` | `characters/qvb/rizz/turn_00.png` | `1024×1024` PNG RGBA | 649,151 | 34,702 | — *(shared)* | `ce6cf56522c6` |
| 20 | `rizz_turn_qvb` | `characters/qvb/rizz/turn_01.png` | `1024×1024` PNG RGBA | 677,488 | 36,480 | — *(shared)* | `aa775ce2d481` |
| 21 | `rizz_turn_qvb` | `characters/qvb/rizz/turn_02.png` | `1024×1024` PNG RGBA | 660,262 | 32,386 | — *(shared)* | `4f8538269206` |
| 22 | `rizz_turn_qvb` | `characters/qvb/rizz/turn_03.png` | `1024×1024` PNG RGBA | 758,015 | 40,246 | — *(shared)* | `0c771565e0a4` |
| 23 | `rizz_turn_qvb` | `characters/qvb/rizz/turn_04.png` | `1024×1024` PNG RGBA | 720,178 | 43,100 | — *(shared)* | `43d81bd39943` |
| 24 | `rizz_turn_qvb` | `characters/qvb/rizz/turn_05.png` | `1024×1024` PNG RGBA | 718,003 | 40,080 | — *(shared)* | `8005aa900cfd` |

*Note: `hsiabo/vn/master.png` and `hsiabo/vn/smile.png` share identical SHA-256 (`353298ce...`) in `Muse_Baseline_174`.*

---

## 2. Real Artwork Optimization & Decoded GPU Memory Measurements

Measured directly from [`reports/v36b-real-pilot-import-report.json`](reports/v36b-real-pilot-import-report.json) (never extrapolated from v3.6A's synthetic `96.08%` flat-fill fixture benchmark):

| Asset Category | Files | Source Bytes | Desktop WebP (B) | Desktop File Reduction | Mobile WebP (B) | Mobile File Reduction | Source Decoded RGBA | Desktop GPU RGBA | Mobile GPU RGBA |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Backgrounds & POV** (`1920×1080`) | 4 | 947,900 | 684,392 | **27.80%** | 309,954 | **67.30%** | 31.64 MiB | 31.64 MiB (`0.00%`) | 14.06 MiB (`-55.56%`) |
| **VN Portraits** (`1664×2496` → `832×1248` / `512×768`) | 4 | 25,145,864 | 378,616 | **98.49%** | 182,762 | **99.27%** | 63.38 MiB | 15.84 MiB (`-75.00%`) | 6.00 MiB (`-90.53%`) |
| **Chibi Sprites** (`256×256` lossless WebP) | 10 | 312,794 | 206,622 | **33.94%** | 206,622 | **33.94%** | 2.50 MiB | 2.50 MiB (`0.00%`) | 2.50 MiB (`0.00%`) |
| **Rizz Frames** (`1024×1024` → `512×512`) | 6 | 4,183,097 | 226,994 | **94.57%** | 226,994 | **94.57%** | 24.00 MiB | 6.00 MiB (`-75.00%`) | 6.00 MiB (`-75.00%`) |
| **Real Pilot Total (24 files / 32 derivatives)** | **24** | **30,589,655** | **1,496,624** | **95.11%** | **926,332** | **96.97%** | **121.52 MiB** | **55.98 MiB (`-53.93%`)** | **28.56 MiB (`-76.50%`)** |
| *Contrast: v3.6A Synthetic Fixtures (15 files)* | *15* | *6,918,503* | *271,520* | *96.08%* | *73,346* | *98.94%* | *—* | *26.25 MiB* | *12.02 MiB* |

**Key Takeaways on Real vs. Synthetic Compression**:
- **Real VN portraits** (`5.5–8.4 MB` detailed cel-shaded PNGs) compress dramatically to `92–100 KB` (`98.49%`) desktop and `44.8–47.6 KB` (`99.27%`) mobile while slashing decoded GPU RGBA from `15.84 MiB` to `3.96 MiB` (desktop) / `1.50 MiB` (mobile) per portrait.
- **Real 256×256 chibis** (lossless WebP) reduce `33.94%` (`~31 KB → ~20 KB`), much denser than v3.6A's simple synthetic rectangles (`69.23%`), and **real 1920×1080 WebP backgrounds** already arrive WebP-encoded from Muse so desktop re-encode saves `27.80%` (whereas mobile `1280×720` saves `67.30%` transfer and `55.56%` GPU memory).

---

## 3. Importer Heuristic Refinements & Pipeline Hardening

### 3.1 Preflight False Positives Resolved (Without Loosening Tolerances)
During preflight, the unmodified v3.6A importer rejected **7/21** valid Muse masters due to geometric assumptions that held for flat synthetic boxes but broke on real anime artwork:
1. **`characters/hsiabo/vn/embarrassed.png` (`dx=43.4px`, `dy=0.0px`)**: Hsiabo's head, collar, shoulders, and lower torso are pixel-locked to `master.png` (`minY=55`, `maxY=2495`, `dy=0.0px`), but raising his left arm behind his head moves forearm pixels out of the lower-right 45% band.
   - **Fix in [`scripts/import-production-assets.mjs`](scripts/import-production-assets.mjs)**: Replaced raw lower-45% centroid with dual gesture-invariant anchors — **head crown centroid** (`y ∈ [minY, minY + 0.14·H]`) and **central torso core** (`x ∈ [0.25·W, 0.75·W]`, `y ∈ [0.50·H, 0.95·H]`), plus top (`minY`) and bottom (`torsoBottomY`) alignment. Preserved `maxExpressionDriftPx = 4`. Measured pilot drift: `neutral.png` `0.04px`, `smile.png` `0.00px`, `embarrassed.png` `0.04px` (`dxCore = 0.00px`, `dy = 0px`).
2. **`characters/hsiabo/chibi/se/idle_00..03.png`, `walk_00.png`, `walk_03.png`**: All 10 frames are vertically grounded at `footY = 224` (`0px` error) with silhouette `bodyCenterX = 127–128` (`<= 1px` from `128`), but isometric SE 3/4 stance places only one toe in the lowest 7 rows (`x=118` or `138–139`).
   - **Fix in [`scripts/import-production-assets.mjs`](scripts/import-production-assets.mjs)**: Replaced the 7-row slice with a **25-row two-foot isometric stance band** (`maxY - 24 .. maxY`, `footX = 124–130`) paired with **`bodyCenterX`** (`127–128`), preserving strict `expectedFootPixel: { x: 128±8, y: 224±6 }`.
3. **SHA-256 Manifest Verification (`--sha256-sums`)**: Added optional `--sha256-sums` verification against Muse's `SHA256SUMS.txt`.
4. **Zero-Byte `cwebp` Protection Caught by Visual Review**: Initial browser inspection of `07b_rizz_qvb_turning_03.png` caught two `0`-byte derivatives (`turn_03.desktop.webp` and `master.mobile.webp`) silently left by `cwebp`. Hardened `encodeWebpDerivative()` with atomic `.tmp.webp` writes, non-empty size verification (`> 12 B`), `ffprobe` dimension verification, 1-retry recovery, and `bytes > 12` enforcement in `canSkipIdempotent`. Re-running Pass 2 automatically repaired only those 2 files (`encodedCount: 2, skippedIdempotentCount: 22`); Pass 3 confirmed full idempotency (`0` encoded, `24` skipped).

---

## 4. QVB Rizz Registration, `turn_04.png` Integration & Timing Separation

1. **Pixel Registration Measurements (`1024×1024` masters)**:
   - Bottom desk edge locked at `maxY = 1023` (`1024`) across all 6 frames.
   - Top-of-head `minY` ranges `51..83` (`32px` / `3.1%` span; `~7px` at `230px` rendered height); horizontal centroid `cx` ranges `519.3..548.0` (`28.7px` / `2.8%`). Progression (`00` back → `01` slight shift → `02` cheek edge → `03` profile smile → `04` 3/4 look-back smile → `05` full look-back neutral) renders cleanly over `backgrounds/pov/classroom_forward.webp` / `classroom_target.webp`.
2. **Visual-Only `turn_04.png` Integration ([`RizzMinigame.tsx`](apps/game/src/ui/minigames/RizzMinigame.tsx))**:
   - Added `resolveTurningFrameIdx(elapsedMs, turningDurationMs)` so `turn_03` displays during the first half of the `turning` cue and `turn_04` displays during the second half (`>= 50%`) before `turn_05` (`turned`).
   - Preserved identical `420 * reactionMult` turning duration, `warningDurationRef`, `safeLimit`, `turnedMs`, difficulty scaling, scoring, and state transitions.
3. **Artist-Authorized Timing vs. Measured Engine Timing**:
   - **Artist-authorized source FPS**: **`null` (undocumented; `"fps engine-side"` per `INTEGRATION_GUIDE.md`)**. No source FPS was invented.
   - **Measured engine playback timing** ([`perf-v36b-pilot.json`](tests/e2e/screenshots-v36b-pilot/perf-v36b-pilot.json)): `turn_03` sub-window **`226 ms`**, `turn_04` sub-window **`203 ms`**, total `turning` cue duration **`430 ms`** (configured `420 ms` + sub-frame rAF delta).

---

## 5. Full 174-Entry Asset Mapping & Discrepancy Report

Across all **`427`** verified files in `Muse_Baseline_174/Masters/public/assets`: **`398`** match [`assets/asset-registry.json`](assets/asset-registry.json) **1:1** (`0` extension-normalization hits), and **`29`** do not match an existing registry key.

| Category | Muse Approved (174) | Repo Registry (`1,150`) | Exact 1:1 | Contract Mismatches (Not Missing Art) | Missing Production Coverage (`75` Unproduced Manifest Entries) |
|---|---:|---:|---:|---|---|
| **VN Portraits** (`1664×2496`) | 77 (`8` masters + `69` expr) | 76 | **76** | **+1 extra**: `characters/hsiabo/vn/studying.png` (unreferenced in dialogue). *(Also `master.png` == `smile.png` byte-identical for `hsiabo` & `qvb`.)* | `0` principal VN portraits missing; `2` `dream_character` (`NOT_STARTED`) |
| **Backgrounds & POV** (`1920×1080`) | 24 (`22` VN + `2` POV) | 23 (`20` VN + `2` POV + `ui/title.webp`) | **6** (`2` POV + `bedroom_morning/night`, `classroom_morning/sunset`) | **18 unmatched VN BGs**: **14 naming/suffix mismatches** (`cafe.webp`↔`cafe_day.webp`, `corridor.webp`↔`school_corridor_day.webp`, `japanese_train_station.webp`↔`japan_station_day.webp`, `dream.webp`↔`dream_environment_night.webp`, etc. — resolvable via `--alias-map`) + **4 extra Muse BGs** not in registry (`classroom_afternoon`, `cinema_interior`, `shopping_mall`, `japanese_street`) | `3` registry keys unproduced (`amusement_park_day`, `mun_committee_day` not in Muse 249 manifest; `ui/title.webp` `title_key_art` `NOT_STARTED`) |
| **Chibi Sprites** (`256×256`) | 308 (`10` masters + `124` idle + `174` walk) | 560 (`160` idle + `240` walk + `160` Hsiabo special) | **298** (`31` idle + `29` walk seqs) | **10 extra `characters/*/chibi/master.png`** reference sheets. **Future schema mismatch** on `9` `NOT_STARTED` Hsiabo special anims: `52` directionless frames (`chibi/anim/*`) vs `160` 4-dir placeholders — see [`SPECIAL_ANIMATION_CONTRACT.md`](SPECIAL_ANIMATION_CONTRACT.md) | `9` idle seqs (`36` frames) + `11` walk seqs (`66` frames) across `big_j` NW, `melody` NE/NW, `npc_male_gray`, `npc_female_gray`; `9` Hsiabo special anims (`NOT_STARTED`) |
| **Rizz Frames** (`1024×1024`) | 18 (`6×3`: `qvb`, `big_c`, `big_a`) | 18 (`6×3`) | **18** | Code/spec gap resolved for QVB via `turn_04` sub-frame + engine timing (`fps: null`) | `0` missing (`18/18` `APPROVED`) |
| **Props / World / CGs** | 0 | 473 (`24` world, `24` props, `118` memories, `307` CGs) | **0** | Scope gap: Muse 249 tracks `12` iso concepts, `24` iso props, `7` milestone CGs (`NOT_STARTED`) | `24` `iso_prop`, `12` `iso_scene_concept`, `7` `cg_illustration` (`NOT_STARTED`) |

---

## 6. Visual Review & Screenshot Index (`tests/e2e/screenshots-v36b-pilot/`)

All screenshots were visually inspected via `read_file`. Alpha cutouts, daytime/nighttime contrast, dialogue-box spacing, chibi ground-shadow alignment, SE facing, and `0px` portrait expression lock all passed with `0` console/page/HTTP/external/missing-asset errors.

1. **VN Daytime Presentation**: [`01_vn_daytime_desktop.png`](tests/e2e/screenshots-v36b-pilot/01_vn_daytime_desktop.png) — `classroom_morning.desktop.webp` (`1920×1080`) + Hsiabo `neutral.desktop.webp` (`832×1248`, `vn-tone-light`); unimported `Big A` cleanly renders greybox SVG fallback.
2. **VN Nighttime Presentation**: [`02_vn_nighttime_desktop.png`](tests/e2e/screenshots-v36b-pilot/02_vn_nighttime_desktop.png) — `bedroom_night.desktop.webp` (`1920×1080`) + Hsiabo `neutral.desktop.webp` in `common.09` (`vn-tone-dark`).
3. **Same-Character Expressions (`0px` drift)**: [`03a_vn_hsiabo_neutral.png`](tests/e2e/screenshots-v36b-pilot/03a_vn_hsiabo_neutral.png), [`03b_vn_hsiabo_smile.png`](tests/e2e/screenshots-v36b-pilot/03b_vn_hsiabo_smile.png), [`03c_vn_hsiabo_embarrassed.png`](tests/e2e/screenshots-v36b-pilot/03c_vn_hsiabo_embarrassed.png) — identically `{ x: 732, y: 96, w: 277, h: 415 }` at `68%` anchor (`0px` shift), plus natural scene `smile` verified in `jj.mun.07`.
4. **Mobile Portrait VN (`390×844`)**: [`04_vn_mobile_portrait_390x844.png`](tests/e2e/screenshots-v36b-pilot/04_vn_mobile_portrait_390x844.png) — selects `neutral.mobile.webp` (`512×768`) + `classroom_morning.mobile.webp` (`1280×720`), `0` overflow.
5. **Chibi SE Idle & Walking**: [`05a_chibi_se_idle.png`](tests/e2e/screenshots-v36b-pilot/05a_chibi_se_idle.png) (`idle_01`), [`05b_chibi_se_walk.png`](tests/e2e/screenshots-v36b-pilot/05b_chibi_se_walk.png) (`walk_01`, anchor `[0.5, 0.875]`, clean shadow contact, returns to `idle_03` on keyup).
6. **World Exploration (Desktop & Mobile)**: [`06a_world_exploration_desktop.png`](tests/e2e/screenshots-v36b-pilot/06a_world_exploration_desktop.png) (`1280×720`), [`06b_world_exploration_mobile_390x844.png`](tests/e2e/screenshots-v36b-pilot/06b_world_exploration_mobile_390x844.png) (`390×844`, bottom dock + `44×44` D-pad, `0` overflow).
7. **QVB Rizz Progression**: [`07a_rizz_qvb_idle.png`](tests/e2e/screenshots-v36b-pilot/07a_rizz_qvb_idle.png) (`turn_00`), [`07b_rizz_qvb_turning_03.png`](tests/e2e/screenshots-v36b-pilot/07b_rizz_qvb_turning_03.png) (`turn_03`), [`07c_rizz_qvb_turning_04.png`](tests/e2e/screenshots-v36b-pilot/07c_rizz_qvb_turning_04.png) (`turn_04`), [`07d_rizz_qvb_turned_05.png`](tests/e2e/screenshots-v36b-pilot/07d_rizz_qvb_turned_05.png) (`turn_05`) over `classroom_forward.desktop.webp`.
8. **Greybox Fallback (`preferGreybox = true`)**: [`08_greybox_fallback_desktop.png`](tests/e2e/screenshots-v36b-pilot/08_greybox_fallback_desktop.png) — Phaser evicts WebP textures (`evictions: 10`), restores greybox SVG sprites & VN SVGs cleanly.

---

## 7. Performance & Memory Comparison (`v3.6A` vs. Real 24-File Pilot)

Measured in headless Chrome (`--use-gl=angle --use-angle=swiftshader`) comparing [`perf-v36a.json`](tests/e2e/screenshots-v36a/perf-v36a.json) vs. [`perf-v36b-pilot.json`](tests/e2e/screenshots-v36b-pilot/perf-v36b-pilot.json):

| Metric | v3.6A Baseline (Greybox Boot) | v3.6B Real Pilot (24 Assets Active) | Notes |
|---|---:|---:|---|
| `loadEventEndMs` | 1,005 ms | 1,123 ms | Comparable local Vite dist boot |
| `bedroom_1280x720` Avg / P95 Frame | 26.18 / 33.40 ms (38.2 FPS) | 22.86 / 33.40 ms (43.7 FPS) | Equivalent SwiftShader frame pacing |
| `bedroom_390x844` Avg / P95 Frame | 16.34 / 16.80 ms (61.2 FPS) | 16.60 / 16.80 ms (60.2 FPS) | Locked ~60 FPS mobile portrait |
| `classroom_1280x720` Avg / P95 Frame | 53.52* / 33.40 ms (`22.29` post-cache) | 58.68* / 33.40 ms (`24.02` post-cache) | *Immediate post-transition sample |
| JS Heap (`bedroom_1280` / `390` / `classroom`) | 26.44 / 29.42 / 32.07 MB | 28.89 / 27.86 / 34.69 MB | `+2.4–2.6 MB` with decoded WebPs |
| Phaser Texture Count & Est. GPU Memory | 10 (`0.462 MiB` SVG) | 10 (`2.500 MiB` real `256×256` WebP) | Matches v3.6A `2.500 MiB` WebP pilot |
| Scene Transition (`bedroom` / `classroom` / cached) | 10.9 / 17.0 / 2.5 ms | 2.8 / 18.6 / 2.7 ms | `576` cache hits post-cycle |
| Errors (`console` / `page` / `HTTP>=400` / `external` / `missing`) | `0 / 0 / 0 / 0 / 0` | `0 / 0 / 0 / 0 / 0` | Zero runtime or fallback errors |

---

## 8. Regression Suite Results

- `python3 tools/validate_handoff.py`: **PASS** (1,000 scenes, 1,150 registry keys, 1,150 SVGs, 0 errors).
- `pnpm run validate:content`: **PASS** (SHA-256 verified, 1,000 scenes, 6,859 lines, 32 endings, 1,150 registry keys, 0 errors).
- `pnpm run typecheck`: **PASS** (`4/4` workspace packages exit `0`).
- `pnpm run build`: **PASS** (`apps/game/dist` clean: 1,150 greybox SVGs + 32 runtime derivatives; zero `HSIABO_PRODUCTION/`, `11_PRIVATE_REFERENCES`, `reference/`, `scripts_readable/`, or `.private-staging/`).
- `pnpm run test`: **PASS** (`8/8` test files, `46/46` tests including new heuristic false-positive/misalignment, `resolveTurningFrameIdx`, and 24-file SHA256SUMS dry-run tests).
- `npx tsx scripts/run-balance-sim.ts`: **PASS** (45 runs across 30d/100d/365d × 5 policies × 3 difficulties, `0` `invErr`, `0` `impBlk`).
- `pnpm run test:e2e`: **PASS** (all 10 sections across 7 viewports `360×740`..`1920×1080` on `http://127.0.0.1:4173`, `0` errors).
- `node tests/e2e/capture-v36b-real-pilot.mjs`: **PASS** (all 8 real-art categories, timing checks, `preferGreybox` revert, `0` errors).

---

## 9. Future Incremental Import Procedure (Post-174 Batches)

1. **Keep `Muse_Baseline_174` Frozen**: Never overwrite, mutate, or assume Google Drive updates auto-sync into `/Users/quentinchih/Documents/HSIABO_PRODUCTION/02_GAME_ASSETS/Muse_Baseline_174`.
2. **Use a Separate Verified Staging Snapshot**: Stage each new Muse batch in a separate cumulative staging directory (or new versioned snapshot such as `Muse_Batch_<N>`), leaving `Muse_Baseline_174` untouched.
3. **Mandatory Pre-Sync Gate**: Before importing any new batch, verify:
   - `LATEST_HANDOFF.json`: `"sync_status": "complete"`, `"manifest_approved"` equals the expected batch count, and `"failed_uploads": []` / `"missing_files": []`.
   - Matching `BATCH_REPORTS/batch_*.md` and `asset_manifest.json` confirming every candidate entry is `APPROVED`.
   - `SHA256SUMS.txt` regenerated for the batch and passed via `--sha256-sums`.
4. **Dry-Run & Scope Control**: Run `node scripts/import-production-assets.mjs --source <staging>/public/assets --sha256-sums <staging>/SHA256SUMS.txt --alias-map <alias.json> --scope <batch_keys> --dry-run` and confirm `0` rejections, `0` duplicates, and complete animation sequences before writing derivatives.
5. **Idempotent Incremental Apply**: Run without `--force` targeting `assets/runtime` and `assets/production-pack.json`. Because the importer records `sourceSha256`, `pipelineConfigSha256`, and non-empty derivative `sha256` (`bytes > 12`), unchanged files from earlier batches are skipped (`skipped_idempotent`) without re-encoding.
6. **Post-Batch Verification**: Re-run `pnpm run build`, `pnpm run test`, `pnpm run test:e2e`, and visual browser checks for newly added assets, and ensure `preferGreybox` still reverts cleanly.
