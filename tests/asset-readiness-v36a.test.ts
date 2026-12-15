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
    const resolver = new AssetResolver(ASSET_REGISTRY, './', DEFAULT_PRODUCTION_PACK);

    // Unpopulated default pack falls back cleanly to greybox SVGs
    const basePortrait = resolver.resolve('characters/hsiabo/vn/neutral.png');
    expect(basePortrait.isApproved).toBe(false);
    expect(basePortrait.mimeType).toBe('image/svg+xml');
    expect(basePortrait.variantTier).toBe('placeholder');

    // UI slots return null without adding missing diagnostics when deferred
    expect(resolver.resolveUiSlot('ui/brand/logo_primary.png')).toBeNull();
    expect(resolver.getMissingDiagnostics()).toEqual([]);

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

  it('validates audio-contract.json gating and SoundEngine bus/lifecycle contracts without unapproved files', () => {
    expect(AUDIO_CONTRACT.releaseStatus).toBe('unapproved_placeholder_only');
    for (const sfx of Object.values(AUDIO_CONTRACT.sfx)) {
      expect(sfx.approvalStatus).not.toBe('approved');
      expect(sfx.approvedPath).toBeNull();
    }
    for (const bgm of Object.values(AUDIO_CONTRACT.bgm)) {
      expect(bgm.approvalStatus).not.toBe('approved');
      expect(bgm.approvedPath).toBeNull();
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
    expect(soundEngine.getTelemetry().approvedAudioFilesCount).toBe(0);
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

  it('runs deterministic dry-run, real import, idempotency, source-immutability, and rejection checks', { timeout: 60000 }, async () => {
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
    expect(negReport.summary.duplicateConflictsCount).toBe(1);
    expect(negReport.summary.incompleteSequenceCount).toBe(1); // walk_00..01 incomplete (missing 02..05); idle_00 was rejected on foot anchor
    expect(ASSET_PIPELINE_SPEC.kinds.portrait.maxExpressionDriftPx).toBe(4);
  });
});
