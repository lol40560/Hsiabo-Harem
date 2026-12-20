import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  ASSET_PIPELINE_SPEC,
  ASSET_REGISTRY,
  AUDIO_CONTRACT,
  AssetResolver,
  DEFAULT_PRODUCTION_PACK,
  REGION_MAP_TOPOLOGY,
  WORLD_LAYOUTS,
  estimateDecodedTextureBytes,
  type AssetPackManifest
} from '@hsiabo/content';
import { soundEngine } from '../apps/game/src/audio/soundEngine';
import { resolveTurningFrameIdx } from '../apps/game/src/ui/minigames/RizzMinigame';
import { TextureCacheManager } from '../apps/game/src/world/textureCacheManager';
import { generateSyntheticPilotFixtures, writeRgbaPng } from '../scripts/generate-pilot-fixtures.mjs';
import { runAssetImport } from '../scripts/import-production-assets.mjs';

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterAll(() => {
  for (const d of tempDirs) {
    fs.rmSync(d, { recursive: true, force: true });
  }
});

describe('v3.6A Asset Integration Readiness', () => {
  it('extends AssetResolver with responsive productionPack variants, preferGreybox revert, overrides, and silent deferred UI slots', () => {
    const emptyPack: AssetPackManifest = {
      ...DEFAULT_PRODUCTION_PACK,
      entries: {},
      uiSlots: {}
    };
    const emptyResolver = new AssetResolver(ASSET_REGISTRY, './', emptyPack);

    // Unpopulated pack falls back cleanly to greybox SVGs
    const basePortrait = emptyResolver.resolve('characters/hsiabo/vn/neutral.png');
    expect(basePortrait.isApproved).toBe(false);
    expect(basePortrait.mimeType).toBe('image/svg+xml');
    expect(basePortrait.variantTier).toBe('placeholder');

    // Unimported keys (e.g. unproduced special chibi pose) in DEFAULT_PRODUCTION_PACK fall back cleanly to greybox SVGs
    const resolver = new AssetResolver(ASSET_REGISTRY, './', DEFAULT_PRODUCTION_PACK);
    const unimportedPose = resolver.resolve('characters/hsiabo/chibi/ne/scratch_00.png');
    expect(unimportedPose.isApproved).toBe(false);
    expect(unimportedPose.mimeType).toBe('image/svg+xml');
    expect(unimportedPose.variantTier).toBe('placeholder');

    // UI slots return null without adding missing diagnostics when deferred on an empty pack
    expect(emptyResolver.resolveUiSlot('ui/brand/logo_primary.png')).toBeNull();
    expect(emptyResolver.getMissingDiagnostics()).toEqual([]);
    expect(resolver.resolveUiSlot('ui/brand/logo_primary.png')).not.toBeNull();

    // Apply a production pack with desktop + mobile derivatives
    const pack: AssetPackManifest = {
      schemaVersion: 1,
      packVersion: '3.6a-test',
      status: 'pilot_overlay_active',
      generatedAtIso: new Date().toISOString(),
      pipelineConfigSha256: 'test',
      entries: {
        'characters/hsiabo/vn/neutral.png': {
          status: 'approved',
          loadingGroup: 'core',
          anchor: [0.5, 1.0],
          sourceSha256: 'src1',
          desktop: {
            path: './pilot/characters/hsiabo/vn/neutral.desktop.webp',
            width: 832,
            height: 1248,
            bytes: 80000,
            decodedBytes: 832 * 1248 * 4,
            sha256: 'd1'
          },
          mobile: {
            path: './pilot/characters/hsiabo/vn/neutral.mobile.webp',
            width: 512,
            height: 768,
            bytes: 38000,
            decodedBytes: 512 * 768 * 4,
            sha256: 'm1'
          }
        }
      },
      uiSlots: {
        'ui/brand/logo_primary.png': {
          status: 'approved',
          desktop: {
            path: './pilot/ui/brand/logo_primary.desktop.webp',
            width: 1200,
            height: 420,
            bytes: 42000,
            decodedBytes: 1200 * 420 * 4,
            sha256: 'u1'
          }
        }
      }
    };
    resolver.applyProductionPack(pack);

    const desktopRes = resolver.resolve('characters/hsiabo/vn/neutral.png', { viewportTier: 'desktop' });
    expect(desktopRes.isApproved).toBe(true);
    expect(desktopRes.variantTier).toBe('desktop');
    expect(desktopRes.width).toBe(832);
    expect(desktopRes.decodedBytes).toBe(832 * 1248 * 4);

    const mobileRes = resolver.resolve('characters/hsiabo/vn/neutral.png', { viewportTier: 'mobile' });
    expect(mobileRes.isApproved).toBe(true);
    expect(mobileRes.variantTier).toBe('mobile');
    expect(mobileRes.width).toBe(512);
    expect(mobileRes.decodedBytes).toBe(512 * 768 * 4);

    // preferGreybox reverts cleanly to greybox SVG and suppresses UI slot
    const greyRes = resolver.resolve('characters/hsiabo/vn/neutral.png', { preferGreybox: true, viewportTier: 'mobile' });
    expect(greyRes.isApproved).toBe(false);
    expect(greyRes.mimeType).toBe('image/svg+xml');
    expect(resolver.resolveUiSlot('ui/brand/logo_primary.png', { preferGreybox: true })).toBeNull();

    // UI slot resolves when approved and preferGreybox=false
    const uiRes = resolver.resolveUiSlot('ui/brand/logo_primary.png');
    expect(uiRes?.isApproved).toBe(true);
    expect(uiRes?.width).toBe(1200);

    // QA override takes highest precedence
    resolver.registerOverride('characters/hsiabo/vn/neutral.png', './assets/swap-sample/swap_test_badge.svg');
    const overrideRes = resolver.resolve('characters/hsiabo/vn/neutral.png');
    expect(overrideRes.variantTier).toBe('override');
    expect(overrideRes.url).toBe('./assets/swap-sample/swap_test_badge.svg');

    expect(estimateDecodedTextureBytes(256, 256)).toBe(262144);
  });

  it('reconciles region-map-topology.json 1:1 with all 24 WORLD_LAYOUTS scenes and portal graph', () => {
    const regions = REGION_MAP_TOPOLOGY.regions;
    const allTopologyNodes = [
      ...regions.home.nodes,
      ...regions.campus.nodes,
      ...regions.city.nodes,
      ...regions.japan.nodes
    ];
    const topologyIds = new Set(allTopologyNodes.map((n) => n.mapId));
    const worldIds = new Set(Object.keys(WORLD_LAYOUTS.scenes));

    expect(allTopologyNodes).toHaveLength(24);
    expect(topologyIds).toEqual(worldIds);

    // All hotspots must respect 1200x720 safe area [48..1152] x [48..672]
    for (const node of allTopologyNodes) {
      expect(node.x).toBeGreaterThanOrEqual(48);
      expect(node.x).toBeLessThanOrEqual(1152);
      expect(node.y).toBeGreaterThanOrEqual(48);
      expect(node.y).toBeLessThanOrEqual(672);
    }

    // Verify zero contradiction with WORLD_LAYOUTS portals
    const topologyEdges = new Set(
      regions.campus.walkPortals.map((p) => [p.from, p.to].sort().join('<->'))
    );
    const worldEdges = new Set<string>();
    for (const [fromId, sceneTpl] of Object.entries(WORLD_LAYOUTS.scenes)) {
      for (const portal of sceneTpl.portals) {
        worldEdges.add([fromId, portal.to].sort().join('<->'));
      }
    }
    expect(topologyEdges).toEqual(worldEdges);
  });

  it('validates audio-contract.json gating and SoundEngine bus/lifecycle contracts', () => {
    expect(AUDIO_CONTRACT.releaseStatus).toBe('approved_34_of_34_private_pack');
    for (const sfx of Object.values(AUDIO_CONTRACT.sfx)) {
      expect(sfx.approvalStatus).toBe('approved');
      expect(typeof sfx.approvedPath).toBe('string');
    }
    for (const bgm of Object.values(AUDIO_CONTRACT.bgm)) {
      expect(bgm.approvalStatus).toBe('approved');
      expect(typeof bgm.approvedPath).toBe('string');
    }

    expect(soundEngine.resolveBgmContext({ route: 'landing', playScreen: 'invite' })).toBe('bgm/title_sakura');
    expect(soundEngine.resolveBgmContext({ route: 'play', playScreen: 'world', mapId: 'bedroom', timeTheme: 'morning' })).toBe('bgm/home_morning');
    expect(soundEngine.resolveBgmContext({ route: 'play', playScreen: 'world', mapId: 'bedroom', timeTheme: 'night' })).toBe('bgm/home_night');
    expect(soundEngine.resolveBgmContext({ route: 'play', playScreen: 'world', mapId: 'classroom', timeTheme: 'afternoon' })).toBe('bgm/campus_day');
    expect(soundEngine.resolveBgmContext({ route: 'play', playScreen: 'world', mapId: 'japan_riverside', inJapan: true })).toBe('bgm/japan_spring');
    expect(soundEngine.resolveBgmContext({ route: 'play', playScreen: 'world', activeSceneCategory: 'endings' })).toBe('bgm/vn_ending');

    soundEngine.transitionBgm('bgm/campus_day');
    expect(soundEngine.getTelemetry().pendingBgmContext).toBe('bgm/campus_day');
    soundEngine.unlock();
    expect(soundEngine.getTelemetry().unlocked).toBe(true);
    expect(soundEngine.getTelemetry().pendingBgmContext).toBeNull();
    expect(soundEngine.getTelemetry().activeBgmContext).toBe('bgm/campus_day');

    soundEngine.pauseForVisibility();
    expect(soundEngine.getTelemetry().pausedByVisibility).toBe(true);
    soundEngine.resumeFromVisibility();
    expect(soundEngine.getTelemetry().pausedByVisibility).toBe(false);

    soundEngine.handleSaveLoadTransition('bgm/home_morning');
    expect(soundEngine.getTelemetry().activeBgmContext).toBe('bgm/home_morning');
    expect(soundEngine.getTelemetry().approvedAudioFilesCount).toBe(34);
  });

  it('tracks decoded GPU memory and performs LRU texture eviction cleanly', () => {
    const cache = new TextureCacheManager();
    const existing = new Set<string>();
    const host = {
      exists: (k: string) => existing.has(k),
      remove: (k: string) => {
        existing.delete(k);
      }
    };

    for (let i = 0; i < 6; i += 1) {
      const tk = `asset::world/props/p_${i}.png::./p_${i}.webp`;
      existing.add(tk);
      cache.registerLoaded({
        textureKey: tk,
        logicalKey: `world/props/p_${i}.png`,
        width: 512,
        height: 512,
        mapId: i < 4 ? 'bedroom' : 'classroom',
        pinned: i === 5
      });
    }

    const before = cache.getMetrics();
    expect(before.count).toBe(6);
    expect(before.estimatedDecodedBytes).toBe(6 * 512 * 512 * 4);

    // Touch texture 0 so it becomes MRU, then evict down to 3 textures
    cache.touch('asset::world/props/p_0.png::./p_0.webp', 'classroom');
    const evicted = cache.evictUnused(host, 'classroom', new Set(), { maxTextures: 3, maxDecodedBytes: 1024 * 1024 * 64 });
    expect(evicted).toBe(3);

    const after = cache.getMetrics();
    expect(after.count).toBe(3);
    expect(after.cacheHits).toBe(1);
    expect(after.evictions).toBe(3);
    // Pinned texture 5 must remain
    expect(existing.has('asset::world/props/p_5.png::./p_5.webp')).toBe(true);
  });

  it('runs deterministic dry-run, real import, idempotency, source-immutability, and rejection checks', { timeout: 120000 }, async () => {
    const tmp = makeTempDir('hsiabo-import-test-');
    const srcDir = path.join(tmp, 'source');
    const outDir = path.join(tmp, 'runtime');
    const manifestPath = path.join(tmp, 'pack.json');

    generateSyntheticPilotFixtures({ outDir: srcDir, withNegatives: false });

    const bgBeforeHash = crypto
      .createHash('sha256')
      .update(fs.readFileSync(path.join(srcDir, 'backgrounds/vn/classroom_morning.png')))
      .digest('hex');

    // Dry run must validate without writing derivatives or manifest
    const dry = await runAssetImport({
      source: srcDir,
      outDir,
      manifest: manifestPath,
      dryRun: true,
      allowSynthetic: true
    });
    expect(dry.summary.acceptedCount).toBe(15);
    expect(dry.summary.rejectedCount).toBe(0);
    expect(dry.summary.encodedCount).toBe(0);
    expect(fs.existsSync(manifestPath)).toBe(false);
    expect(fs.existsSync(outDir)).toBe(false);

    // Real import encodes all 15 items and keeps source masters untouched
    const applied = await runAssetImport({
      source: srcDir,
      outDir,
      manifest: manifestPath,
      dryRun: false,
      allowSynthetic: true,
      basePrefix: './runtime'
    });
    expect(applied.summary.acceptedCount).toBe(15);
    expect(applied.summary.encodedCount).toBe(15);
    expect(applied.summary.incompleteSequenceCount).toBe(0);
    expect(fs.existsSync(manifestPath)).toBe(true);

    const bgAfterHash = crypto
      .createHash('sha256')
      .update(fs.readFileSync(path.join(srcDir, 'backgrounds/vn/classroom_morning.png')))
      .digest('hex');
    expect(bgAfterHash).toBe(bgBeforeHash);

    // Repeated import must be 100% idempotent
    const idem = await runAssetImport({
      source: srcDir,
      outDir,
      manifest: manifestPath,
      dryRun: false,
      allowSynthetic: true,
      basePrefix: './runtime'
    });
    expect(idem.summary.encodedCount).toBe(0);
    expect(idem.summary.skippedIdempotentCount).toBe(15);

    // Negative validations: wrong dims, painted checkerboard, shifted chibi anchor, duplicate alias, missing sequence frame
    const negSrc = path.join(tmp, 'neg-source');
    const negOut = path.join(tmp, 'neg-runtime');
    const negManifest = path.join(tmp, 'neg-pack.json');
    generateSyntheticPilotFixtures({ outDir: path.join(tmp, 'unused-pos'), withNegatives: true, negOutDir: negSrc });

    // Add incomplete walk sequence (only frames 00 & 01) + duplicate alias pair
    const okChibi = Buffer.alloc(256 * 256 * 4);
    for (let y = 170; y < 224; y += 1) {
      for (let x = 114; x < 142; x += 1) {
        const i = (y * 256 + x) * 4;
        okChibi[i] = 229; okChibi[i + 1] = 169; okChibi[i + 2] = 189; okChibi[i + 3] = 255;
      }
    }
    writeRgbaPng(path.join(negSrc, 'characters/qvb/chibi/se/walk_00.png'), 256, 256, okChibi);
    writeRgbaPng(path.join(negSrc, 'characters/qvb/chibi/se/walk_01.png'), 256, 256, okChibi);

    // Duplicate source files mapping to characters/gia/vn/neutral.png
    const dupImg = Buffer.alloc(1664 * 2496 * 4);
    for (let y = 400; y < 2400; y += 1) {
      for (let x = 500; x < 1164; x += 1) {
        const i = (y * 1664 + x) * 4;
        dupImg[i] = 157; dupImg[i + 1] = 188; dupImg[i + 2] = 216; dupImg[i + 3] = 255;
      }
    }
    writeRgbaPng(path.join(negSrc, 'characters/gia/vn/neutral.png'), 1664, 2496, dupImg);
    writeRgbaPng(path.join(negSrc, 'characters/gia/vn/default.png'), 1664, 2496, dupImg);

    const negReport = await runAssetImport({
      source: negSrc,
      outDir: negOut,
      manifest: negManifest,
      dryRun: true,
      allowSynthetic: true
    });

    const reasonsText = JSON.stringify(negReport.rejected);
    expect(reasonsText).toContain('dimension_mismatch');
    expect(reasonsText).toContain('painted_checkerboard_detected_no_real_alpha');
    expect(reasonsText).toContain('chibi_foot_anchor_out_of_tolerance');
    expect(reasonsText).toContain('duplicate_source_files_for_logical_key');
    expect(reasonsText).toContain('incomplete_animation_sequence');
    expect(negReport.summary.duplicateConflictsCount).toBe(1);
    expect(negReport.summary.incompleteSequenceCount).toBe(1); // walk_00..01 incomplete (missing 02..05); idle_00 was rejected on foot anchor
    expect(ASSET_PIPELINE_SPEC.kinds.portrait.maxExpressionDriftPx).toBe(4);
  });

  it('accepts gesture-arm portraits & isometric staggered-foot chibis while rejecting genuinely misaligned assets', { timeout: 60000 }, async () => {
    const tmp = makeTempDir('hsiabo-v36b-heuristics-');
    const srcDir = path.join(tmp, 'source');
    const outDir = path.join(tmp, 'runtime');
    const manifestPath = path.join(tmp, 'pack.json');

    const drawPortrait = (shiftX = 0, shiftY = 0, raisedArm = false) => {
      const w = 1664;
      const h = 2496;
      const buf = Buffer.alloc(w * h * 4);
      const fillRect = (x0: number, y0: number, x1: number, y1: number, r: number, g: number, b: number) => {
        const cx0 = Math.max(0, Math.round(x0));
        const cx1 = Math.min(w - 1, Math.round(x1));
        const cy0 = Math.max(0, Math.round(y0));
        const cy1 = Math.min(h - 1, Math.round(y1));
        for (let y = cy0; y <= cy1; y += 1) {
          for (let x = cx0; x <= cx1; x += 1) {
            const idx = (y * w + x) * 4;
            buf[idx] = r; buf[idx + 1] = g; buf[idx + 2] = b; buf[idx + 3] = 255;
          }
        }
      };
      // Head crown + face centered at x=832
      fillRect(620 + shiftX, 120 + shiftY, 1044 + shiftX, 740 + shiftY, 240, 200, 180);
      // Central torso core spanning [0.25W..0.75W] (x=416..1248) centered at x=832
      fillRect(416 + shiftX, 740 + shiftY, 1248 + shiftX, 2495 + shiftY, 70, 120, 210);
      if (raisedArm) {
        // Arm raised out to the upper-right below crown band (mirrors embarrassed/head_scratch pose)
        fillRect(1248 + shiftX, 520 + shiftY, 1540 + shiftX, 1180 + shiftY, 70, 120, 210);
      } else {
        // Normal lowered side arms outside central torso core
        fillRect(1248 + shiftX, 1000 + shiftY, 1400 + shiftX, 2495 + shiftY, 70, 120, 210);
        fillRect(264 + shiftX, 1000 + shiftY, 416 + shiftX, 2495 + shiftY, 70, 120, 210);
      }
      return buf;
    };

    // Hsiabo: master + raised-arm embarrassed (must PASS with <=4px crown/core drift)
    writeRgbaPng(path.join(srcDir, 'characters/hsiabo/vn/master.png'), 1664, 2496, drawPortrait(0, 0, false));
    writeRgbaPng(path.join(srcDir, 'characters/hsiabo/vn/embarrassed.png'), 1664, 2496, drawPortrait(0, 0, true));

    // QVB: master + genuinely shifted expressions (+12px X and +10px Y, must REJECT)
    writeRgbaPng(path.join(srcDir, 'characters/qvb/vn/master.png'), 1664, 2496, drawPortrait(0, 0, false));
    writeRgbaPng(path.join(srcDir, 'characters/qvb/vn/smile.png'), 1664, 2496, drawPortrait(12, 0, false));
    writeRgbaPng(path.join(srcDir, 'characters/qvb/vn/annoyed.png'), 1664, 2496, drawPortrait(0, 10, false));

    const drawChibi = (shiftX = 0, footYEdge = 224, leadFootX = 118, trailFootX = 138) => {
      const w = 256;
      const h = 256;
      const buf = Buffer.alloc(w * h * 4);
      const fillRect = (x0: number, y0: number, x1: number, y1: number, r: number, g: number, b: number) => {
        for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y += 1) {
          for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x += 1) {
            const idx = (y * w + x) * 4;
            buf[idx] = r; buf[idx + 1] = g; buf[idx + 2] = b; buf[idx + 3] = 255;
          }
        }
      };
      const maxY = footYEdge - 1;
      // Head + torso centered at 128 + shiftX
      fillRect(92 + shiftX, Math.max(0, maxY - 196), 164 + shiftX, maxY - 26, 90, 140, 220);
      // Staggered isometric feet: lead foot touches maxY, trail foot sits slightly higher inside bottom 25 rows
      fillRect(leadFootX - 7 + shiftX, maxY - 20, leadFootX + 7 + shiftX, maxY, 45, 50, 70);
      fillRect(trailFootX - 7 + shiftX, maxY - 22, trailFootX + 7 + shiftX, maxY - 8, 45, 50, 70);
      return buf;
    };

    // Hsiabo SE isometric idle (4) + walk (6): staggered single-lowest-toe at x=118 or x=139, body centered at 128 -> MUST PASS
    for (let i = 0; i < 4; i += 1) {
      writeRgbaPng(path.join(srcDir, `characters/hsiabo/chibi/se/idle_0${i}.png`), 256, 256, drawChibi(0, 224, 118, 138));
    }
    for (let i = 0; i < 6; i += 1) {
      const leadX = i % 3 === 0 ? 139 : 126;
      const trailX = i % 3 === 0 ? 117 : 130;
      writeRgbaPng(path.join(srcDir, `characters/hsiabo/chibi/se/walk_0${i}.png`), 256, 256, drawChibi(0, 224, leadX, trailX));
    }

    // Genuinely misaligned chibis: +14px horizontal shift & floating y=210 -> MUST REJECT
    writeRgbaPng(path.join(srcDir, 'characters/qvb/chibi/se/idle_00.png'), 256, 256, drawChibi(14, 224, 128, 128));
    writeRgbaPng(path.join(srcDir, 'characters/big_c/chibi/se/idle_00.png'), 256, 256, drawChibi(0, 210, 128, 128));

    const rep = await runAssetImport({
      source: srcDir,
      outDir,
      manifest: manifestPath,
      dryRun: true,
      allowSynthetic: true
    });

    const acceptedKeys = new Set(rep.items.map((item: { logicalKey: string }) => item.logicalKey));
    const rejectedByKey = Object.fromEntries(rep.rejected.map((r: { logicalKey: string; reasons: string[] }) => [r.logicalKey, r.reasons.join(',')]));

    expect(acceptedKeys.has('characters/hsiabo/vn/master.png')).toBe(true);
    expect(acceptedKeys.has('characters/hsiabo/vn/embarrassed.png')).toBe(true);
    for (let i = 0; i < 4; i += 1) {
      expect(acceptedKeys.has(`characters/hsiabo/chibi/se/idle_0${i}.png`)).toBe(true);
    }
    for (let i = 0; i < 6; i += 1) {
      expect(acceptedKeys.has(`characters/hsiabo/chibi/se/walk_0${i}.png`)).toBe(true);
    }

    expect(rejectedByKey['characters/qvb/vn/smile.png']).toContain('portrait_expression_drift_exceeded');
    expect(rejectedByKey['characters/qvb/vn/annoyed.png']).toContain('portrait_expression_drift_exceeded');
    expect(rejectedByKey['characters/qvb/chibi/se/idle_00.png']).toContain('chibi_foot_anchor_out_of_tolerance');
    expect(rejectedByKey['characters/big_c/chibi/se/idle_00.png']).toContain('chibi_foot_anchor_out_of_tolerance');
  });

  it('verifies QVB Rizz turn_04 visual-only interpolation preserves turning cue thresholds', () => {
    // Normal turning duration = 420ms; accessibleRizz = 420 * 1.35 = 567ms
    expect(resolveTurningFrameIdx(0, 420)).toBe(3);
    expect(resolveTurningFrameIdx(209.9, 420)).toBe(3);
    expect(resolveTurningFrameIdx(210, 420)).toBe(4);
    expect(resolveTurningFrameIdx(419.9, 420)).toBe(4);
    expect(resolveTurningFrameIdx(283, 567)).toBe(3);
    expect(resolveTurningFrameIdx(284, 567)).toBe(4);
  });

  it('dry-runs all 24 approved Muse pilot masters with SHA256SUMS verification when external workspace is mounted', { timeout: 60000 }, async () => {
    const museSource = '/Users/quentinchih/Documents/HSIABO_PRODUCTION/02_GAME_ASSETS/Muse_Baseline_174/Masters/public/assets';
    const museShaSums = '/Users/quentinchih/Documents/HSIABO_PRODUCTION/00_PROJECT_HUB/Muse/HANDOFF_DOCS/SHA256SUMS.txt';
    if (!fs.existsSync(museSource) || !fs.existsSync(museShaSums)) {
      return;
    }
    const pilot24Scope = [
      'backgrounds/vn/classroom_morning.webp',
      'backgrounds/vn/bedroom_night.webp',
      'backgrounds/pov/classroom_forward.webp',
      'backgrounds/pov/classroom_target.webp',
      'characters/hsiabo/vn/master.png',
      'characters/hsiabo/vn/neutral.png',
      'characters/hsiabo/vn/smile.png',
      'characters/hsiabo/vn/embarrassed.png',
      'characters/hsiabo/chibi/se/idle_00.png',
      'characters/hsiabo/chibi/se/idle_01.png',
      'characters/hsiabo/chibi/se/idle_02.png',
      'characters/hsiabo/chibi/se/idle_03.png',
      'characters/hsiabo/chibi/se/walk_00.png',
      'characters/hsiabo/chibi/se/walk_01.png',
      'characters/hsiabo/chibi/se/walk_02.png',
      'characters/hsiabo/chibi/se/walk_03.png',
      'characters/hsiabo/chibi/se/walk_04.png',
      'characters/hsiabo/chibi/se/walk_05.png',
      'characters/qvb/rizz/turn_00.png',
      'characters/qvb/rizz/turn_01.png',
      'characters/qvb/rizz/turn_02.png',
      'characters/qvb/rizz/turn_03.png',
      'characters/qvb/rizz/turn_04.png',
      'characters/qvb/rizz/turn_05.png'
    ].join(',');

    try {
      fs.accessSync(museShaSums, fs.constants.R_OK);
    } catch {
      return;
    }
    const tmp = makeTempDir('hsiabo-muse-24-dry-');
    const report = await runAssetImport({
      source: museSource,
      outDir: path.join(tmp, 'runtime'),
      manifest: path.join(tmp, 'pack.json'),
      sha256Sums: museShaSums,
      scope: pilot24Scope,
      dryRun: true
    });
    expect(report.summary.acceptedCount).toBe(24);
    expect(report.summary.rejectedCount).toBe(0);
    expect(report.summary.duplicateConflictsCount).toBe(0);
    expect(report.summary.incompleteSequenceCount).toBe(0);
  });
});
