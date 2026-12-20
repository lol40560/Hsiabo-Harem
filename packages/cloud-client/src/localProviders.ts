import { ACHIEVEMENTS_CONFIG, GAMEPLAY_CONFIG } from '@hsiabo/content';
import {
  computeSaveChecksum,
  createDefaultAccountMeta,
  CURRENT_SAVE_SCHEMA_VERSION,
  exportSaveJson,
  getDayIndex,
  validateAccountMeta,
  type AccountMeta,
  type GameState
} from '@hsiabo/game-core';
import type {
  AuthProvider,
  CheckpointRecord,
  CloudSyncConflict,
  CloudSyncProvider,
  CorruptBackupRecord,
  FriendEntry,
  InviteProvider,
  LeaderboardEntry,
  PreviewUserProfile,
  SaveRepository,
  SaveSlotRecord,
  SocialFeedItem,
  SocialProvider,
  SyncPushResult
} from './interfaces';
import { defaultLocalDb, HsiaboLocalDatabase, PREVIEW_PROFILES } from './localDb';

export const SLOT_IDS = Array.from({ length: 10 }, (_, i) => `slot_${i + 1}`);

export class SaveSlotChangedError extends Error {}

export class LocalIndexedDbSaveRepository implements SaveRepository {
  private readonly db: HsiaboLocalDatabase;

  constructor(db: HsiaboLocalDatabase = defaultLocalDb) {
    this.db = db;
  }

  public async listSlots(ownerUserId: string): Promise<SaveSlotRecord[]> {
    const rows = await this.db.saveSlots.where('ownerUserId').equals(ownerUserId).toArray();
    return rows.sort((a, b) => {
      const na = parseInt(a.slotId.replace('slot_', ''), 10) || 99;
      const nb = parseInt(b.slotId.replace('slot_', ''), 10) || 99;
      return na - nb;
    });
  }

  public async saveSlot(
    ownerUserId: string,
    slotId: string,
    state: GameState,
    options?: { expectedSlot: SaveSlotRecord | null }
  ): Promise<SaveSlotRecord> {
    if (!SLOT_IDS.includes(slotId)) {
      throw new Error(`Invalid slot ID ${slotId}; must be slot_1..slot_10`);
    }
    const now = new Date().toISOString();
    const record: SaveSlotRecord & { pk: string } = {
      pk: `${ownerUserId}:${slotId}`,
      slotId,
      ownerUserId,
      timelineId: state.timelineId,
      name: state.name,
      updatedAtIso: now,
      virtualMinute: state.virtualMinute,
      dayIndex: getDayIndex(state.virtualMinute),
      revision: state.revision,
      baseRevision: state.baseRevision,
      checksum: computeSaveChecksum(state),
      state: {
        ...state,
        updatedAtIso: now,
        lastSaveMeta: {
          slotId,
          deviceId: state.lastSaveMeta?.deviceId ?? 'device_a',
          savedAtIso: now
        }
      }
    };
    if (options) {
      await this.db.transaction('rw', this.db.saveSlots, async () => {
        const current = await this.db.saveSlots.get(record.pk);
        const expected = options.expectedSlot;
        const matches = expected
          ? current?.updatedAtIso === expected.updatedAtIso &&
            current.checksum === expected.checksum && current.name === expected.name
          : !current;
        if (!matches) throw new SaveSlotChangedError();
        await this.db.saveSlots.put(record);
      });
    } else {
      await this.db.saveSlots.put(record);
    }
    return record;
  }

  public async loadSlot(ownerUserId: string, slotId: string): Promise<SaveSlotRecord | null> {
    const row = await this.db.saveSlots.get(`${ownerUserId}:${slotId}`);
    return row ?? null;
  }

