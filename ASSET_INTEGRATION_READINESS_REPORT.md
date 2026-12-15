# HSIABO'S HAREM — v3.6A Production Asset Integration Readiness Report

**Milestone**: `v3.6A — Production Asset Integration Readiness`  
**Base Checkpoint Preserved**: `96538e8` (`v3.5 — Project Sakura: Game Experience`)  
**Scope Boundary**: Runtime asset import pipeline, optimization benchmark & budget, isolated synthetic integration pilot, character/animation integrity validation, UI gap manifest reconciliation, exact region-map artist topology, audio contracts, and regression verification. Zero gameplay expansion, zero v3.5 UI redesign, zero premature full-library replacement, zero unapproved audio integration, and zero access to private source photos.

---

## 1. Executive Summary & Four-Way Status Separation

### A. Completed Implementation
1. **Non-Destructive Production Asset Import Pipeline**: [`scripts/import-production-assets.mjs`](scripts/import-production-assets.mjs) + [`config/asset-pipeline-spec.json`](config/asset-pipeline-spec.json) + [`assets/production-pack.json`](assets/production-pack.json) (committed empty overlay; `assets/asset-registry.json` preserved untouched at 1,150 keys with `approvedPath: null`).
2. **Runtime Overlay & Responsive Resolver**: [`packages/content/src/assetResolver.ts`](packages/content/src/assetResolver.ts), [`packages/content/src/types.ts`](packages/content/src/types.ts), [`packages/content/src/index.ts`](packages/content/src/index.ts), [`apps/game/src/ui/components/AssetImage.tsx`](apps/game/src/ui/components/AssetImage.tsx), and [`apps/game/src/ui/components/BrandSlot.tsx`](apps/game/src/ui/components/BrandSlot.tsx) (`BrandSpriteStripSlot`, `preferGreybox` revert, `desktop`/`mobile` variants, resilient `onError` fallback).
3. **Phaser Texture Lifecycle & Memory Reclamation**: [`apps/game/src/world/textureCacheManager.ts`](apps/game/src/world/textureCacheManager.ts) integrated into [`apps/game/src/world/WorldScene.ts`](apps/game/src/world/WorldScene.ts) with LRU eviction, decoded RGBA GPU memory tracking, facing-sequence preloading, and safe post-bind stale-texture eviction (avoiding WebGL `glTexture` null-dereference races).
4. **VN Preloading & Portrait Aspect Stability**: [`apps/game/src/ui/vn/VNOverlay.tsx`](apps/game/src/ui/vn/VNOverlay.tsx) (next-2-nodes preloader, `data-portrait-anchor` / `data-portrait-key` telemetry) and [`apps/game/src/ui/styles/global.css`](apps/game/src/ui/styles/global.css) (`aspect-ratio: 2 / 3`, `.brand-spinner-strip` CSS `steps(4)`).
5. **Runtime Asset Optimization Spec & Benchmark Tooling**: [`scripts/benchmark-asset-optimization.mjs`](scripts/benchmark-asset-optimization.mjs), [`docs/08-RUNTIME-ASSET-OPTIMIZATION-SPEC.md`](docs/08-RUNTIME-ASSET-OPTIMIZATION-SPEC.md), and [`reports/v36a-optimization-benchmark.json`](reports/v36a-optimization-benchmark.json).
6. **UI Asset Contract & Region Map Topology**: [`UI_ASSET_GAP_MANIFEST.json`](UI_ASSET_GAP_MANIFEST.json) (v1.2.0), [`config/region-map-topology.json`](config/region-map-topology.json), and [`docs/09-REGION-MAP-ARTIST-SPECS.md`](docs/09-REGION-MAP-ARTIST-SPECS.md) (1:1 parity across all 24 maps & `config/world-layouts.json` portals + resolved loading spinner format).
7. **Audio Readiness Contract & Bus Engine**: [`config/audio-contract.json`](config/audio-contract.json), [`docs/10-AUDIO-INTEGRATION-CONTRACT.md`](docs/10-AUDIO-INTEGRATION-CONTRACT.md), and [`apps/game/src/audio/soundEngine.ts`](apps/game/src/audio/soundEngine.ts) (5 Web Audio buses, 20 SFX IDs, 14 BGM contexts, gesture unlock, visibility pause/resume, save/load fade hooks).
8. **Synthetic Pilot Fixtures & Sync Guard**: [`scripts/generate-pilot-fixtures.mjs`](scripts/generate-pilot-fixtures.mjs), [`scripts/run-synthetic-pilot.mjs`](scripts/run-synthetic-pilot.mjs), [`scripts/sync-assets.mjs`](scripts/sync-assets.mjs), and updated [`.gitignore`](.gitignore).

