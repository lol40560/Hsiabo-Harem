#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const FORBIDDEN_PATH_SEGMENTS = new Set([
  'reference',
  'scripts_readable',
  'docs',
  'character reference photos',
  'node_modules',
  '.git'
]);

const SUPPORTED_IMAGE_EXTS = new Set(['.png', '.webp', '.jpg', '.jpeg']);

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sha256File(filePath) {
  return sha256Buffer(fs.readFileSync(filePath));
}

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function validateSafeSubpath(baseDir, candidatePath, label) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(candidatePath);
  if (resolvedTarget !== resolvedBase && !resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error(`Unsafe ${label} path escapes base directory: ${toPosix(path.relative(ROOT_DIR, resolvedTarget))}`);
  }
  const relParts = toPosix(path.relative(resolvedBase, resolvedTarget)).toLowerCase().split('/');
  for (const seg of relParts) {
    if (seg === '..' || FORBIDDEN_PATH_SEGMENTS.has(seg)) {
      throw new Error(`Forbidden path segment "${seg}" in ${label}`);
    }
  }
  return resolvedTarget;
}

function walkSourceFiles(sourceDir) {
  const results = [];
  const baseReal = fs.realpathSync(sourceDir);

  function visit(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      if (FORBIDDEN_PATH_SEGMENTS.has(entry.name.toLowerCase())) {
        throw new Error(`Forbidden directory detected inside source tree: ${entry.name}`);
      }
      const fullPath = path.join(dir, entry.name);
      const stat = fs.lstatSync(fullPath);
      if (stat.isSymbolicLink()) {
        const real = fs.realpathSync(fullPath);
        if (!real.startsWith(baseReal + path.sep)) {
          throw new Error(`Symlink escapes source root: ${entry.name}`);
        }
      }
      if (entry.isDirectory()) {
        visit(fullPath);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (SUPPORTED_IMAGE_EXTS.has(ext)) {
          results.push({
            fullPath,
            relPath: toPosix(path.relative(sourceDir, fullPath))
          });
        }
      }
    }
  }

  visit(sourceDir);
  return results;
}

function resolveCanonicalKey(relPath, registryEntries, uiSlotSpecs, aliasMap, spec) {
  if (registryEntries[relPath] || uiSlotSpecs[relPath]) {
    return { logicalKey: relPath, via: 'exact' };
  }
  if (aliasMap && aliasMap[relPath]) {
    const target = aliasMap[relPath];
    if (registryEntries[target] || uiSlotSpecs[target]) {
      return { logicalKey: target, via: 'alias_map' };
    }
  }
  // Support matching .png/.jpg source files for .webp logical keys (e.g. backgrounds/vn/classroom_morning.png -> .webp)
  const ext = path.extname(relPath);
  const stem = relPath.slice(0, relPath.length - ext.length);
  if (registryEntries[stem] || uiSlotSpecs[stem]) {
    return { logicalKey: stem, via: 'extension_normalized' };
  }
  for (const candidateExt of ['.png', '.webp']) {
    const cand = `${stem}${candidateExt}`;
    if (registryEntries[cand] || uiSlotSpecs[cand]) {
      return { logicalKey: cand, via: 'extension_normalized' };
    }
  }
  // Support Muse filename aliases in characters/{id}/vn/{alias}.{ext}
  const vnMatch = relPath.match(/^characters\/([^/]+)\/vn\/([^/]+)\.(png|webp|jpg|jpeg)$/i);
  if (vnMatch) {
    const [, charId, baseName] = vnMatch;
    const mapped = spec.museAliasPatterns?.portraitFilenameAliases?.[baseName.toLowerCase()];
    if (mapped) {
      const cand = `characters/${charId}/vn/${mapped}`;
      if (registryEntries[cand]) {
        return { logicalKey: cand, via: 'portrait_alias' };
      }
    }
  }
  // Support Rizz filename aliases
  const rizzMatch = relPath.match(/^characters\/([^/]+)\/rizz\/([^/]+)\.(png|webp|jpg|jpeg)$/i);
  if (rizzMatch) {
    const [, charId, baseName] = rizzMatch;
    const mapped = spec.museAliasPatterns?.rizzFilenameAliases?.[baseName.toLowerCase()];
    if (mapped) {
      const cand = `characters/${charId}/rizz/${mapped}`;
      if (registryEntries[cand]) {
        return { logicalKey: cand, via: 'rizz_alias' };
      }
    }
  }
  return null;
}

function probeImageMetadata(filePath) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height,pix_fmt', '-of', 'json', filePath],
    { encoding: 'utf8' }
  );
  const parsed = JSON.parse(out);
  const stream = parsed.streams?.[0];
  if (!stream) {
    throw new Error('ffprobe returned no video/image stream');
  }
  return {
    codec: stream.codec_name,
    width: Number(stream.width),
    height: Number(stream.height),
    pixFmt: String(stream.pix_fmt || '')
  };
}