  public async saveEnding(
    ownerUserId: string,
    slotId: string,
    state: GameState,
    endingIds: string[],
    ngPlusUnlocked: boolean
  ): Promise<{ slot: SaveSlotRecord; meta: AccountMeta }> {
    return this.db.transaction('rw', this.db.saveSlots, this.db.accountMeta, async () => {
      const existing = await this.loadSlot(ownerUserId, slotId);
      if (existing && (existing.timelineId !== state.timelineId || existing.revision > state.revision)) {
        throw new SaveSlotChangedError();
      }
      const current = await this.getAccountMeta(ownerUserId);
      const slot = await this.saveSlot(ownerUserId, slotId, state);
      const meta = await this.saveAccountMeta(ownerUserId, {
        ...current,
        unlockedEndings: [...new Set([...current.unlockedEndings, ...endingIds])],
        ngPlusUnlocked: current.ngPlusUnlocked || ngPlusUnlocked
      });
      return { slot, meta };
    });
  }

  public async renameSlot(ownerUserId: string, slotId: string, newName: string): Promise<void> {
    const row = await this.db.saveSlots.get(`${ownerUserId}:${slotId}`);
    if (!row) return;
    const trimmed = newName.trim().slice(0, 40) || row.name;
    const nextState: GameState = { ...row.state, name: trimmed };
    await this.db.saveSlots.put({
      ...row,
      name: trimmed,
      checksum: computeSaveChecksum(nextState),
      state: nextState
    });
  }

  public async deleteSlot(ownerUserId: string, slotId: string): Promise<void> {
    await this.db.saveSlots.delete(`${ownerUserId}:${slotId}`);
    const cps = await this.listCheckpoints(ownerUserId, slotId);
    for (const c of cps) {
      await this.db.checkpoints.delete(c.checkpointId);
    }
  }