### B. Successful Tests & Verified Measurements
- `python3 tools/validate_handoff.py`: **PASS** (1,000 scenes, 1,150 registry keys, 1,150 SVGs, 0 errors).
- `pnpm run validate:content`: **PASS** (all SHA-256 hashes matched, 1,000 scenes, 6,859 lines, 32 endings, 1,150 registry keys, 0 errors).
- `pnpm run typecheck`: **PASS** (4/4 TypeScript workspace projects exit `0`).
- `pnpm run build`: **PASS** (`apps/game/dist` clean, zero `reference/` or `scripts_readable/` or `.private-staging/`).
- `pnpm run test`: **PASS** (8/8 files, 43/43 tests including [`tests/asset-readiness-v36a.test.ts`](tests/asset-readiness-v36a.test.ts)).
- `npx tsx scripts/run-balance-sim.ts`: **PASS** (45 runs, 0 `invErr`, 0 `impBlk`).
- `pnpm run benchmark:assets`: **PASS** ([`reports/v36a-optimization-benchmark.json`](reports/v36a-optimization-benchmark.json)).
- `pnpm run pilot:synthetic`: **PASS** (dry-run 15/15 accepted, apply 15/15 encoded at `96.08%` compression savings, idempotent re-run `0` encoded / `15` skipped).
- `pnpm run test:e2e`: **PASS** (all 10 sections across 7 viewports `360×740`..`1920×1080`, 0 errors).
- `node tests/e2e/capture-v36a-readiness.mjs`: **PASS** (7 viewports + baseline perf + isolated synthetic WebP browser pilot + visual inspection of [`tests/e2e/screenshots-v36a/`](tests/e2e/screenshots-v36a/), 0 console/page/HTTP/external errors).

### C. Unavailable Source Assets (Muse Production Tree & Audio)
- **Muse Unpacked 144/249 Production Tree & 123/249 Asset ZIP**: Not present inside this repository workspace (`assets/` contains only `asset-registry.json` and the `1,150` programmatic greybox SVGs; no `.zip` or unpacked Muse output exists in accessible project storage).
- **Private Reference Photos**: The external `hsiabo-production-kit/Character Reference Photos` folder was intentionally untouched per non-fabrication and privacy rules.
- **Audio Candidates (`91 SFX` / `57 BGM`)**: Not accessible and not cleared for release; remain excluded.

### D. Pending Owner Approvals
1. All `21` entries in [`UI_ASSET_GAP_MANIFEST.json`](UI_ASSET_GAP_MANIFEST.json) v1.2.0 (`10` Branding Pack deliverables, `4` illustrated region maps, `3` Phone OS wallpapers, and `4` UI ornaments where CSS/SVG implementation is recommended pending owner sign-off).
2. Unresolved Rizz frame specification (`turn_04.png` usage & source animation FPS/registration metadata — see Section 6).
3. Rights clearance & owner sign-off for audio BGM/SFX candidates prior to v3.6B.
4. Owner review of final Muse character/background artwork before switching `assets/production-pack.json` on for players.

