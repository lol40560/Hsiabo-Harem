#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const srcAssetsDir = path.join(rootDir, 'assets');
const srcGreyboxDir = path.join(srcAssetsDir, 'greybox');
const srcRuntimeDir = path.join(srcAssetsDir, 'runtime');
const destAssetsDir = path.join(rootDir, 'apps', 'game', 'public', 'assets');
const destGreyboxDir = path.join(destAssetsDir, 'greybox');
const destRuntimeDir = path.join(destAssetsDir, 'runtime');
const destSwapDir = path.join(destAssetsDir, 'swap-sample');

function ensureCleanDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function copyRuntimeImages(srcDir, dstDir) {
  let count = 0;
  if (!fs.existsSync(srcDir)) return count;
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      count += copyRuntimeImages(srcPath, dstPath);
    } else if (entry.isFile() && /\.(webp|png)$/i.test(entry.name)) {
      fs.copyFileSync(srcPath, dstPath);
      count++;
    }
  }
  return count;
}

ensureCleanDir(destAssetsDir);
fs.mkdirSync(destGreyboxDir, { recursive: true });
fs.mkdirSync(destSwapDir, { recursive: true });

// Copy asset-registry.json
fs.copyFileSync(
  path.join(srcAssetsDir, 'asset-registry.json'),
  path.join(destAssetsDir, 'asset-registry.json')
);

// Copy production-pack.json overlay manifest (defaults to empty approved overlay until production import)
const productionPackPath = path.join(srcAssetsDir, 'production-pack.json');
if (fs.existsSync(productionPackPath)) {
  fs.copyFileSync(productionPackPath, path.join(destAssetsDir, 'production-pack.json'));
}

// Copy only .svg greybox files
const files = fs.readdirSync(srcGreyboxDir);
let svgCount = 0;
for (const file of files) {
  if (file.endsWith('.svg')) {
    fs.copyFileSync(path.join(srcGreyboxDir, file), path.join(destGreyboxDir, file));
    svgCount++;
  }
}

// Copy optimized runtime derivatives only (.webp / .png) if present in assets/runtime/
const runtimeCount = copyRuntimeImages(srcRuntimeDir, destRuntimeDir);

// Create a clean local swap-sample SVG for asset-swap QA verification
const swapSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="480" viewBox="0 0 320 480">
  <rect width="320" height="480" rx="18" fill="#FFE5EC" stroke="#E5A9BD" stroke-width="6"/>
  <circle cx="160" cy="170" r="70" fill="#B5A3D1" opacity="0.85"/>
  <rect x="75" y="255" width="170" height="150" rx="22" fill="#9DBCD8" opacity="0.85"/>
  <text x="160" y="54" text-anchor="middle" font-family="sans-serif" font-size="20" font-weight="bold" fill="#292638">SWAP VERIFIED</text>
  <text x="160" y="445" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#292638">Local Sample Asset Swap</text>
</svg>
`;
fs.writeFileSync(path.join(destSwapDir, 'swap_test_badge.svg'), swapSvg, 'utf8');

// Verify forbidden folders are never copied into public/
const forbidden = ['reference', 'scripts_readable', 'docs', 'source-masters', '.private-staging', 'HSIABO_PRODUCTION', '11_PRIVATE_REFERENCES'];
for (const item of forbidden) {
  if (
    fs.existsSync(path.join(rootDir, 'apps', 'game', 'public', item)) ||
    fs.existsSync(path.join(destAssetsDir, item))
  ) {
    console.error(`Forbidden folder found in public/: ${item}`);
    process.exit(1);
  }
}

console.log(
  `[sync:assets] Copied ${svgCount} greybox SVGs, ${runtimeCount} runtime derivatives, asset-registry.json, production-pack.json, and swap-sample/swap_test_badge.svg to apps/game/public/assets/`
);
