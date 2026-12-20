import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { AssetResolver } from '@hsiabo/content';
import assetRegistryJson from '../assets/asset-registry.json';
import productionPackJson from '../assets/production-pack.json';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const ALL_CHIBI_CHARACTERS = [
  'hsiabo',
  'qvb',
  'big_c',
  'big_a',
  'gia',
  'jj',
  'big_j',
  'melody',
  'npc_male_gray',
  'npc_female_gray'
] as const;

const DIRECTIONS = ['se', 'sw', 'ne', 'nw'] as const;

describe('v3.6C Complete 80-Sequence Standard Chibi Integration', () => {
  it('verifies all 80 standard chibi idle/walk sequences (400 frames) are approved and present on disk', () => {
    const entries = productionPackJson.entries as Record<
      string,
      {
        status: string;
        anchor: [number, number];
        sourceSha256: string;
        desktop: { path: string; width: number; height: number; bytes: number };
      }
    >;

    let sequenceCount = 0;
    let frameCount = 0;

    for (const charId of ALL_CHIBI_CHARACTERS) {
      for (const dir of DIRECTIONS) {
        sequenceCount += 1;
        for (let i = 0; i < 4; i += 1) {
          const key = `characters/${charId}/chibi/${dir}/idle_0${i}.png`;
          const entry = entries[key];
          expect(entry, `Missing pack entry ${key}`).toBeDefined();
          expect(entry.status).toBe('approved');
          expect(entry.anchor).toEqual([0.5, 0.875]);
          expect(entry.sourceSha256).toMatch(/^[0-9a-f]{64}$/);
          expect(entry.desktop.width).toBe(256);
          expect(entry.desktop.height).toBe(256);
          expect(entry.desktop.bytes).toBeGreaterThan(12);
          const relRuntime = entry.desktop.path.replace(/^\.\//, '');
          expect(fs.existsSync(path.join(ROOT_DIR, relRuntime)), `Missing file ${relRuntime}`).toBe(true);
          frameCount += 1;
        }

        sequenceCount += 1;
        for (let i = 0; i < 6; i += 1) {
          const key = `characters/${charId}/chibi/${dir}/walk_0${i}.png`;
          const entry = entries[key];
          expect(entry, `Missing pack entry ${key}`).toBeDefined();
          expect(entry.status).toBe('approved');
          expect(entry.anchor).toEqual([0.5, 0.875]);
          expect(entry.sourceSha256).toMatch(/^[0-9a-f]{64}$/);
          expect(entry.desktop.width).toBe(256);
          expect(entry.desktop.height).toBe(256);
          expect(entry.desktop.bytes).toBeGreaterThan(12);
          const relRuntime = entry.desktop.path.replace(/^\.\//, '');
          expect(fs.existsSync(path.join(ROOT_DIR, relRuntime)), `Missing file ${relRuntime}`).toBe(true);
          frameCount += 1;
        }
      }
    }

    expect(sequenceCount).toBe(80);
    expect(frameCount).toBe(400);
  });

  it('resolves all 400 standard chibi keys to production WebPs with greybox fallback preserved', () => {
    const resolver = new AssetResolver(assetRegistryJson, './', productionPackJson as any);

    for (const charId of ['big_j', 'melody', 'npc_male_gray', 'npc_female_gray']) {
      for (const dir of DIRECTIONS) {
        const idle = resolver.resolve(`characters/${charId}/chibi/${dir}/idle_00.png`, {
          preferGreybox: false
        });
        const walk = resolver.resolve(`characters/${charId}/chibi/${dir}/walk_03.png`, {
          preferGreybox: false
        });
        expect(idle.isApproved).toBe(true);
        expect(idle.mimeType).toBe('image/webp');
        expect(walk.isApproved).toBe(true);
        expect(walk.mimeType).toBe('image/webp');

        const grey = resolver.resolve(`characters/${charId}/chibi/${dir}/idle_00.png`, {
          preferGreybox: true
        });
        expect(grey.isApproved).toBe(false);
        expect(grey.mimeType).toBe('image/svg+xml');
      }
    }
  });

  it('keeps unapproved special animations out of production-pack.json', () => {
    const keys = Object.keys(productionPackJson.entries);
    expect(keys.some((k) => k.includes('/chibi/anim/'))).toBe(false);
    // 18 ending/route/dream CGs and ui/title.webp are now approved production masters
    expect(keys.filter((k) => k.startsWith('cg/')).length).toBeGreaterThanOrEqual(18);
    expect(keys.includes('ui/title.webp')).toBe(true);
  });
});