function decodeRgbaPixels(filePath, width, height) {
  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', filePath, '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1'],
    { maxBuffer: width * height * 4 + 65536 }
  );
  if (raw.length < width * height * 4) {
    throw new Error(`Decoded RGBA buffer shorter than expected (${raw.length} < ${width * height * 4})`);
  }
  return raw;
}

function analyzeRgbaPixels(rgba, width, height, kind, spec) {
  const totalPixels = width * height;
  let transparentPixels = 0;
  let opaquePixels = 0;

  // For chibi foot anchor & VN torso alignment
  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;
  let opaqueSumX = 0;

  // Lower torso band (bottom 45% of portrait)
  const torsoMinY = Math.floor(height * 0.55);
  let torsoSumX = 0;
  let torsoCount = 0;
  let torsoMaxY = -1;

  for (let y = 0; y < height; y += 1) {
    const rowOff = y * width * 4;
    for (let x = 0; x < width; x += 1) {
      const idx = rowOff + x * 4;
      const a = rgba[idx + 3];
      if (a < 250) {
        transparentPixels += 1;
      }
      if (a >= 128) {
        opaquePixels += 1;
        opaqueSumX += x;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (y >= torsoMinY) {
          torsoSumX += x;
          torsoCount += 1;
          if (y > torsoMaxY) torsoMaxY = y;
        }
      }
    }
  }

  const transparentRatio = transparentPixels / totalPixels;

  // Painted checkerboard detection on top corners (32x32 sample blocks) when opaque everywhere
  let paintedCheckerboard = false;
  if (transparentRatio < 0.01 && width >= 64 && height >= 64) {
    const sampleCorner = (startX, startY) => {
      const lumaSet = new Set();
      let neutralCount = 0;
      let transitions = 0;
      let prevLuma = -1;
      for (let y = startY; y < startY + 32; y += 1) {
        for (let x = startX; x < startX + 32; x += 1) {
          const i = (y * width + x) * 4;
          const r = rgba[i];
          const g = rgba[i + 1];
          const b = rgba[i + 2];
          if (Math.abs(r - g) <= 4 && Math.abs(g - b) <= 4) {
            neutralCount += 1;
          }
          const luma = Math.round((r + g + b) / 3);
          lumaSet.add(Math.round(luma / 8) * 8);
          if (prevLuma !== -1 && Math.abs(luma - prevLuma) >= 24) {
            transitions += 1;
          }
          prevLuma = luma;
        }
      }
      return neutralCount > 900 && lumaSet.size === 2 && transitions >= 16;
    };
    if (sampleCorner(0, 0) || sampleCorner(width - 32, 0)) {
      paintedCheckerboard = true;
    }
  }

  // Chibi foot anchor measurement (bottom 25-row two-foot isometric stance band + full-body centroid)
  let chibiFoot = null;
  if (kind === 'sprite' && opaquePixels > 0 && maxY >= 0) {
    const bandTop = Math.max(0, maxY - 24);
    let footSumX = 0;
    let footCount = 0;
    for (let y = bandTop; y <= maxY; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const a = rgba[(y * width + x) * 4 + 3];
        if (a >= 128) {
          footSumX += x;
          footCount += 1;
        }
      }
    }
    const footX = footCount > 0 ? Math.round(footSumX / footCount) : Math.round((minX + maxX) / 2);
    const footY = maxY + 1; // bottom pixel edge
    const bodyCenterX = Math.round(opaqueSumX / opaquePixels);
    chibiFoot = { footX, footY, bodyCenterX };
  }

  // Portrait gesture-invariant registration metrics (head crown + central torso core)
  let portraitRegistration = null;
  if (kind === 'portrait' && torsoCount > 0) {
    const crownMaxY = Math.min(height - 1, minY + Math.floor(height * 0.14));
    const coreMinX = Math.floor(width * 0.25);
    const coreMaxX = Math.floor(width * 0.75);
    const coreMinY = Math.floor(height * 0.5);
    const coreMaxY = Math.floor(height * 0.95);
    let crownSumX = 0;
    let crownCount = 0;
    let coreSumX = 0;
    let coreCount = 0;
    for (let y = minY; y <= Math.max(crownMaxY, coreMaxY); y += 1) {
      const rowOff = y * width * 4;
      const inCrown = y <= crownMaxY;
      const inCoreY = y >= coreMinY && y <= coreMaxY;
      if (!inCrown && !inCoreY) continue;
      for (let x = 0; x < width; x += 1) {
        if (rgba[rowOff + x * 4 + 3] >= 128) {
          if (inCrown) {
            crownSumX += x;
            crownCount += 1;
          }
          if (inCoreY && x >= coreMinX && x <= coreMaxX) {
            coreSumX += x;
            coreCount += 1;
          }
        }
      }
    }
    const crownCenterX = crownCount > 0 ? crownSumX / crownCount : torsoSumX / torsoCount;
    const coreTorsoCenterX = coreCount > 0 ? coreSumX / coreCount : torsoSumX / torsoCount;
    portraitRegistration = {
      crownCenterX: Number(crownCenterX.toFixed(2)),
      coreTorsoCenterX: Number(coreTorsoCenterX.toFixed(2)),
      torsoCenterX: Number((torsoSumX / torsoCount).toFixed(2)),
      topY: minY,
      torsoBottomY: torsoMaxY + 1,
      bbox: { minX, maxX, minY, maxY }
    };
  }

  return {
    transparentRatio: Number(transparentRatio.toFixed(4)),
    hasAlphaPixels: transparentRatio >= (spec.sourceMasterRules?.alphaTransparentRatioMin ?? 0.05),
    paintedCheckerboard,
    opaquePixels,
    bbox: opaquePixels > 0 ? { minX, maxX, minY, maxY } : null,
    chibiFoot,
    portraitRegistration
  };
}

