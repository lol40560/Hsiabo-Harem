# Hsiabo's Harem — Local Greybox Preview Guide

## Quick Commands (pnpm workspace)
```bash
pnpm install
pnpm run sync:assets        # Copies greybox SVGs & asset-registry.json to apps/game/public/assets/
pnpm run validate:content   # Verifies SHA-256 hashes, 307 scenes, 1150 registry keys, flag coverage
pnpm run typecheck          # Typechecks all workspace packages
pnpm run test               # Runs Vitest unit & acceptance suite
pnpm run build              # Builds packages and Vite web bundle (apps/game/dist/)
pnpm run test:e2e           # Runs headless Chrome E2E & responsive screenshots (requires preview server or script)
pnpm run dev                # Starts live local preview at http://127.0.0.1:5173/
```

## Asset Registry & Replacement Contract
- **Canonical Asset Registry**: `assets/asset-registry.json` (synced to `apps/game/public/assets/asset-registry.json`).
- **Greybox Placeholders**: `assets/greybox/*.svg` (synced to `apps/game/public/assets/greybox/`).
- **Runtime Resolver**: `packages/content/src/assetResolver.ts` (`AssetResolver.resolve(logicalKey)`).
  - Never hardcode `.svg`/`.png`/`.webp` paths in gameplay, dialogue, maps, or save snapshots.
  - When approved Muse artwork is ready, inspect files, verify alpha/dimensions, place them in served assets, and set `approvedPath` on the matching logical key in `assets/asset-registry.json`, then run `pnpm run sync:assets`.
  - **Live QA Asset Swap & Developer Mode**: Developer grids, internal IDs, and QA tools are hidden in standard play. Open the in-game right toolbar -> `Menu` -> `遊戲設定` -> toggle `啟用開發者模式` to unlock `QA / 資源替換工具` (`Asset Swap 與貼圖監測` to swap `characters/qvb/vn/neutral.png` or `world/props/bed.png` live to `./assets/swap-sample/swap_test_badge.svg`) and `顯示 2.5D 世界除錯網格、座標與物件內部 ID`.

## Local Preview vs Production
- Saves live locally in browser IndexedDB (`HsiaboHaremLocalDB`, 10 independent slots, 3 checkpoints/slot).
- Demo invite code: `HSIABO-DEMO` (local preview only).
- `supabase/migrations/0001_initial_schema.sql` contains the future relational schema & RLS policies when owner-configured deployment is authorized.