---

## 2. Production Asset Import Pipeline Architecture

[`scripts/import-production-assets.mjs`](scripts/import-production-assets.mjs) implements non-destructive ingestion from a private staging directory (`.private-staging/muse-source`) into runtime WebP derivatives (`assets/runtime/`) overlaid via `assets/production-pack.json`:

- **Source Master Protection**: Rejects `source === outDir`, overlapping paths, traversal (`..`), symlinks escaping `--source`, and forbidden directories (`reference`, `scripts_readable`, `docs`, `Character Reference Photos`). Never overwrites or modifies source files (verified via SHA-256 pre/post equality in unit tests).
- **Validation Gates**:
  1. Actual container/codec dimensions (`ffprobe`) matched against `config/asset-pipeline-spec.json`.
  2. Real alpha transparency (`ffmpeg` RGBA decode, `transparentRatio >= 0.05`) + **painted checkerboard detection** (rejects opaque corner grids).
  3. Chibi foot anchor measurement (`(footX, footY)` within `128±8, 224±6` on `256×256` canvas).
  4. VN portrait multi-expression lower-torso centroid drift check (`<= 4px` against character `master.png` / `neutral.png`).
  5. Animation sequence completeness (`idle` 4, `walk` 6, `scratch` 8, `rizz` 6).
  6. Duplicate source collision detection & missing-key accounting (never fabricates or silently substitutes missing assets).
- **Provenance & Idempotency**: Records `sourceSha256`, `pipelineConfigSha256`, and derivative `sha256` without emitting absolute OS paths; supports `--dry-run`, `--scope`, `--alias-map`, and incremental/idempotent skips when hashes match.

---

## 3. Runtime Image Optimization Summary

Full benchmark tables and rationale are documented in [`docs/08-RUNTIME-ASSET-OPTIMIZATION-SPEC.md`](docs/08-RUNTIME-ASSET-OPTIMIZATION-SPEC.md) ([`reports/v36a-optimization-benchmark.json`](reports/v36a-optimization-benchmark.json)):

- **VN Portraits (`1664×2496` source → `832×1248` desktop / `512×768` mobile)**: Desktop `q90 α100 sharp_yuv` reduces compressed transfer by **98.00%** (`1,264,562 B → 25,232 B`) and cuts decoded RGBA bitmap memory by **75.0%** (`15.844 MiB → 3.961 MiB`, SSIM `0.9682`). Mobile `512×768` (`13,846 B`) cuts decoded RGBA memory by **90.5%** (`1.500 MiB`).
- **Chibi Sprites (`256×256` source → `256×256` lossless WebP `-exact -z 6`)**: Shrinks file size by **69.23%** (`1,001 B → 308 B`) with **`inf` PSNR, `1.0000` SSIM, and `0` alpha error**, whereas lossy `q90 α100` *inflated* size to `1,536 B` (`-53.45%`) while degrading linework (`22.34 dB`).
- **Backgrounds (`1920×1080` source → `1920×1080` `q85` desktop / `1280×720` `q82` mobile)**: Desktop achieves **90.71%** file savings (`7.910 MiB` decoded RGBA); mobile achieves **99.18%** file savings and **55.5%** less decoded RGBA (`3.516 MiB`).
- **Rizz Frames (`1024×1024` source → `512×512` `q90 α100`)**: Reduces decoded RGBA from `4.000 MiB` to `1.000 MiB` per frame (`6` frames = `6.000 MiB` vs `24.000 MiB`).

---

## 4. Isolated Synthetic Asset Pilot Results

Because Muse's local unpacked 144/249 folder is external and inaccessible, the full pipeline and browser runtime were validated end-to-end using isolated synthetic PNG masters (`.private-staging/pilot-synthetic-masters/`, `15` files = `1` VN background + `1` VN master + `3` VN expressions + `4` chibi SE idle + `6` chibi SE walk):