function encodeWebpDerivative(srcPath, destPath, variantSpec, srcWidth, srcHeight) {
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  const tmpPath = `${destPath}.tmp.webp`;
  const args = [];
  if (variantSpec.lossless) {
    args.push('-lossless', '-z', '6', '-m', String(variantSpec.method ?? 6), '-q', '100');
  } else {
    args.push(
      '-q',
      String(variantSpec.quality ?? 88),
      '-alpha_q',
      String(variantSpec.alphaQuality ?? 100),
      '-m',
      String(variantSpec.method ?? 6)
    );
    if (variantSpec.sharpYuv) {
      args.push('-sharp_yuv');
    }
  }
  if (variantSpec.width !== srcWidth || variantSpec.height !== srcHeight) {
    args.push('-resize', String(variantSpec.width), String(variantSpec.height));
  }
  args.push('-quiet', srcPath, '-o', tmpPath);

  let encodedOk = false;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      if (fs.existsSync(tmpPath)) fs.rmSync(tmpPath, { force: true });
      execFileSync('cwebp', args, { stdio: 'pipe' });
      const st = fs.existsSync(tmpPath) ? fs.statSync(tmpPath) : null;
      if (st && st.size > 12) {
        const probed = probeImageMetadata(tmpPath);
        if (probed.width === variantSpec.width && probed.height === variantSpec.height) {
          encodedOk = true;
          break;
        }
      }
    } catch {
      // Retry once before failing
    }
  }
  if (!encodedOk) {
    if (fs.existsSync(tmpPath)) fs.rmSync(tmpPath, { force: true });
    throw new Error(`cwebp failed to produce non-empty ${variantSpec.width}x${variantSpec.height} WebP for ${path.basename(destPath)}`);
  }
  fs.renameSync(tmpPath, destPath);
}

function resolveLoadingGroup(logicalKey, spec) {
  const groups = spec.loadingGroups ?? {};
  for (const [groupName, cfg] of Object.entries(groups)) {
    for (const pat of cfg.patterns ?? []) {
      if (pat.endsWith('*')) {
        if (logicalKey.startsWith(pat.slice(0, -1))) return groupName;
      } else if (logicalKey === pat) {
        return groupName;
      }
    }
  }
  if (logicalKey.startsWith('characters/')) return 'school';
  if (logicalKey.startsWith('world/props/memories') || logicalKey.startsWith('memory.')) return 'core';
  if (logicalKey.startsWith('world/')) return 'school';
  return 'core';
}

function deriveTargetPaths(logicalKey, outDir, basePrefix) {
  const noExt = logicalKey.replace(/\.(png|webp|jpg|jpeg|svg)$/i, '');
  const desktopRel = `${noExt}.desktop.webp`;
  const mobileRel = `${noExt}.mobile.webp`;
  return {
    desktopAbs: path.join(outDir, desktopRel),
    mobileAbs: path.join(outDir, mobileRel),
    desktopUrl: `${basePrefix.replace(/\/?$/, '/')}${toPosix(desktopRel)}`,
    mobileUrl: `${basePrefix.replace(/\/?$/, '/')}${toPosix(mobileRel)}`
  };
}

