import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  branchFromReplayableSave,
  createDefaultAccountMeta,
  createNewGameState,
  createReplayableSnapshot,
  exportSaveJson,
  importSaveJson,
  migrateGameState,
  validateAccountMeta
} from '@hsiabo/game-core';
import {
  createLocalPreviewClient,
  HsiaboLocalDatabase,
  SLOT_IDS
} from '@hsiabo/cloud-client';
import { resolveSaveSlotVisual } from '../apps/game/src/ui/modals/saveThumbnail';

describe('Local Saves, Migration, Device Conflict & Social Preview (Acceptance #8)', () => {
  it('supports 10 independent slots, checkpoints, export/import validation, migration & corrupt quarantine', async () => {
    const db = new HsiaboLocalDatabase(`test_db_${Date.now()}`);
    const client = createLocalPreviewClient(db);
    const uid = 'preview_a';

    // 10 independent slots
    for (let i = 1; i <= 10; i++) {
      const s = createNewGameState({ name: `Slot ${i}`, startWithIntroScene: false });
      s.player.rizz = 20 + i;
      await client.saves.saveSlot(uid, `slot_${i}`, s);
    }
    const slots = await client.saves.listSlots(uid);
    expect(slots).toHaveLength(10);
    expect(slots[4].state.player.rizz).toBe(25);

    // Checkpoints capped at 3
    for (let c = 1; c <= 4; c++) {
      await client.saves.createCheckpoint(uid, 'slot_1', `CP ${c}`, slots[0].state);
    }
    const cps = await client.saves.listCheckpoints(uid, 'slot_1');
    expect(cps).toHaveLength(3);

    // Export/import checksum & corruption quarantine
    const exported = exportSaveJson(slots[0].state);
    const importedOk = importSaveJson(exported);
    expect(importedOk.ok).toBe(true);
    expect(importedOk.state?.player.rizz).toBe(21);

    const tampered = exported.replace('"rizz": 21', '"rizz": 9999');
    const importedBad = importSaveJson(tampered);
    expect(importedBad.ok).toBe(false);
    await client.saves.saveCorruptBackup(importedBad.error!, importedBad.rawPreserved!);
    expect(await client.saves.listCorruptBackups()).toHaveLength(1);

    // v0 -> v1 migration
    const mig = migrateGameState({
      schemaVersion: 0,
      timelineId: 'legacy_tl',
      name: 'Legacy',
      virtualMinute: 500,
      rngSeed: 123,
      difficulty: 'normal',
      currentMapId: 'bedroom',
      player: { energy: 80, cashTwd: 1500, skills: { stem: 60 }, grades: { average: 70 } },
      relationships: {},
      flags: {},
      completedScenes: {}
    });
    expect(mig.ok).toBe(true);
    expect(mig.state?.schemaVersion).toBe(1);
    expect(mig.state?.player.stellarJade).toBe(1600);
  });

  it('links guest saves without overwrite, validates demo invite, handles Device A/B conflict & fork', async () => {
    const db = new HsiaboLocalDatabase(`test_sync_${Date.now()}`);
    const client = createLocalPreviewClient(db);

    const invBad = await client.invite.redeemCode('BAD-CODE', 'preview_b');
    expect(invBad.ok).toBe(false);
    const invOk = await client.invite.redeemCode('HSIABO-DEMO', 'preview_b');
    expect(invOk.ok).toBe(true);

    // Guest creates a save, profile A already has slot_1 -> linking imports into slot_2 without overwrite
    const guestState = createNewGameState({ name: 'Guest Run', startWithIntroScene: false });
    guestState.player.rizz = 77;
    await client.saves.saveSlot('local_guest', 'slot_1', guestState);

    const existingA = createNewGameState({ name: 'Profile A Original', startWithIntroScene: false });
    await client.saves.saveSlot('preview_a', 'slot_1', existingA);

    const linkRes = await client.auth.linkGuestSavesToProfile('preview_a');
    expect(linkRes.importedSlotIds).toEqual(['slot_2']);
    const slot1After = await client.saves.loadSlot('preview_a', 'slot_1');
    expect(slot1After?.name).toBe('Profile A Original');

    // Device A/B CAS conflict
    await client.sync.setActiveDeviceId('device_a');
    const push1 = await client.sync.pushSlotRevision('preview_a', 'slot_1', existingA, 'idem_1');
    expect(push1.status).toBe('synced');
    expect(push1.newHeadRevision).toBe(1);

    // Device B pushes rev 2
    await client.sync.setActiveDeviceId('device_b');
    const pushB = await client.sync.pushSlotRevision(
      'preview_a',
      'slot_1',
      { ...existingA, baseRevision: 1, revision: 2, virtualMinute: 600 },
      'idem_2'
    );
    expect(pushB.status).toBe('synced');

    // Device A tries to push with stale baseRevision 1 -> conflict!
    await client.sync.setActiveDeviceId('device_a');
    const pushStale = await client.sync.pushSlotRevision(
      'preview_a',
      'slot_1',
      { ...existingA, baseRevision: 1, revision: 2, virtualMinute: 550 },
      'idem_3'
    );
    expect(pushStale.status).toBe('conflict');
    expect(pushStale.conflict).toBeDefined();

    // Fork both preserves both timelines
    const resolved = await client.sync.resolveConflict('preview_a', pushStale.conflict!, 'fork_both');
    expect(resolved.ok).toBe(true);
    expect(resolved.forkedSlotId).toBe('slot_3');
  });

  it('filters social feed/leaderboard by friends/block and forbids private achievement shares', async () => {
    const db = new HsiaboLocalDatabase(`test_social_${Date.now()}`);
    const client = createLocalPreviewClient(db);
    const uid = 'preview_a';

    const privShare = await client.social.shareAchievement(uid, 'qvb', 'QVB.');
    expect(privShare.ok).toBe(false);

    const pubShare = await client.social.shareAchievement(uid, 'day30', 'First Month');
    expect(pubShare.ok).toBe(true);

    const lbGlobal = await client.social.listLeaderboard(uid, 'rizz', 'global');
    const lbFriends = await client.social.listLeaderboard(uid, 'rizz', 'friends');
    expect(lbGlobal.length).toBeGreaterThan(lbFriends.length);
    expect(lbGlobal.every((e) => e.verified === false)).toBe(true);

    await client.social.blockUser(uid, 'demo_friend_1');
    const lbAfterBlock = await client.social.listLeaderboard(uid, 'rizz', 'friends');
    expect(lbAfterBlock.some((e) => e.userId === 'demo_friend_1')).toBe(false);
  });

  it('migrates legacy AccountMeta without presentationThemeMode losslessly', () => {
    const base = createDefaultAccountMeta('legacy_acc');
    const legacyRaw = {
      ...base,
      unlockedEndings: ['end.test'],
      settings: {
        audioVolume: 0.5,
        muted: true,
        reducedMotion: true,
        textSpeed: 'fast' as const,
        accessibleRizz: true,
        untimedVocab: false,
        preferGreybox: false,
        autoSaveEnabled: true
      }
    };
    const validated = validateAccountMeta(legacyRaw);
    expect(validated.unlockedEndings).toEqual(['end.test']);
    expect(validated.settings.muted).toBe(true);
    expect(validated.settings.presentationThemeMode).toBe('follow_time');
    expect(validated.settings.preferGreybox).toBe(false);
    expect(validated.settings.preferGreyboxExplicit).toBe(false);
  });

  it('defaults preferGreybox to false, migrates untouched legacy true to false, and preserves explicit user greybox choice', () => {
    const fresh = createDefaultAccountMeta('fresh_acc');
    expect(fresh.settings.preferGreybox).toBe(false);
    expect(fresh.settings.preferGreyboxExplicit).toBe(false);

    // Untouched legacy v3.6A profile with preferGreybox: true (no preferGreyboxExplicit) -> migrates to production-first
    const legacyUntouched = {
      ...fresh,
      settings: {
        ...fresh.settings,
        preferGreybox: true,
        preferGreyboxExplicit: undefined
      }
    };
    const migrated = validateAccountMeta(legacyUntouched);
    expect(migrated.settings.preferGreybox).toBe(false);
    expect(migrated.settings.preferGreyboxExplicit).toBe(false);

    // Explicit user greybox preference (preferGreyboxExplicit: true, preferGreybox: true) -> preserved
    const explicitGreybox = {
      ...fresh,
      settings: {
        ...fresh.settings,
        preferGreybox: true,
        preferGreyboxExplicit: true
      }
    };
    const preserved = validateAccountMeta(explicitGreybox);
    expect(preserved.settings.preferGreybox).toBe(true);
    expect(preserved.settings.preferGreyboxExplicit).toBe(true);
  });

  it('promotes Compact Floating (aokana) as default VN mode, migrates untouched legacy profiles, and preserves explicit choices', () => {
    const fresh = createDefaultAccountMeta('vn_fresh');
    expect(fresh.settings.vnPresentationMode).toBe('aokana');
    expect(fresh.settings.vnPresentationModeExplicit).toBe(false);

    const legacyUntouched = {
      ...fresh,
      settings: {
        ...fresh.settings,
        vnPresentationMode: 'classic' as const,
        vnPresentationModeExplicit: undefined
      }
    };
    const migrated = validateAccountMeta(legacyUntouched);
    expect(migrated.settings.vnPresentationMode).toBe('aokana');
    expect(migrated.settings.vnPresentationModeExplicit).toBe(false);

    const explicitSenren = {
      ...fresh,
      settings: {
        ...fresh.settings,
        vnPresentationMode: 'senren' as const,
        vnPresentationModeExplicit: true
      }
    };
    const preserved = validateAccountMeta(explicitSenren);
    expect(preserved.settings.vnPresentationMode).toBe('senren');
    expect(preserved.settings.vnPresentationModeExplicit).toBe(true);
  });

  it('migrates legacy saves without lastSaveMeta/thumbnail fields safely and resolves graceful visual fallback across 10 slots', () => {
    expect(SLOT_IDS).toHaveLength(10);
    const fresh = createNewGameState({ name: 'Legacy Run', startWithIntroScene: false });
    const legacyPlain = { ...fresh } as Record<string, unknown>;
    delete legacyPlain.lastSaveMeta;
    legacyPlain.currentMapId = 'classroom';
    const migrated = migrateGameState(legacyPlain);
    expect(migrated.ok).toBe(true);
    expect(migrated.state).toBeTruthy();

    const imported = importSaveJson(JSON.stringify(legacyPlain));
    expect(imported.ok).toBe(true);
    expect(imported.state?.currentMapId).toBe('classroom');

    const visual = resolveSaveSlotVisual({
      slotId: 'slot_1',
      ownerUserId: 'local_guest',
      timelineId: imported.state!.timelineId,
      name: imported.state!.name,
      updatedAtIso: imported.state!.updatedAtIso,
      virtualMinute: imported.state!.virtualMinute,
      dayIndex: 1,
      revision: imported.state!.revision,
      baseRevision: imported.state!.baseRevision,
      checksum: 'legacy',
      state: imported.state!
    });
    expect(visual.bgKey).toBe('backgrounds/vn/classroom_morning.webp');
    expect(visual.isLegacyFallback).toBe(true);
    expect(visual.locationTitle).toContain('教室');
  });

  it('creates locked replayable manual saves and branches playable post-ending timelines without mutating the bookmark', () => {
    const ended = createNewGameState({ name: 'Ended Run', startWithIntroScene: false });
    ended.virtualMinute = 41 * 1440 + 1080; // Day 42 18:00
    ended.worldlineEnded = true;
    ended.player.rizz = 88;
    ended.relationships.melody.affection = 92;

    const bookmark = createReplayableSnapshot(ended, { name: '結局前書籤' });
    expect(bookmark.replayableBookmark).toBe(true);
    expect(bookmark.worldlineEnded).toBe(false);
    expect(bookmark.flags['continued_after_ending']).toBe(true);
    expect(bookmark.virtualMinute).toBe(ended.virtualMinute);
    expect(bookmark.player.rizz).toBe(88);
    expect(ended.worldlineEnded).toBe(true); // original untouched

    const branched = branchFromReplayableSave(bookmark);
    expect(branched.timelineId).not.toBe(bookmark.timelineId);
    expect(branched.parentTimelineId).toBe(bookmark.timelineId);
    expect(branched.replayableBookmark).toBe(false);
    expect(branched.worldlineEnded).toBe(false);
    expect(branched.relationships.melody.affection).toBe(92);

    // Round-trips cleanly through JSON backup export/import
    const roundTrip = importSaveJson(exportSaveJson(bookmark));
    expect(roundTrip.ok).toBe(true);
    expect(roundTrip.state?.replayableBookmark).toBe(true);
    expect(roundTrip.state?.virtualMinute).toBe(ended.virtualMinute);

    const visual = resolveSaveSlotVisual({
      slotId: 'slot_2',
      ownerUserId: 'local_guest',
      timelineId: bookmark.timelineId,
      name: bookmark.name,
      updatedAtIso: bookmark.updatedAtIso,
      virtualMinute: bookmark.virtualMinute,
      dayIndex: 42,
      revision: bookmark.revision,
      baseRevision: bookmark.baseRevision,
      checksum: 'chk',
      state: bookmark
    });
    expect(visual.isReplayableBookmark).toBe(true);
    expect(visual.isEnded).toBe(false);
  });
});
