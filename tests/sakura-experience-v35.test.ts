import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  createNewGameState,
  exportSaveJson,
  getDayIndex,
  importSaveJson,
  migrateGameState
} from '@hsiabo/game-core';
import {
  createLocalPreviewClient,
  HsiaboLocalDatabase,
  type SaveSlotRecord
} from '@hsiabo/cloud-client';
import {
  getPlayerFacingNextEvent,
  isSpoilerCalendarEvent,
  localizeCalendarKind,
  localizeSkillName
} from '../apps/game/src/ui/hudLocalization';
import { getVnPortraitAnchorLeft } from '../apps/game/src/ui/vn/VNOverlay';

describe('Project Sakura v3.5 Experience Helpers', () => {
  it('computes deterministic VN character portrait horizontal anchors for 1, 2, and 3 slots', () => {
    expect(getVnPortraitAnchorLeft(1, 0)).toBe('50%');

    expect(getVnPortraitAnchorLeft(2, 0)).toBe('32%');
    expect(getVnPortraitAnchorLeft(2, 1)).toBe('68%');

    expect(getVnPortraitAnchorLeft(3, 0)).toBe('20%');
    expect(getVnPortraitAnchorLeft(3, 1)).toBe('50%');
    expect(getVnPortraitAnchorLeft(3, 2)).toBe('80%');
  });

  it('localizes calendar categories and student skills cleanly without exposing internal identifiers', () => {
    expect(localizeCalendarKind('class')).toBe('課程');
    expect(localizeCalendarKind('fixed')).toBe('社團 / 賽事');
    expect(localizeCalendarKind('deadline')).toBe('截止');
    expect(localizeCalendarKind('invitation')).toBe('邀請');

    expect(localizeSkillName('stem')).toBe('數理 STEM');
    expect(localizeSkillName('robotics')).toBe('機器人實作');
    expect(localizeSkillName('speaking')).toBe('演說表達');
  });

  it('prevents unattained story/opportunity spoiler events from leaking in Student Planner & HUD', () => {
    const gs = createNewGameState({ startWithIntroScene: false });

    expect(
      isSpoilerCalendarEvent(gs, {
        id: 'd01.arrival',
        kind: 'story',
        sceneId: 'common.02'
      })
    ).toBe(false);

    expect(
      isSpoilerCalendarEvent(gs, {
        id: 'd01.secret_opp',
        kind: 'opportunity',
        sceneId: 'secret.01'
      })
    ).toBe(true);

    expect(
      isSpoilerCalendarEvent(gs, {
        id: 'd05.hidden_story',
        kind: 'story',
        sceneId: 'hidden.05'
      })
    ).toBe(true);

    // Once completed or accepted, previously seen items appear cleanly in player logs
    gs.completedScenes['hidden.05'] = true;
    expect(
      isSpoilerCalendarEvent(gs, {
        id: 'd05.hidden_story',
        kind: 'story',
        sceneId: 'hidden.05'
      })
    ).toBe(false);

    gs.virtualMinute = 420;
    const next = getPlayerFacingNextEvent(gs);
    expect(next?.title).toBe('到校集合');
  });

  it('preserves full SaveSlotRecord metadata and handles legacy save payloads safely', async () => {
    const db = new HsiaboLocalDatabase(`sakura_v35_test_${Date.now()}`);
    const client = createLocalPreviewClient(db);
    const gs = createNewGameState({ name: '測試存檔線', startWithIntroScene: false });
    gs.currentMapId = 'classroom';
    gs.virtualMinute = 510;

    const saved: SaveSlotRecord = await client.saves.saveSlot('guest', 'slot_1', gs);
    expect(saved.slotId).toBe('slot_1');
    expect(saved.name).toBe('測試存檔線');
    expect(saved.dayIndex).toBe(1);
    expect(saved.virtualMinute).toBe(510);
    expect(saved.state.currentMapId).toBe('classroom');

    // Valid checksum export/import preserves location and metadata
    const exported = exportSaveJson(saved.state);
    const importedOk = importSaveJson(exported);
    expect(importedOk.ok).toBe(true);
    expect(importedOk.state?.currentMapId).toBe('classroom');

    // Legacy partial v0 save object safely migrates with defaults
    const migratedResult = migrateGameState({
      schemaVersion: 0,
      timelineId: 'legacy_v35',
      name: 'Legacy',
      virtualMinute: 510,
      rngSeed: 42,
      difficulty: 'normal',
      currentMapId: 'bedroom',
      player: { energy: 85, cashTwd: 1200, skills: { stem: 65 }, grades: { average: 75 } },
      relationships: {},
      flags: {},
      completedScenes: {}
    });
    expect(migratedResult.ok).toBe(true);
    expect(getDayIndex(migratedResult.state!.virtualMinute)).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(migratedResult.state!.inventory.ownedMemoryIds)).toBe(true);
    expect(migratedResult.state!.player.stellarJade).toBe(1600);
    expect(migratedResult.state!.player.cashTwd).toBeTypeOf('number');
  });
});