export async function runAssetImport(options = {}) {
  const sourceDir = path.resolve(ROOT_DIR, options.source ?? '.private-staging/muse-source');
  const outDir = path.resolve(ROOT_DIR, options.outDir ?? 'assets/runtime');
  const manifestPath = path.resolve(ROOT_DIR, options.manifest ?? 'assets/production-pack.json');
  const reportPath = options.report ? path.resolve(ROOT_DIR, options.report) : null;
  const dryRun = Boolean(options.dryRun);
  const force = Boolean(options.force);
  const allowSynthetic = Boolean(options.allowSynthetic);
  const approvalTag = options.approvalTag ?? (allowSynthetic ? 'synthetic_pilot_fixture' : 'muse_production');
  const basePrefix = options.basePrefix ?? './assets/runtime';
  const scopeKeys = options.scope && options.scope !== 'all'
    ? new Set(String(options.scope).split(',').map((s) => s.trim()).filter(Boolean))
    : null;

  if (sourceDir === outDir) {
    throw new Error('Source directory and output derivative directory must be separate');
  }
  if (outDir.startsWith(sourceDir + path.sep) || sourceDir.startsWith(outDir + path.sep)) {
    throw new Error('Source directory and output derivative directory must not overlap');
  }

  const registry = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'assets/asset-registry.json'), 'utf8'));
  const gapManifest = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'UI_ASSET_GAP_MANIFEST.json'), 'utf8'));
  const specPath = path.join(ROOT_DIR, 'config/asset-pipeline-spec.json');
  const specRaw = fs.readFileSync(specPath, 'utf8');
  const spec = JSON.parse(specRaw);
  const pipelineConfigSha256 = sha256Buffer(Buffer.from(specRaw, 'utf8'));

  const aliasMap = options.aliasMap
    ? JSON.parse(fs.readFileSync(path.resolve(ROOT_DIR, options.aliasMap), 'utf8'))
    : {};

  let sha256SumsMap = null;
  if (options.sha256Sums) {
    const sumsPath = path.resolve(ROOT_DIR, options.sha256Sums);
    const lines = fs.readFileSync(sumsPath, 'utf8').split(/\r?\n/).filter(Boolean);
    sha256SumsMap = new Map();
    for (const line of lines) {
      const m = line.match(/^([0-9a-f]{64})\s+\*?(.+)$/i);
      if (m) {
        const normRel = toPosix(m[2].trim())
          .replace(/^\.\//, '')
          .replace(/^HSIABO_GAME_ASSETS\//, '')
          .replace(/^public\/assets\//, '');
        sha256SumsMap.set(normRel, m[1].toLowerCase());
      }
    }
  }

  const uiSlotSpecs = {};
  for (const item of gapManifest.requestedAssets) {
    uiSlotSpecs[item.logicalId] = item;
  }

  const existingPack = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    : {
        schemaVersion: 1,
        packVersion: '3.6a-readiness',
        status: 'no_production_assets_imported',
        generatedAtIso: null,
        pipelineConfigSha256: null,
        entries: {},
        uiSlots: {}
      };

  const nextEntries = { ...(existingPack.entries ?? {}) };
  const nextUiSlots = { ...(existingPack.uiSlots ?? {}) };

  const discovered = fs.existsSync(sourceDir) ? walkSourceFiles(sourceDir) : [];
  const keyToSources = new Map();
  const unmatchedSourceFiles = [];

  for (const file of discovered) {
    const match = resolveCanonicalKey(file.relPath, registry.entries, uiSlotSpecs, aliasMap, spec);
    if (!match) {
      unmatchedSourceFiles.push(file.relPath);
      continue;
    }
    if (scopeKeys && !scopeKeys.has(match.logicalKey)) {
      continue;
    }
    const list = keyToSources.get(match.logicalKey) ?? [];
    list.push({ ...file, via: match.via });
    keyToSources.set(match.logicalKey, list);
  }

  const duplicates = [];
  const validated = [];
  const rejected = [];
  const skippedIdempotent = [];
  const sequenceChecks = [];
  const portraitAlignments = [];

  // 1. Validate every matched source file
  for (const [logicalKey, sources] of Array.from(keyToSources.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
    if (sources.length > 1) {
      duplicates.push({
        logicalKey,
        conflictingRelativePaths: sources.map((s) => s.relPath)
      });
      rejected.push({
        logicalKey,
        relativeSource: sources.map((s) => s.relPath).join(', '),
        reasons: ['duplicate_source_files_for_logical_key']
      });
      continue;
    }

    const src = sources[0];
    const regEntry = registry.entries[logicalKey];
    const uiEntry = uiSlotSpecs[logicalKey];
    const isUiSlot = Boolean(uiEntry && !regEntry);
    const kind = isUiSlot ? 'ui_slot' : regEntry.kind;
    const kindSpec = isUiSlot ? spec.uiSlots[logicalKey] : spec.kinds[kind];

    const reasons = [];
    const sourceSha256 = sha256File(src.fullPath);
    const sourceBytes = fs.statSync(src.fullPath).size;

    if (sha256SumsMap) {
      const expectedSha = sha256SumsMap.get(src.relPath);
      if (!expectedSha) {
        reasons.push(`sha256_missing_from_sums: ${src.relPath}`);
      } else if (sourceSha256 !== expectedSha) {
        reasons.push(`sha256_manifest_mismatch: expected ${expectedSha}, got ${sourceSha256}`);
      }
    }

    let probe;
    try {
      probe = probeImageMetadata(src.fullPath);
    } catch (err) {
      rejected.push({
        logicalKey,
        relativeSource: src.relPath,
        sourceSha256,
        reasons: [`probe_failed: ${err.message}`]
      });
      continue;
    }

    // Check expected dimensions
    if (isUiSlot && uiEntry) {
      if (probe.width !== uiEntry.dimensions.width || probe.height !== uiEntry.dimensions.height) {
        reasons.push(`dimension_mismatch: got ${probe.width}x${probe.height}, expected ${uiEntry.dimensions.width}x${uiEntry.dimensions.height}`);
      }
    } else if (kindSpec?.expectedSource) {
      const exp = kindSpec.expectedSource;
      const accepted = exp.acceptedSizes ?? [[exp.width, exp.height]];
      const sizeMatches = accepted.some(([aw, ah]) => probe.width === aw && probe.height === ah);
      if (!sizeMatches) {
        reasons.push(`dimension_mismatch: got ${probe.width}x${probe.height}, expected ${accepted.map(([w, h]) => `${w}x${h}`).join(' or ')}`);
      }
    }

    // Check alpha, checkerboard, foot anchor, and portrait registration
    let pixelAnalysis = null;
    try {
      const rgba = decodeRgbaPixels(src.fullPath, probe.width, probe.height);
      pixelAnalysis = analyzeRgbaPixels(rgba, probe.width, probe.height, kind, spec);
      const alphaRequired = isUiSlot ? uiEntry.alphaRequired : Boolean(kindSpec?.alphaRequired);
      if (alphaRequired) {
        if (pixelAnalysis.paintedCheckerboard) {
          reasons.push('painted_checkerboard_detected_no_real_alpha');
        } else if (!pixelAnalysis.hasAlphaPixels) {
          reasons.push(`alpha_required_but_opaque: transparentRatio=${pixelAnalysis.transparentRatio}`);
        }
      }

      if (kind === 'sprite' && kindSpec?.expectedFootPixel) {
        if (!pixelAnalysis.chibiFoot) {
          reasons.push('chibi_empty_sprite_no_foot_pixels');
        } else {
          const { x: expX, y: expY, tolX, tolY } = kindSpec.expectedFootPixel;
          const dxFoot = pixelAnalysis.chibiFoot.footX - expX;
          const dxBody = pixelAnalysis.chibiFoot.bodyCenterX - expX;
          const dy = pixelAnalysis.chibiFoot.footY - expY;
          // Keep bodyCenterX within strict ±tolX and footY within ±tolY; allow +4px on 25-row stride band for 4-dir SW/NW/NE walk/hair asymmetry
          if (Math.abs(dxFoot) > tolX + 4 || Math.abs(dxBody) > tolX || Math.abs(dy) > tolY) {
            reasons.push(
              `chibi_foot_anchor_out_of_tolerance: got foot(${pixelAnalysis.chibiFoot.footX}, ${pixelAnalysis.chibiFoot.footY}) bodyCenterX=${pixelAnalysis.chibiFoot.bodyCenterX}, expected (${expX}±${tolX}, ${expY}±${tolY})`
            );
          }
        }
      }
    } catch (err) {
      reasons.push(`pixel_decode_failed: ${err.message}`);
    }

    if (reasons.length > 0) {
      rejected.push({
        logicalKey,
        relativeSource: src.relPath,
        kind,
        width: probe.width,
        height: probe.height,
        sourceSha256,
        reasons
      });
      continue;
    }

    validated.push({
      logicalKey,
      relativeSource: src.relPath,
      fullPath: src.fullPath,
      isUiSlot,
      kind,
      kindSpec,
      regEntry,
      uiEntry,
      probe,
      sourceSha256,
      sourceBytes,
      pixelAnalysis
    });
  }

  // 2. Portrait expression registration drift check across validated portraits of the same character
  const portraitsByChar = new Map();
  for (const item of validated) {
    if (item.kind === 'portrait' && item.pixelAnalysis?.portraitRegistration) {
      const charId = item.logicalKey.split('/')[1];
      const arr = portraitsByChar.get(charId) ?? [];
      arr.push(item);
      portraitsByChar.set(charId, arr);
    }
  }
  const maxDrift = spec.kinds?.portrait?.maxExpressionDriftPx ?? 4;
  for (const [charId, items] of portraitsByChar.entries()) {
    const baseline =
      items.find((i) => i.logicalKey.endsWith('/master.png')) ??
      items.find((i) => i.logicalKey.endsWith('/neutral.png')) ??
      items[0];
    if (!baseline) continue;
    const baseReg = baseline.pixelAnalysis.portraitRegistration;
    for (const item of items) {
      const reg = item.pixelAnalysis.portraitRegistration;
      const dxCrown = Math.abs(reg.crownCenterX - baseReg.crownCenterX);
      const dxCore = Math.abs(reg.coreTorsoCenterX - baseReg.coreTorsoCenterX);
      const dyTop = Math.abs(reg.topY - baseReg.topY);
      const dyBottom = Math.abs(reg.torsoBottomY - baseReg.torsoBottomY);
      const dx = Math.max(dxCrown, dxCore);
      const dy = Math.max(dyTop, dyBottom);
      const withinTolerance = dx <= maxDrift && dy <= maxDrift;
      portraitAlignments.push({
        characterId: charId,
        logicalKey: item.logicalKey,
        baselineKey: baseline.logicalKey,
        dxCrown: Number(dxCrown.toFixed(2)),
        dxCore: Number(dxCore.toFixed(2)),
        dyTop: Number(dyTop.toFixed(2)),
        dyBottom: Number(dyBottom.toFixed(2)),
        driftX: Number(dx.toFixed(2)),
        driftY: Number(dy.toFixed(2)),
        withinTolerance
      });
      if (!withinTolerance) {
        rejected.push({
          logicalKey: item.logicalKey,
          relativeSource: item.relativeSource,
          kind: item.kind,
          sourceSha256: item.sourceSha256,
          reasons: [`portrait_expression_drift_exceeded: dx=${dx.toFixed(1)}px (crown=${dxCrown.toFixed(1)}, core=${dxCore.toFixed(1)}) dy=${dy.toFixed(1)}px (max ${maxDrift}px)`]
        });
      }
    }
  }

  const rejectedKeySet = new Set(rejected.map((r) => r.logicalKey));
  let acceptedItems = validated.filter((item) => !rejectedKeySet.has(item.logicalKey));

  // 3. Animation sequence completeness check
  const animGroups = new Map();
  const itemAnimGroup = new Map();
  for (const item of acceptedItems) {
    const chibiMatch = item.logicalKey.match(/^characters\/([^/]+)\/chibi\/([^/]+)\/([a-z_]+)_(\d{2})\.png$/);
    if (chibiMatch) {
      const [, ch, dir, pose, idx] = chibiMatch;
      const gKey = `chibi:${ch}/${dir}/${pose}`;
      const expectedCount = spec.kinds.sprite.sequenceFrameCounts?.[pose] ?? 4;
      const rec = animGroups.get(gKey) ?? { group: gKey, expectedCount, indices: [] };
      rec.indices.push(Number(idx));
      animGroups.set(gKey, rec);
      itemAnimGroup.set(item.logicalKey, gKey);
    }
    const rizzMatch = item.logicalKey.match(/^characters\/([^/]+)\/rizz\/turn_(\d{2})\.png$/);
    if (rizzMatch) {
      const [, ch, idx] = rizzMatch;
      const gKey = `rizz:${ch}`;
      const expectedCount = spec.kinds.rizz_frame.sequenceFrameCount ?? 6;
      const rec = animGroups.get(gKey) ?? { group: gKey, expectedCount, indices: [] };
      rec.indices.push(Number(idx));
      animGroups.set(gKey, rec);
      itemAnimGroup.set(item.logicalKey, gKey);
    }
  }
  const incompleteGroups = new Map();
  for (const rec of animGroups.values()) {
    const sorted = [...new Set(rec.indices)].sort((a, b) => a - b);
    const missingFrames = [];
    for (let i = 0; i < rec.expectedCount; i += 1) {
      if (!sorted.includes(i)) missingFrames.push(i);
    }
    const complete = missingFrames.length === 0;
    sequenceChecks.push({
      group: rec.group,
      expectedFrames: rec.expectedCount,
      presentFrames: sorted.length,
      complete,
      missingFrames
    });
    if (!complete) {
      incompleteGroups.set(rec.group, missingFrames);
    }
  }

  // Never import incomplete animation sequences unless explicitly overridden
  if (!options.allowIncompleteSequences && incompleteGroups.size > 0) {
    const nextAccepted = [];
    for (const item of acceptedItems) {
      const gKey = itemAnimGroup.get(item.logicalKey);
      if (gKey && incompleteGroups.has(gKey)) {
        const missing = incompleteGroups.get(gKey);
        rejected.push({
          logicalKey: item.logicalKey,
          relativeSource: item.relativeSource,
          kind: item.kind,
          sourceSha256: item.sourceSha256,
          reasons: [`incomplete_animation_sequence: ${gKey} missing=[${missing.join(',')}]`]
        });
      } else {
        nextAccepted.push(item);
      }
    }
    acceptedItems = nextAccepted;
  }

  // 4. Encode runtime derivatives (unless dryRun or idempotent skip)
  let encodedCount = 0;
  let totalSourceBytes = 0;
  let totalDesktopBytes = 0;
  let totalMobileBytes = 0;
  let totalDecodedDesktopBytes = 0;
  let totalDecodedMobileBytes = 0;

  const processedItems = [];

  for (const item of acceptedItems) {
    totalSourceBytes += item.sourceBytes;
    const targets = deriveTargetPaths(item.logicalKey, outDir, basePrefix);
    validateSafeSubpath(outDir, targets.desktopAbs, 'derivative_desktop');
    validateSafeSubpath(outDir, targets.mobileAbs, 'derivative_mobile');

    const desktopSpec = item.isUiSlot
      ? {
          width: item.uiEntry.dimensions.width,
          height: item.uiEntry.dimensions.height,
          lossless: Boolean(item.uiEntry.alphaRequired),
          quality: 90,
          alphaQuality: 100,
          sharpYuv: !item.uiEntry.alphaRequired,
          method: 6
        }
      : item.kindSpec.desktop;

    const mobileSpec = item.isUiSlot
      ? null
      : item.kindSpec.mobile &&
        (item.kindSpec.mobile.width !== desktopSpec.width ||
          item.kindSpec.mobile.height !== desktopSpec.height ||
          item.kindSpec.mobile.quality !== desktopSpec.quality)
      ? item.kindSpec.mobile
      : null;

    const prevEntry = item.isUiSlot ? nextUiSlots[item.logicalKey] : nextEntries[item.logicalKey];
    const canSkipIdempotent =
      !force &&
      prevEntry &&
      prevEntry.sourceSha256 === item.sourceSha256 &&
      existingPack.pipelineConfigSha256 === pipelineConfigSha256 &&
      (prevEntry.desktop?.bytes ?? 0) > 12 &&
      fs.existsSync(targets.desktopAbs) &&
      sha256File(targets.desktopAbs) === prevEntry.desktop?.sha256 &&
      (!mobileSpec ||
        (prevEntry.mobile &&
          (prevEntry.mobile.bytes ?? 0) > 12 &&
          fs.existsSync(targets.mobileAbs) &&
          sha256File(targets.mobileAbs) === prevEntry.mobile.sha256));

    let desktopVariant;
    let mobileVariant;

    if (canSkipIdempotent) {
      desktopVariant = prevEntry.desktop;
      mobileVariant = prevEntry.mobile;
      skippedIdempotent.push(item.logicalKey);
    } else if (dryRun) {
      desktopVariant = {
        path: targets.desktopUrl,
        width: desktopSpec.width,
        height: desktopSpec.height,
        bytes: 0,
        decodedBytes: desktopSpec.width * desktopSpec.height * 4,
        sha256: 'dry-run-not-written',
        format: 'webp'
      };
      if (mobileSpec) {
        mobileVariant = {
          path: targets.mobileUrl,
          width: mobileSpec.width,
          height: mobileSpec.height,
          bytes: 0,
          decodedBytes: mobileSpec.width * mobileSpec.height * 4,
          sha256: 'dry-run-not-written',
          format: 'webp'
        };
      }
    } else {
      encodeWebpDerivative(item.fullPath, targets.desktopAbs, desktopSpec, item.probe.width, item.probe.height);
      const dBytes = fs.statSync(targets.desktopAbs).size;
      desktopVariant = {
        path: targets.desktopUrl,
        width: desktopSpec.width,
        height: desktopSpec.height,
        bytes: dBytes,
        decodedBytes: desktopSpec.width * desktopSpec.height * 4,
        sha256: sha256File(targets.desktopAbs),
        format: 'webp'
      };
      if (mobileSpec) {
        encodeWebpDerivative(item.fullPath, targets.mobileAbs, mobileSpec, item.probe.width, item.probe.height);
        const mBytes = fs.statSync(targets.mobileAbs).size;
        mobileVariant = {
          path: targets.mobileUrl,
          width: mobileSpec.width,
          height: mobileSpec.height,
          bytes: mBytes,
          decodedBytes: mobileSpec.width * mobileSpec.height * 4,
          sha256: sha256File(targets.mobileAbs),
          format: 'webp'
        };
      }
      encodedCount += 1;
    }

    totalDesktopBytes += desktopVariant.bytes;
    totalDecodedDesktopBytes += desktopVariant.decodedBytes;
    if (mobileVariant) {
      totalMobileBytes += mobileVariant.bytes;
      totalDecodedMobileBytes += mobileVariant.decodedBytes;
    } else {
      totalMobileBytes += desktopVariant.bytes;
      totalDecodedMobileBytes += desktopVariant.decodedBytes;
    }

    if (!dryRun) {
      if (item.isUiSlot) {
        nextUiSlots[item.logicalKey] = {
          status: 'approved',
          anchor: item.uiEntry.anchor,
          ...(item.kindSpec?.frameCount ? { frameCount: item.kindSpec.frameCount, frameWidth: item.kindSpec.frameWidth, frameHeight: item.kindSpec.frameHeight } : {}),
          sourceSha256: item.sourceSha256,
          desktop: desktopVariant,
          ...(mobileVariant ? { mobile: mobileVariant } : {})
        };
      } else {
        nextEntries[item.logicalKey] = {
          status: 'approved',
          loadingGroup: resolveLoadingGroup(item.logicalKey, spec),
          anchor: item.regEntry.anchor,
          sourceSha256: item.sourceSha256,
          desktop: desktopVariant,
          ...(mobileVariant ? { mobile: mobileVariant } : {})
        };
      }
    }

    processedItems.push({
      logicalKey: item.logicalKey,
      kind: item.kind,
      provenanceTag: approvalTag,
      sourceDimensions: `${item.probe.width}x${item.probe.height}`,
      sourceBytes: item.sourceBytes,
      sourceSha256: item.sourceSha256,
      transparentRatio: item.pixelAnalysis?.transparentRatio ?? null,
      chibiFoot: item.pixelAnalysis?.chibiFoot ?? null,
      desktop: desktopVariant,
      mobile: mobileVariant ?? null,
      status: canSkipIdempotent ? 'skipped_idempotent' : dryRun ? 'dry_run_validated' : 'imported'
    });
  }

  // 5. Missing expected keys accounting (never silently fabricate)
  const expectedUniverse = scopeKeys
    ? Array.from(scopeKeys)
    : Object.keys(registry.entries);
  const missingKeys = expectedUniverse.filter(
    (k) => !keyToSources.has(k) && !nextEntries[k] && !nextUiSlots[k]
  );

  const summary = {
    mode: dryRun ? 'dry_run' : 'apply',
    provenanceTag: approvalTag,
    sourceFilesScanned: discovered.length,
    acceptedCount: acceptedItems.length,
    encodedCount,
    skippedIdempotentCount: skippedIdempotent.length,
    rejectedCount: rejected.length,
    duplicateConflictsCount: duplicates.length,
    unmatchedSourceCount: unmatchedSourceFiles.length,
    missingKeysInScopeCount: missingKeys.length,
    incompleteSequenceCount: sequenceChecks.filter((s) => !s.complete).length,
    totalSourceBytes,
    totalDesktopDerivativeBytes: totalDesktopBytes,
    totalMobileDerivativeBytes: totalMobileBytes,
    totalDesktopDecodedGpuBytes: totalDecodedDesktopBytes,
    totalMobileDecodedGpuBytes: totalDecodedMobileBytes,
    sourceToDesktopCompressionPct:
      totalSourceBytes > 0 && !dryRun
        ? Number(((1 - totalDesktopBytes / totalSourceBytes) * 100).toFixed(2))
        : 0
  };

  if (!dryRun) {
    const manifestObj = {
      schemaVersion: 1,
      packVersion: options.packVersion ?? '3.6a-pilot',
      status: Object.keys(nextEntries).length + Object.keys(nextUiSlots).length > 0 ? 'pilot_overlay_active' : 'no_production_assets_imported',
      generatedAtIso: new Date().toISOString(),
      pipelineConfigSha256,
      entries: nextEntries,
      uiSlots: nextUiSlots,
      summary: {
        approvedCount: Object.keys(nextEntries).length,
        uiSlotCount: Object.keys(nextUiSlots).length,
        totalTransferBytes: totalDesktopBytes,
        totalDecodedBytes: totalDecodedDesktopBytes
      }
    };
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    fs.writeFileSync(manifestPath, JSON.stringify(manifestObj, null, 2) + '\n', 'utf8');
  }

  const report = {
    schemaVersion: 1,
    milestone: 'v3.6A',
    generatedAtIso: new Date().toISOString(),
    pipelineConfigSha256,
    summary,
    sequenceChecks,
    portraitAlignments,
    duplicates,
    rejected,
    unmatchedSourceFiles,
    missingKeys: scopeKeys ? missingKeys : { count: missingKeys.length, sample: missingKeys.slice(0, 25) },
    items: processedItems
  };

  if (reportPath) {
    fs.mkdirSync(path.dirname(reportPath), { recursive: true });
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  }

  return report;
}

function parseCliArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') out.dryRun = true;
    else if (arg === '--force') out.force = true;
    else if (arg === '--allow-synthetic') out.allowSynthetic = true;
    else if (arg === '--help' || arg === '-h') out.help = true;
    else if (arg.startsWith('--') && i + 1 < argv.length) {
      const key = arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      out[key] = argv[++i];
    }
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(
      'Usage: node scripts/import-production-assets.mjs [--source <dir>] [--out-dir <dir>] [--manifest <path>] [--report <path>] [--alias-map <path>] [--sha256-sums <path>] [--scope <all|k1,k2>] [--dry-run] [--force] [--allow-synthetic]'
    );
    process.exit(0);
  }
  runAssetImport(opts)
    .then((report) => {
      console.log(JSON.stringify(report.summary, null, 2));
      if (report.summary.rejectedCount > 0 || report.summary.duplicateConflictsCount > 0) {
        process.exitCode = 1;
      }
    })
    .catch((err) => {
      console.error('[import:assets] ERROR:', err.message);
      process.exit(1);
    });
}