1. **Dry-Run (`reports/v36a-synthetic-dry-run-report.json`)**: `15/15` accepted, `0` encoded, `0` rejected, `0` incomplete sequences, `0px` portrait torso drift across `master`/`neutral`/`smile`/`embarrassed`.
2. **Apply (`reports/v36a-synthetic-import-report.json`)**: `6,918,503 B` source PNGs compressed to **`271,520 B` desktop WebP (`96.08%` savings)** and **`73,346 B` mobile WebP**; decoded RGBA totaled `26.25 MiB` desktop / `12.02 MiB` mobile.
3. **Idempotency (`reports/v36a-synthetic-idempotent-report.json`)**: Re-run encoded **`0` files** and skipped **`15/15`** idempotently.
4. **Browser Pilot (`tests/e2e/capture-v36a-readiness.mjs`)**:
   - **VN Desktop (`1280×720`)**: Loaded `classroom_morning.desktop.webp` (`1920×1080`) + `hsiabo/vn/neutral.desktop.webp` (`832×1248`). Across `neutral`, `smile`, and `embarrassed`, Hsiabo's rendered bounding box remained identically `{ x: 732, y: 96, w: 277, h: 415 }` (`0px` drift) at anchor `68%`.
   - **VN Mobile (`390×844`)**: Automatically selected `neutral.mobile.webp` (`512×768`) + `classroom_morning.mobile.webp` (`1280×720`), zero clipping/overflow.
   - **Phaser World (`1280×720`)**: Verified `playerAnchor: [0.5, 0.875]`, SE movement `(1, 10) → (3, 10)` triggered `walk_01`, key release cleanly restored `idle_02`, decoded GPU texture memory tracked at `2.50 MiB` across `10` active `256×256` WebP frames, and toggling `preferGreybox` ON evicted the WebP textures (`evictions: 20`) and restored greybox SVGs (`0.462 MiB`).

---

## 5. Before (v3.5) vs. After (v3.6A) Performance Measurements

Measured in headless Chrome (`--use-gl=angle --use-angle=swiftshader`) against `http://127.0.0.1:4173` ([`perf-v35.json`](tests/e2e/screenshots-v35/perf-v35.json) vs [`perf-v36a.json`](tests/e2e/screenshots-v36a/perf-v36a.json)):

| Metric | v3.5 Baseline | v3.6A Readiness | Notes |
|---|---:|---:|---|
| Initial Load (`loadEventEndMs`) | 1,059 ms | 1,005 ms | Local Vite single-bundle build |
| Initial Asset/App Transfer Size | Not recorded in v3.5 | 843,983 B (836,183 B encoded; 25 reqs) | Baseline greybox boot |
| `bedroom_390x844` Avg / P95 Frame | 16.59 / 16.70 ms (60.3 FPS) | 16.34 / 16.80 ms (61.2 FPS) | Comparable SwiftShader timing |
| `bedroom_1280x720` Avg / P95 Frame | 22.91 / 33.40 ms (43.7 FPS) | 26.18 / 33.40 ms (38.2 FPS) | Comparable SwiftShader jitter |
| `classroom_1280x720` Avg / P95 Frame | 22.24 / 33.40 ms (45.0 FPS) | 53.52* / 33.40 ms | *Immediate post-transition sample; `22.29 ms` (44.9 FPS) post-cache |
| JS Heap (`bedroom_1280x720` / `390x844` / `classroom`) | 27.49 / 26.68 / 30.26 MB | 26.44 / 29.42 / 32.07 MB | Within ~2 MB |
| Phaser Texture Count | 4 | 10 | Preloads facing `idle_00..03` + `walk_00..05` |
| Est. Decoded Texture Memory | Not tracked in v3.5 | 0.462 MiB (greybox) / 2.500 MiB (WebP pilot) | Tracked live via `TextureCacheManager` |
| Scene Transition Latency | Not tracked in v3.5 | 10.9 ms (`bedroom`), 17.0 ms (`classroom`), 2.5 ms (cached) | Fast cache-hit reuse (`558` hits) |
| Missing-Asset Fallback & Runtime Errors | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 | `consoleErrors`, `pageErrors`, `failedHttp`, `externalRequests` |

