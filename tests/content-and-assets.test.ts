import { describe, expect, it } from 'vitest';
import {
  ALL_SCENES,
  ASSET_REGISTRY,
  AssetResolver,
  EXPANSION_ARCS,
  EXPANSION_SCENE_META,
  FIRST30_CALENDAR,
  MEMORIES_CATALOG,
  NARRATIVE_MANIFEST,
  OUTING_CATALOG,
  VOCAB_QUESTIONS,
  VOCAB_WORDS,
  WORLD_LAYOUTS
} from '@hsiabo/content';
import {
  advanceActiveScene,
  ALL_KNOWN_EXTERNAL_FLAGS,
  createNewGameState,
  getVisibleChoices,
  selectActiveSceneChoice,
  startScene
} from '@hsiabo/game-core';

describe('Static Content Counts, Assets & Graph Integrity (1,002 Scenes)', () => {
  it('matches canonical counts for scenes, lines, choices, calendar, vocab, memories, maps, and expansion metadata', () => {
    expect(ALL_SCENES).toHaveLength(1002);
    let lines = 0;
    let choices = 0;
    let options = 0;
    let endings = 0;
    for (const s of ALL_SCENES) {
      if (s.category === 'endings') endings++;
      for (const n of s.nodes) {
        if (n.type === 'line') lines++;
        else if (n.type === 'choice') {
          choices++;
          options += n.choices.length;
        }
      }
    }
    expect(lines).toBe(6932);
    expect(choices).toBe(168);
    expect(options).toBe(407);
    expect(endings).toBe(32);
    expect(EXPANSION_ARCS).toHaveLength(35);
    expect(Object.keys(EXPANSION_SCENE_META)).toHaveLength(693);
    expect(FIRST30_CALENDAR.days).toHaveLength(30);
    expect(FIRST30_CALENDAR.days.reduce((a, d) => a + d.events.length, 0)).toBe(228);
    expect(MEMORIES_CATALOG).toHaveLength(70);
    expect(OUTING_CATALOG).toHaveLength(35);
    expect(VOCAB_WORDS).toHaveLength(196);
    expect(VOCAB_WORDS.filter((w) => w.gradedEligible)).toHaveLength(189);
    expect(VOCAB_QUESTIONS).toHaveLength(567);
    expect(Object.keys(WORLD_LAYOUTS.scenes)).toHaveLength(24);
    expect(Object.keys(ASSET_REGISTRY.entries)).toHaveLength(1150);
    expect(ALL_KNOWN_EXTERNAL_FLAGS.length).toBeGreaterThanOrEqual(110);
  });

  it('resolves all 49 story asset keys, supports live asset swap without state mutation, and builds missing fallback', () => {
    const resolver = new AssetResolver(ASSET_REGISTRY, './');
    for (const key of NARRATIVE_MANIFEST.assetKeys) {
      const resolved = resolver.resolve(key);
      expect(resolved.isFallback).toBe(false);
      expect(resolved.mimeType).toBe('image/svg+xml');
    }

    const beforeState = createNewGameState({ startWithIntroScene: false });
    resolver.registerOverride('characters/qvb/vn/neutral.png', './assets/swap-sample/swap_test_badge.svg');
    const swapped = resolver.resolve('characters/qvb/vn/neutral.png');
    expect(swapped.isApproved).toBe(true);
    expect(swapped.url).toBe('./assets/swap-sample/swap_test_badge.svg');
    expect(beforeState.playerCell).toEqual([1, 10]);

    const missing = resolver.resolve('characters/nonexistent/vn/smile.png');
    expect(missing.isFallback).toBe(true);
    expect(missing.url.startsWith('data:image/svg+xml')).toBe(true);
    expect(resolver.getMissingDiagnostics()).toContain('characters/nonexistent/vn/smile.png');
  });

  it('can start and walk every one of all 1,000 scenes cleanly to an end node in isolated QA mode', () => {
    for (const scene of ALL_SCENES) {
      let state = createNewGameState({ startWithIntroScene: false });
      const started = startScene(state, scene.id, { replayMode: true });
      expect(started.started, `Scene ${scene.id} should start`).toBe(true);
      state = started.state;

      let steps = 0;
      let reachedEnd = false;
      while (state.activeScene && steps < 200) {
        steps++;
        const node = scene.nodes.find((n) => n.id === state.activeScene!.nodeId);
        expect(node, `Missing node in ${scene.id}`).toBeDefined();
        if (!node) break;
        if (node.type === 'choice') {
          const avail = getVisibleChoices(state, state.activeScene!).find((c) => c.available);
          expect(avail).toBeDefined();
          const picked = selectActiveSceneChoice(state, avail!.originalIndex);
          expect(picked.ok).toBe(true);
          state = picked.state;
        } else {
          if (node.type === 'end') reachedEnd = true;
          const adv = advanceActiveScene(state);
          state = adv.state;
        }
      }
      expect(reachedEnd, `Scene ${scene.id} should reach end`).toBe(true);
      expect(state.activeScene).toBeNull();
    }
  });
});
