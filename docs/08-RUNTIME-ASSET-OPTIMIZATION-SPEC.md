# Runtime Asset Optimization Specification (`v3.6A`)

**Status**: Approved technical specification for v3.6A readiness; full production conversion deferred to v3.6B pending owner sign-off and verified Muse source masters.  
**Config Source**: [`config/asset-pipeline-spec.json`](../config/asset-pipeline-spec.json)  
**Benchmark Evidence**: [`reports/v36a-optimization-benchmark.json`](../reports/v36a-optimization-benchmark.json) (measured with `cwebp 1.6.0`, `dwebp`, and `ffmpeg 9.0.2` PSNR/SSIM + raw RGBA alpha inspection on deterministic high-res synthetic masters).

---

## 1. Core Engineering Principle: Compressed Transfer Size vs. Decoded GPU Memory

Compressed file size (`.png` / `.webp` bytes on disk or over HTTP) governs **download time and bundle size**, whereas **uncompressed RGBA dimensions (`width × height × 4` bytes)** govern **CPU decode cost and GPU texture VRAM**. Converting a `1664×2496` PNG (`~5–9 MiB` on disk) to a `1664×2496` lossy WebP shrinks disk size, **but still allocates `1664 × 2496 × 4 = 16,613,376 bytes (~15.84 MiB)` of decoded RGBA memory per sprite** in browser/WebGL memory. Three simultaneous VN speakers at native `1664×2496` would occupy **47.53 MiB** of decoded bitmap memory before counting the background!

Therefore, v3.6A pairs **per-kind format selection** with **responsive viewport resolution tiers** (`desktop` vs `mobile`).

---

## 2. Measured Optimization Benchmarks

### 2.1 Transparent VN Character Portraits (`1664×2496` RGBA Source Master)

VN portrait display height in CSS ([`apps/game/src/ui/styles/global.css`](../apps/game/src/ui/styles/global.css)) is `clamp(240px, 56dvh, 500px)` (up to `~500px` CSS / `1000px` at 2× DPR on desktop, and `~370px` CSS / `740px` at 2× DPR on mobile).

| Variant | Dimensions | Source Bytes | Compressed WebP Bytes | File Savings | Decoded RGBA (GPU/Bitmap) | RGB PSNR (dB) | SSIM | Alpha Max Diff | Alpha Mean Diff | Decision |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `1664×2496` lossless (`-exact`) | `1664×2496` | 1,264,562 | 655,024 | 48.20% | **15.844 MiB** | `inf` | 1.0000 | 0 | 0.0000 | Too heavy in GPU RAM (`15.84 MiB` each) |
| `1024×1536` `q90 α100 sharp_yuv` | `1024×1536` | 1,264,562 | 34,676 | 97.26% | **6.000 MiB** | 36.88 | 0.9677 | 21* | 0.0308 | Good archive intermediate, heavier than needed |
| `832×1248` lossless (`-exact`) | `832×1248` | 1,264,562 | 142,582 | 88.72% | **3.961 MiB** | 50.00 | 0.9973 | 14* | 0.0370 | High download cost (`5.6×` larger than `q90`) |
| **`832×1248` `q90 α100 sharp_yuv`** | **`832×1248`** | **1,264,562** | **25,232** | **98.00%** | **3.961 MiB** | **36.44** | **0.9682** | **14*** | **0.0370** | **Selected Desktop Runtime** (75% less GPU RAM) |
| `832×1248` `q80 α90 sharp_yuv` | `832×1248` | 1,264,562 | 19,818 | 98.43% | 3.961 MiB | 36.73 | 0.9596 | 14* | 0.0372 | Lower SSIM & risk of alpha haloing |
| **`512×768` `q88 α100 sharp_yuv`** | **`512×768`** | **1,264,562** | **13,846** | **98.91%** | **1.500 MiB** | **35.25** | **0.9511** | **17*** | **0.0421** | **Selected Mobile Runtime** (90.5% less GPU RAM) |

*\*Note: `alphaMaxDiff` on resized variants reflects edge sub-pixel filter differences between `cwebp -resize` and `ffmpeg lanczos`, not lossy alpha quantization (`alpha_q 100` preserves crisp edges; `alphaMeanDiff` is `0.037 / 255`).*

### 2.2 Opaque 16:9 VN/POV Backgrounds (`1920×1080` Source Master)

| Variant | Dimensions | Source Bytes | Compressed WebP Bytes | File Savings | Decoded RGBA | RGB PSNR (dB) | SSIM | Decision |
|---|---|---:|---:|---:|---:|---:|---:|---|
| `1920×1080` `q92 sharp_yuv` | `1920×1080` | 1,800,408 | 412,320 | 77.10% | 7.910 MiB | 41.39 | 0.9604 | High transfer weight |
| **`1920×1080` `q85 sharp_yuv`** | **`1920×1080`** | **1,800,408** | **167,236** | **90.71%** | **7.910 MiB** | **37.74** | **0.8912** | **Selected Desktop Runtime** |
| `1920×1080` `q72 sharp_yuv` | `1920×1080` | 1,800,408 | 24,958 | 98.61% | 7.910 MiB | 35.72 | 0.8169 | Visible banding on gradients |
| **`1280×720` `q82 sharp_yuv`** | **`1280×720`** | **1,800,408** | **14,726** | **99.18%** | **3.516 MiB** | **38.28** | **0.9189** | **Selected Mobile Runtime** (55.5% less GPU RAM) |