---

## 6. Muse Count Reconciliation, Rizz Unresolved Gaps & Next-Milestone Handoff

### 6.1 Inventory Count Reconciliation (Muse Report vs. Repository Registry)
| Category | Muse Reported | Registry (`asset-registry.json`) | Reconciliation |
|---|---:|---:|---|
| VN Portraits (`1664×2496`) | 77 files | **76** (`13` Hsiabo + `9 × 7` cast) | **+1 extra file in Muse tree** (likely a non-canonical variant, duplicate alias, or extra expression; must be inspected & mapped or flagged via `--alias-map` during v3.6B import). |
| Chibi Frames (`256×256`) | 160 files | **560** (`200` Hsiabo + `40 × 9` cast/NPCs) | **-400 remaining**: Muse has produced ~28.6% of chibi frames (160/560); missing frames will gracefully fall back to greybox SVGs per-key without breaking builds. |
| Rizz Frames (`1024×1024`) | 18 files | **18** (`6 × 3` for `qvb`, `big_c`, `big_a`) | Exact 18/18 count match. |
| Backgrounds (`1920×1080`) | 24 files | **22** (`20` VN + `2` POV) + `ui/title.webp` = **23** | **+1 or +2 extra** in Muse tree; inspect against `backgrounds/*` and `ui/title.webp` during v3.6B ingest. |
| Branding / Sakura UI | 0 / 83 & 0 / 11 | `1` (`ui/title.webp`) + `21` in `UI_ASSET_GAP_MANIFEST.json` v1.2.0 | Pending owner sign-off and Muse production. |

### 6.2 Unresolved Rizz Animation Requirements (Documented for v3.6B)
1. **Unused Frame `turn_04.png` (`LOOKING BACK`)**: [`RizzMinigame.tsx`](apps/game/src/ui/minigames/RizzMinigame.tsx) currently maps cues to frames `0` (`idle`), `1` (`holding_safe`), `2` (`warning`), `3` (`turning`), and `5` (`turned`), skipping `turn_04.png`. v3.6B must decide whether `turning` interpolates `3 → 4 → 5` or `4` represents a fast-reverse / half-turn sub-step.
2. **Undocumented Source FPS & Registration Offset**: Muse's 18 Rizz PNGs have no documented source FPS or eye-anchor coordinates (`1024×1024` centered vs desk-cropped). Frame registration and transition cadence must be inspected on the actual Muse PNGs in v3.6B before changing `RizzMinigame.tsx` timing.

### 6.3 Exact Muse Handoff Files Required for Real Pilot (v3.6B Entry)
To run the real-art pilot through `pnpm run import:assets`, supply approved source masters matching these exact canonical paths (or supply an `--alias-map` JSON):
1. `backgrounds/vn/classroom_morning.png` (or `.webp`, `1920×1080`, opaque)
2. `characters/hsiabo/vn/master.png` (`1664×2496`, RGBA)
3. `characters/hsiabo/vn/neutral.png`, `smile.png`, `embarrassed.png` (`1664×2496`, RGBA, torso aligned within `<= 4px` of `master.png`)
4. `characters/hsiabo/chibi/se/idle_00.png` .. `idle_03.png` (`256×256`, RGBA, foot anchor `128±8, 224±6`)
5. `characters/hsiabo/chibi/se/walk_00.png` .. `walk_05.png` (`256×256`, RGBA, foot anchor `128±8, 224±6`)
6. `characters/qvb/rizz/turn_00.png` .. `turn_05.png` (`1024×1024`, RGBA) + documented Rizz registration & FPS note.
