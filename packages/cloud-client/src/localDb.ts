import Dexie, { type Table } from 'dexie';
import type { AccountMeta, GameState } from '@hsiabo/game-core';
import type {
  CheckpointRecord,
  CorruptBackupRecord,
  FriendEntry,
  LeaderboardEntry,
  PreviewUserProfile,
  SaveSlotRecord,
  SocialFeedItem
} from './interfaces';

export interface MockCloudSlotHead {
  key: string; // `${ownerUserId}:${slotId}`
  ownerUserId: string;
  slotId: string;
  headRevision: number;
  lastDeviceId: string;
  idempotencyKeys: string[];
  state: GameState;
}

export interface KeyValueRecord {
  key: string;
  value: unknown;
}

export class HsiaboLocalDatabase extends Dexie {
  saveSlots!: Table<SaveSlotRecord & { pk: string }, string>;
  checkpoints!: Table<CheckpointRecord, string>;
  accountMeta!: Table<AccountMeta, string>;
  corruptBackups!: Table<CorruptBackupRecord, string>;
  mockCloudHead!: Table<MockCloudSlotHead, string>;
  kv!: Table<KeyValueRecord, string>;
  friends!: Table<FriendEntry & { ownerUserId: string; pk: string }, string>;
  feed!: Table<SocialFeedItem, string>;
  leaderboard!: Table<LeaderboardEntry & { pk: string }, string>;

  constructor(dbName = 'HsiaboHaremLocalDB') {
    super(dbName);
    this.version(1).stores({
      saveSlots: 'pk, ownerUserId, slotId, timelineId',
      checkpoints: 'checkpointId, slotId, ownerUserId',
      accountMeta: 'accountId',
      corruptBackups: 'backupId, createdAtIso',
      mockCloudHead: 'key, ownerUserId, slotId',
      kv: 'key',
      friends: 'pk, ownerUserId, userId, status',
      feed: 'id, userId, createdAtIso',
      leaderboard: 'pk, category, userId, score'
    });
  }
}

export const defaultLocalDb = new HsiaboLocalDatabase();

export const PREVIEW_PROFILES: Record<'guest' | 'preview_a' | 'preview_b', PreviewUserProfile> = {
  guest: {
    userId: 'local_guest',
    displayName: '訪客玩家 (Local Guest)',
    handle: '@guest_local',
    isGuest: true,
    inviteRedeemed: true,
    isLocalPreview: true,
    privacyDefault: 'private'
  },
  preview_a: {
    userId: 'preview_a',
    displayName: '預覽帳號 A (Hsiabo Demo)',
    handle: '@hsiabo_demo_a',
    isGuest: false,
    inviteRedeemed: true,
    isLocalPreview: true,
    privacyDefault: 'friends_only'
  },
  preview_b: {
    userId: 'preview_b',
    displayName: '預覽帳號 B (Test Peer)',
    handle: '@peer_demo_b',
    isGuest: false,
    inviteRedeemed: false,
    isLocalPreview: true,
    privacyDefault: 'friends_only'
  }
};