### 2.3 Chibi Overworld Sprites (`256×256` RGBA Source Master) & Atlas Suitability

| Variant | Dimensions | Source Bytes | Compressed WebP Bytes | File Savings | Decoded RGBA | RGB PSNR (dB) | SSIM | Alpha Max Diff | Decision |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| **`256×256` lossless (`-exact -z 6`)** | **`256×256`** | **1,001** | **308** | **69.23%** | **0.250 MiB** | **`inf`** | **1.0000** | **0** | **Selected Desktop & Mobile** |
| `256×256` lossy `q90 α100` | `256×256` | 1,001 | 1,536 | **-53.45% (larger!)** | 0.250 MiB | 22.34 | 0.9240 | 0 | **Rejected** — larger AND lower quality |
| `128×128` lossless (`-exact`) | `128×128` | 1,001 | 354 | 64.64% | 0.063 MiB | 42.62 | 0.9879 | 29 | Rejected — softens pixel silhouette & foot edge |

**Key Finding**: Converting `256×256` crisp chibi line-art to lossy WebP actually *inflates* file size by 53% compared to the source PNG while degrading linework (`22.34 dB`), whereas **lossless WebP (`-lossless -exact -z 6`) achieves `69.23%` smaller transfer size with `inf` PSNR and zero alpha distortion**.

**Texture Atlas Evaluation (`Hsiabo SE` 4-frame idle + 6-frame walk = 10 frames)**:
- 10 individual lossless WebPs: `3,058` bytes compressed, `2,621,440` bytes (`2.50 MiB`) decoded RGBA, 10 HTTP requests.
- 2 horizontal strip atlases (`1024×256` idle + `1536×256` walk): `1,246` bytes compressed (`59.25%` transfer savings), identical `2.50 MiB` decoded RGBA, 2 HTTP requests.
- **Architectural Recommendation**: Individual frames remain the active v3.6A runtime contract because `WorldScene` already caches per-frame `asset::` keys via `AssetResolver` (`10` frames = `2.50 MiB` GPU total, `2.3 ms` map transition). Horizontal strip atlases are worthwhile as an optional v3.6B optimization **only** for characters whose complete 4+6 frame sequences pass verification.

### 2.4 Rizz Minigame Frames (`1024×1024` RGBA Source Master)

| Variant | Dimensions | Source Bytes | Compressed WebP Bytes | Decoded RGBA | Notes |
|---|---|---:|---:|---:|---|
| `1024×1024` lossless (`-exact`) | `1024×1024` | 10,379 | 750 | 4.000 MiB | 6 frames = 24 MiB GPU if unscaled |
| **`512×512` `q90 α100 sharp_yuv`** | **`512×512`** | **10,379** | **1,932** | **1.000 MiB** | **Selected Runtime** (75% less GPU RAM for `height: 230px` display stage) |

---

## 3. Runtime Asset Budget, Loading Lifecycle & Cache Eviction

1. **Initial Download vs. Full Pack Size**:
   - Current v3.6A baseline initial transfer (bundle + greybox boot assets): **`~844 KB` transferred** (`~836 KB` encoded across 25–26 local requests; `0` external requests).
   - Target production boot budget (`core` loading group): **<= 10 MiB** initial download (hard cap 15 MiB). Full 279–627 production artwork pack (~517 MiB raw source masters) is projected at **~25–45 MiB** total compressed WebP derivatives across all loading groups — **never preloaded upfront**.
2. **Lazy Loading & Scene-Specific Preloading**:
   - **Phaser World (`WorldScene.ts`)**: Loads only props/NPCs/player frames needed for the active map, preloads the player's current facing `idle_00..03` + `walk_00..05` sequence (`10` textures = `2.50 MiB` at `256×256`), and preloads the new facing sequence on turn.
   - **Visual Novel (`VNOverlay.tsx`)**: Preloads the active scene background + upcoming `node + 1` / `node + 2` speaker portraits via `new Image({ decoding: 'async' })` only when `resolved.isApproved === true`.
   - **Loading Groups (`config/asset-pipeline-spec.json`)**: `core`, `home`, `school`, `city`, `vex`, `mun`, `japan`, `dreams`, `story`.
3. **Texture Cache Lifecycle & Memory Reclamation (`TextureCacheManager`)**:
   - Tracks every `asset::` Phaser texture with `{ width, height, estimatedGpuBytes, lastUsedTick, mapId, pinned }`.
   - Soft cache budgets enforced on map transitions:
     - **Desktop**: max `48` textures / `32 MiB` decoded RGBA.
     - **Mobile**: max `24` textures / `16 MiB` decoded RGBA.
   - Stale textures from previous maps or replaced asset overrides/greybox toggles are evicted **after** replacement textures bind (`evictStaleForKey` post-`setTexture`) to guarantee zero WebGL `glTexture` null-dereference races.
4. **Offline Compatibility**:
   - Zero external CDN requests (`externalRequests === []` enforced in Playwright E2E).
   - Relative `./assets/...` paths work cleanly in Vite web preview and future desktop offline bundles.
