# PRODUCT.md — Hsiabo's Harem (Commercial Galgame & Campus Life Visual Novel)

## Product Identity
- **Genre & Mode**: Commercial Japanese Visual Novel & Interactive Campus Life Game (**Experience-first**, *not* a SaaS dashboard, productivity tool, or web form).
- **Primary Visual Obligation**: During visual novel scenes, the **storytelling stage IS the entire viewport** (`100%` full-bleed background artwork + prominent character portraits reaching `82–90%` screen height + integrated translucent dialogue overlay). Simulator chrome, status bars, sidebars, and detached opaque boxes must completely yield to the scene.
- **Impeccable Skill Mode**: `Experience` — the interface recedes behind artwork, typography, pacing, and emotional performance. Inherited web-app conventions (rounded dashboard cards, persistent top/side telemetry, heavy borders, CTA footer strips inside dialogue boxes) are explicitly rejected inside the VN surface.

## Approved Brand & Technical Guardrails (Non-Negotiable)
1. **Brand Palette Tokens Preserved**:
   - Sakura Pink `#E5A9BD` · Midnight Plum `#292638` · Warm Ivory `#FFF7EC` · School Sky `#9DBCD8` · Dream Lavender `#B5A3D1` · Hsiabo Gold `#E8C65B` + 8-character accent tokens (`--char-*`).
2. **Offline Font & Network Purity**:
   - Strictly zero external CDN/font requests (`externalRequests === []`). Use local/system CJK + Serif/Display font stacks (`PingFang TC`, `Hiragino Sans`, `Noto Sans TC`, `Hiragino Mincho ProN`, `Songti TC`, `Noto Serif TC`).
3. **Gameplay & Data Invariants**:
   - Preserve 100% of canonical dialogue text, choices, speaker/expression assignments, save compatibility, relationship math, minigames, reduced-motion accessibility, and production WebP asset pipeline (`AssetResolver` / `assets/production-pack.json`).
4. **Scope Separation**:
   - **v3.6B Classic (`vnProtoMode: 'classic'`)** remains the reversible default until owner approval of the **Project Sakura II** vertical slice.