  public async createCheckpoint(
    ownerUserId: string,
    slotId: string,
    label: string,
    state: GameState
  ): Promise<CheckpointRecord> {
    const existing = await this.listCheckpoints(ownerUserId, slotId);
    const maxPerSlot = GAMEPLAY_CONFIG.saves.checkpointsPerSlot;
    if (existing.length >= maxPerSlot) {
      const oldest = existing[existing.length - 1];
      if (oldest) await this.db.checkpoints.delete(oldest.checkpointId);
    }
    const rec: CheckpointRecord = {
      checkpointId: `cp_${slotId}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      slotId,
      ownerUserId,
      label,
      createdAtIso: new Date().toISOString(),
      virtualMinute: state.virtualMinute,
      state
    };
    await this.db.checkpoints.put(rec);
    return rec;
  }

  public async listCheckpoints(ownerUserId: string, slotId: string): Promise<CheckpointRecord[]> {
    const rows = await this.db.checkpoints
      .where('slotId')
      .equals(slotId)
      .filter((r) => r.ownerUserId === ownerUserId)
      .toArray();
    return rows.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }

  public async saveCorruptBackup(reason: string, rawPayload: string): Promise<CorruptBackupRecord> {
    const rec: CorruptBackupRecord = {
      backupId: `corrupt_${Date.now()}`,
      createdAtIso: new Date().toISOString(),
      reason,
      rawPayload
    };
    await this.db.corruptBackups.put(rec);
    return rec;
  }

  public async listCorruptBackups(): Promise<CorruptBackupRecord[]> {
    return this.db.corruptBackups.orderBy('createdAtIso').reverse().toArray();
  }

  public async getAccountMeta(ownerUserId: string): Promise<AccountMeta> {
    const row = await this.db.accountMeta.get(ownerUserId);
    if (!row) {
      const fresh = createDefaultAccountMeta(ownerUserId);
      await this.db.accountMeta.put(fresh);
      return fresh;
    }
    return validateAccountMeta(row);
  }

  public async saveAccountMeta(ownerUserId: string, meta: AccountMeta): Promise<AccountMeta> {
    const validated = validateAccountMeta({ ...meta, accountId: ownerUserId });
    await this.db.accountMeta.put(validated);
    return validated;
  }
}

export class LocalPreviewAuthProvider implements AuthProvider {
  public readonly isLocalPreview = true;
  private readonly db: HsiaboLocalDatabase;
  private readonly saves: SaveRepository;

  constructor(db: HsiaboLocalDatabase = defaultLocalDb, saves?: SaveRepository) {
    this.db = db;
    this.saves = saves ?? new LocalIndexedDbSaveRepository(db);
  }

  public async getCurrentUser(): Promise<PreviewUserProfile | null> {
    const rec = await this.db.kv.get('current_user');
    if (!rec || !rec.value) return null;
    return rec.value as PreviewUserProfile;
  }

  public async signInAsGuest(): Promise<PreviewUserProfile> {
    const user = { ...PREVIEW_PROFILES.guest };
    await this.db.kv.put({ key: 'current_user', value: user });
    return user;
  }

  public async signInLocalPreviewProfile(
    profileId: 'preview_a' | 'preview_b'
  ): Promise<PreviewUserProfile> {
    const saved = await this.db.kv.get(`profile:${profileId}`);
    const user: PreviewUserProfile = saved?.value
      ? (saved.value as PreviewUserProfile)
      : { ...PREVIEW_PROFILES[profileId] };
    await this.db.kv.put({ key: `profile:${profileId}`, value: user });
    await this.db.kv.put({ key: 'current_user', value: user });
    return user;
  }

  public async linkGuestSavesToProfile(
    targetProfileId: 'preview_a' | 'preview_b'
  ): Promise<{
    user: PreviewUserProfile;
    importedSlotIds: string[];
    overflowBackups: string[];
  }> {
    const user = await this.signInLocalPreviewProfile(targetProfileId);
    const guestSlots = await this.saves.listSlots(PREVIEW_PROFILES.guest.userId);
    const targetSlots = await this.saves.listSlots(user.userId);
    const usedIds = new Set(targetSlots.map((s) => s.slotId));

    const importedSlotIds: string[] = [];
    const overflowBackups: string[] = [];

    for (const gs of guestSlots) {
      const freeSlot = SLOT_IDS.find((id) => !usedIds.has(id));
      if (freeSlot) {
        usedIds.add(freeSlot);
        const clonedState: GameState = {
          ...gs.state,
          timelineId: `${gs.state.timelineId}_linked_${Date.now()}`
        };
        await this.saves.saveSlot(user.userId, freeSlot, clonedState);
        importedSlotIds.push(freeSlot);
      } else {
        overflowBackups.push(exportSaveJson(gs.state));
      }
    }

    // Union account meta unlock IDs cleanly
    const guestMeta = await this.saves.getAccountMeta(PREVIEW_PROFILES.guest.userId);
    const targetMeta = await this.saves.getAccountMeta(user.userId);
    await this.saves.saveAccountMeta(user.userId, {
      ...targetMeta,
      galleryCgIds: Array.from(new Set([...targetMeta.galleryCgIds, ...guestMeta.galleryCgIds])),
      unlockedEndings: Array.from(
        new Set([...targetMeta.unlockedEndings, ...guestMeta.unlockedEndings])
      ),
      unlockedMemoryIds: Array.from(
        new Set([...targetMeta.unlockedMemoryIds, ...guestMeta.unlockedMemoryIds])
      ),
      unlockedDreamIds: Array.from(
        new Set([...targetMeta.unlockedDreamIds, ...guestMeta.unlockedDreamIds])
      ),
      achievements: Array.from(new Set([...targetMeta.achievements, ...guestMeta.achievements])),
      ngPlusUnlocked: targetMeta.ngPlusUnlocked || guestMeta.ngPlusUnlocked
    });

    return { user, importedSlotIds, overflowBackups };
  }

  public async signOut(): Promise<void> {
    await this.db.kv.delete('current_user');
  }
}

export class LocalPreviewInviteProvider implements InviteProvider {
  public readonly isLocalPreview = true;
  private readonly db: HsiaboLocalDatabase;

  constructor(db: HsiaboLocalDatabase = defaultLocalDb) {
    this.db = db;
  }

  public async redeemCode(code: string, userId: string): Promise<{ ok: boolean; message: string }> {
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) {
      return { ok: false, message: '請輸入演示邀請碼（例如 HSIABO-DEMO）。' };
    }
    if (cleaned !== GAMEPLAY_CONFIG.preview.inviteCode) {
      return {
        ok: false,
        message: `無效的本地預覽邀請碼「${cleaned}」。測試用演示碼為 ${GAMEPLAY_CONFIG.preview.inviteCode}。`
      };
    }
    const existing = await this.db.kv.get(`profile:${userId}`);
    if (existing?.value) {
      const prof = existing.value as PreviewUserProfile;
      await this.db.kv.put({
        key: `profile:${userId}`,
        value: { ...prof, inviteRedeemed: true }
      });
    }
    return {
      ok: true,
      message: `本地預覽邀請碼 ${cleaned} 驗證成功（僅供本地預覽演示，非正式安全性憑證）。`
    };
  }
}

export class LocalPreviewCloudSyncProvider implements CloudSyncProvider {
  public readonly isLocalPreview = true;
  private readonly db: HsiaboLocalDatabase;
  private readonly saves: SaveRepository;

  constructor(db: HsiaboLocalDatabase = defaultLocalDb, saves?: SaveRepository) {
    this.db = db;
    this.saves = saves ?? new LocalIndexedDbSaveRepository(db);
  }

  public async getActiveDeviceId(): Promise<string> {
    const rec = await this.db.kv.get('active_device_id');
    return (rec?.value as string) || 'device_a';
  }

  public async setActiveDeviceId(deviceId: 'device_a' | 'device_b'): Promise<void> {
    await this.db.kv.put({ key: 'active_device_id', value: deviceId });
  }

  public async pushSlotRevision(
    ownerUserId: string,
    slotId: string,
    state: GameState,
    idempotencyKey: string
  ): Promise<SyncPushResult> {
    if (ownerUserId === PREVIEW_PROFILES.guest.userId) {
      return {
        status: 'local_only_guest',
        message: '訪客模式僅提供本機存檔，請切換本地預覽帳號以測試模擬裝置同步。'
      };
    }
    if (state.schemaVersion > CURRENT_SAVE_SCHEMA_VERSION) {
      return {
        status: 'rejected_version',
        message: '拒絕較舊或不相容的存檔版本覆蓋雲端紀錄。'
      };
    }

    const deviceId = await this.getActiveDeviceId();
    const key = `${ownerUserId}:${slotId}`;
    const head = await this.db.mockCloudHead.get(key);

    if (!head) {
      const newHeadRev = Math.max(1, state.revision);
      const nextState: GameState = {
        ...state,
        revision: newHeadRev,
        baseRevision: newHeadRev
      };
      await this.db.mockCloudHead.put({
        key,
        ownerUserId,
        slotId,
        headRevision: newHeadRev,
        lastDeviceId: deviceId,
        idempotencyKeys: [idempotencyKey],
        state: nextState
      });
      await this.saves.saveSlot(ownerUserId, slotId, nextState);
      return {
        status: 'synced',
        newHeadRevision: newHeadRev,
        message: `已透過 ${deviceId} 推送初次雲端版本 v${newHeadRev}（LOCAL PREVIEW 模擬）`
      };
    }

    // Idempotent retry check
    if (head.idempotencyKeys.includes(idempotencyKey)) {
      return {
        status: 'synced',
        newHeadRevision: head.headRevision,
        message: `冪等性請求重試確認（Head v${head.headRevision}）`
      };
    }

    // Compare-and-swap on baseRevision
    if (state.baseRevision !== head.headRevision) {
      const conflict: CloudSyncConflict = {
        slotId,
        timelineId: state.timelineId,
        localDeviceId: deviceId,
        remoteDeviceId: head.lastDeviceId,
        localRevision: state.revision,
        remoteHeadRevision: head.headRevision,
        baseRevision: state.baseRevision,
        localState: state,
        remoteState: head.state
      };
      return {
        status: 'conflict',
        conflict,
        message: `偵測到裝置版本分歧：本地基準 v${state.baseRevision} ≠ 雲端最新 v${head.headRevision}（來自 ${head.lastDeviceId}）`
      };
    }

    const nextHead = head.headRevision + 1;
    const syncedState: GameState = {
      ...state,
      revision: nextHead,
      baseRevision: nextHead
    };
    await this.db.mockCloudHead.put({
      key,
      ownerUserId,
      slotId,
      headRevision: nextHead,
      lastDeviceId: deviceId,
      idempotencyKeys: [...head.idempotencyKeys.slice(-19), idempotencyKey],
      state: syncedState
    });
    await this.saves.saveSlot(ownerUserId, slotId, syncedState);

    return {
      status: 'synced',
      newHeadRevision: nextHead,
      message: `模擬雲端同步成功：Head 推進至 v${nextHead}（${deviceId}）`
    };
  }

  public async pullCloudSlots(ownerUserId: string) {
    const rows = await this.db.mockCloudHead.where('ownerUserId').equals(ownerUserId).toArray();
    return rows.map((r) => ({
      slotId: r.slotId,
      headRevision: r.headRevision,
      state: r.state,
      deviceId: r.lastDeviceId
    }));
  }

  public async resolveConflict(
    ownerUserId: string,
    conflict: CloudSyncConflict,
    resolution: 'keep_local' | 'keep_remote' | 'fork_both'
  ): Promise<{ ok: boolean; forkedSlotId?: string; exportedBackupJson?: string; message: string }> {
    const key = `${ownerUserId}:${conflict.slotId}`;
    const nextHead = conflict.remoteHeadRevision + 1;

    if (resolution === 'keep_local') {
      const resolvedState: GameState = {
        ...conflict.localState,
        revision: nextHead,
        baseRevision: nextHead
      };
      await this.db.mockCloudHead.put({
        key,
        ownerUserId,
        slotId: conflict.slotId,
        headRevision: nextHead,
        lastDeviceId: conflict.localDeviceId,
        idempotencyKeys: [],
        state: resolvedState
      });
      await this.saves.saveSlot(ownerUserId, conflict.slotId, resolvedState);
      return { ok: true, message: `已保留本地進度並推進雲端至 v${nextHead}` };
    }

    if (resolution === 'keep_remote') {
      const resolvedState: GameState = {
        ...conflict.remoteState,
        revision: conflict.remoteHeadRevision,
        baseRevision: conflict.remoteHeadRevision
      };
      await this.saves.saveSlot(ownerUserId, conflict.slotId, resolvedState);
      return { ok: true, message: `已採納遠端裝置版本 v${conflict.remoteHeadRevision}` };
    }

    // fork_both: keep remote in original slot, fork local into a free slot (or export backup if 10 slots full)
    await this.saves.saveSlot(ownerUserId, conflict.slotId, {
      ...conflict.remoteState,
      revision: conflict.remoteHeadRevision,
      baseRevision: conflict.remoteHeadRevision
    });

    const slots = await this.saves.listSlots(ownerUserId);
    const used = new Set(slots.map((s) => s.slotId));
    const freeSlot = SLOT_IDS.find((id) => !used.has(id));
    const forkedState: GameState = {
      ...conflict.localState,
      timelineId: `${conflict.localState.timelineId}_fork_${Date.now()}`,
      parentTimelineId: conflict.localState.timelineId,
      name: `${conflict.localState.name} (分支)`,
      revision: 1,
      baseRevision: 0
    };

    if (!freeSlot) {
      return {
        ok: true,
        exportedBackupJson: exportSaveJson(forkedState),
        message: '10 個時間線槽位已滿！已將衝突分支匯出為可下載備份 JSON，絕不靜默覆蓋。'
      };
    }

    await this.saves.saveSlot(ownerUserId, freeSlot, forkedState);
    return {
      ok: true,
      forkedSlotId: freeSlot,
      message: `已保留雙方進度！本地分歧已另存至 ${freeSlot}`
    };
  }
}

export class LocalPreviewSocialProvider implements SocialProvider {
  public readonly isLocalPreview = true;
  private readonly db: HsiaboLocalDatabase;

  constructor(db: HsiaboLocalDatabase = defaultLocalDb) {
    this.db = db;
  }

  private async ensureSeeded(userId: string): Promise<void> {
    const count = await this.db.friends.where('ownerUserId').equals(userId).count();
    if (count === 0) {
      const seedFriends: Array<FriendEntry & { ownerUserId: string; pk: string }> = [
        {
          pk: `${userId}:demo_friend_1`,
          ownerUserId: userId,
          userId: 'demo_friend_1',
          displayName: '測試同學 Alpha',
          handle: '@alpha_vex',
          status: 'friend'
        },
        {
          pk: `${userId}:demo_friend_2`,
          ownerUserId: userId,
          userId: 'demo_friend_2',
          displayName: '測試同學 Beta',
          handle: '@beta_mun',
          status: 'incoming_request'
        }
      ];
      await this.db.friends.bulkPut(seedFriends);
    }

    const lbCount = await this.db.leaderboard.count();
    if (lbCount === 0) {
      const seedLb: Array<LeaderboardEntry & { pk: string }> = [
        {
          pk: 'rizz:demo_friend_1',
          userId: 'demo_friend_1',
          displayName: '測試同學 Alpha',
          isFriend: true,
          category: 'rizz',
          score: 185,
          difficulty: 'normal',
          verified: false
        },
        {
          pk: 'rizz:demo_global_9',
          userId: 'demo_global_9',
          displayName: '本地演示榜首',
          isFriend: false,
          category: 'rizz',
          score: 260,
          difficulty: 'hard',
          verified: false
        },
        {
          pk: 'vocab:demo_friend_1',
          userId: 'demo_friend_1',
          displayName: '測試同學 Alpha',
          isFriend: true,
          category: 'vocab',
          score: 90,
          difficulty: 'normal',
          verified: false
        },
        {
          pk: 'vex:demo_friend_1',
          userId: 'demo_friend_1',
          displayName: '測試同學 Alpha',
          isFriend: true,
          category: 'vex',
          score: 42,
          difficulty: 'normal',
          verified: false
        },
        {
          pk: 'annotation:demo_global_9',
          userId: 'demo_global_9',
          displayName: '本地演示榜首',
          isFriend: false,
          category: 'annotation',
          score: 96,
          difficulty: 'normal',
          verified: false
        }
      ];
      await this.db.leaderboard.bulkPut(seedLb);
    }
  }

  public async listFriends(userId: string): Promise<FriendEntry[]> {
    await this.ensureSeeded(userId);
    const rows = await this.db.friends.where('ownerUserId').equals(userId).toArray();
    return rows.map(({ userId: uid, displayName, handle, status }) => ({
      userId: uid,
      displayName,
      handle,
      status
    }));
  }

  public async sendFriendRequest(
    userId: string,
    handle: string
  ): Promise<{ ok: boolean; message: string }> {
    await this.ensureSeeded(userId);
    const cleaned = handle.trim();
    if (!cleaned) return { ok: false, message: '請輸入對方代號（例如 @gamma_demo）' };
    const targetId = `demo_${cleaned.replace(/[^a-zA-Z0-9_]/g, '')}`;
    await this.db.friends.put({
      pk: `${userId}:${targetId}`,
      ownerUserId: userId,
      userId: targetId,
      displayName: cleaned.replace(/^@/, ''),
      handle: cleaned.startsWith('@') ? cleaned : `@${cleaned}`,
      status: 'outgoing_request'
    });
    return { ok: true, message: `已送出本地預覽好友邀請給 ${cleaned}` };
  }

  public async respondFriendRequest(
    userId: string,
    targetUserId: string,
    accept: boolean
  ): Promise<void> {
    const pk = `${userId}:${targetUserId}`;
    const row = await this.db.friends.get(pk);
    if (!row) return;
    if (accept) {
      await this.db.friends.put({ ...row, status: 'friend' });
    } else {
      await this.db.friends.delete(pk);
    }
  }

  public async blockUser(userId: string, targetUserId: string): Promise<void> {
    const pk = `${userId}:${targetUserId}`;
    const row = await this.db.friends.get(pk);
    if (row) {
      await this.db.friends.put({ ...row, status: 'blocked' });
    }
  }

  public async reportUser(
    _userId: string,
    targetUserId: string,
    reason: string
  ): Promise<{ ok: boolean; message: string }> {
    await this.db.kv.put({
      key: `report:${Date.now()}:${targetUserId}`,
      value: { targetUserId, reason, createdAtIso: new Date().toISOString() }
    });
    return { ok: true, message: `已記錄本地演示檢舉回報（${targetUserId}），無遠端傳送。` };
  }

  public async listFeed(userId: string, filter: 'all' | 'friends'): Promise<SocialFeedItem[]> {
    await this.ensureSeeded(userId);
    const friends = await this.listFriends(userId);
    const blockedIds = new Set(friends.filter((f) => f.status === 'blocked').map((f) => f.userId));
    const friendIds = new Set(friends.filter((f) => f.status === 'friend').map((f) => f.userId));
    friendIds.add(userId);

    const items = await this.db.feed.orderBy('createdAtIso').reverse().toArray();
    return items.filter((it) => {
      if (blockedIds.has(it.userId)) return false;
      if (filter === 'friends') return friendIds.has(it.userId);
      return true;
    });
  }

  public async shareAchievement(
    userId: string,
    achievementId: string,
    achievementName: string
  ): Promise<{ ok: boolean; message: string }> {
    const def = ACHIEVEMENTS_CONFIG.find((a) => a.id === achievementId);
    if (def && def.visibility === 'private') {
      return {
        ok: false,
        message: '此成就為隱私成就，依隱私規則預設不允許公開分享至動態牆。'
      };
    }
    const item: SocialFeedItem = {
      id: `feed_${userId}_${achievementId}_${Date.now()}`,
      userId,
      displayName: userId === 'preview_a' ? '預覽帳號 A' : userId === 'preview_b' ? '預覽帳號 B' : '本地玩家',
      achievementId,
      achievementName,
      createdAtIso: new Date().toISOString(),
      visibility: 'friends'
    };
    await this.db.feed.put(item);
    return { ok: true, message: `已選擇性分享成就「${achievementName}」至本地預覽動態牆` };
  }

  public async listLeaderboard(
    userId: string,
    category: LeaderboardEntry['category'],
    scope: 'global' | 'friends'
  ): Promise<LeaderboardEntry[]> {
    await this.ensureSeeded(userId);
    const friends = await this.listFriends(userId);
    const blockedIds = new Set(friends.filter((f) => f.status === 'blocked').map((f) => f.userId));
    const friendIds = new Set(friends.filter((f) => f.status === 'friend').map((f) => f.userId));
    friendIds.add(userId);

    const rows = await this.db.leaderboard.where('category').equals(category).toArray();
    return rows
      .filter((r) => !blockedIds.has(r.userId))
      .filter((r) => (scope === 'friends' ? r.isFriend || friendIds.has(r.userId) : true))
      .sort((a, b) => b.score - a.score);
  }
}
