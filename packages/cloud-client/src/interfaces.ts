import type { AccountMeta, GameState } from '@hsiabo/game-core';

export interface PreviewUserProfile {
  userId: string;
  displayName: string;
  handle: string;
  isGuest: boolean;
  inviteRedeemed: boolean;
  isLocalPreview: true;
  privacyDefault: 'friends_only' | 'private';
}

export interface SaveSlotRecord {
  slotId: string; // slot_1..slot_10
  ownerUserId: string;
  timelineId: string;
  name: string;
  updatedAtIso: string;
  virtualMinute: number;
  dayIndex: number;
  revision: number;
  baseRevision: number;
  checksum: string;
  state: GameState;
}

export interface CheckpointRecord {
  checkpointId: string;
  slotId: string;
  ownerUserId: string;
  label: string;
  createdAtIso: string;
  virtualMinute: number;
  state: GameState;
}

export interface CorruptBackupRecord {
  backupId: string;
  createdAtIso: string;
  reason: string;
  rawPayload: string;
}

export interface CloudSyncConflict {
  slotId: string;
  timelineId: string;
  localDeviceId: string;
  remoteDeviceId: string;
  localRevision: number;
  remoteHeadRevision: number;
  baseRevision: number;
  localState: GameState;
  remoteState: GameState;
}

export interface SyncPushResult {
  status: 'synced' | 'conflict' | 'rejected_version' | 'local_only_guest';
  newHeadRevision?: number;
  conflict?: CloudSyncConflict;
  message: string;
}

export interface FriendEntry {
  userId: string;
  displayName: string;
  handle: string;
  status: 'friend' | 'incoming_request' | 'outgoing_request' | 'blocked';
}

export interface SocialFeedItem {
  id: string;
  userId: string;
  displayName: string;
  achievementId: string;
  achievementName: string;
  createdAtIso: string;
  visibility: 'friends' | 'global';
}

export interface LeaderboardEntry {
  userId: string;
  displayName: string;
  isFriend: boolean;
  category: 'rizz' | 'vocab' | 'vex' | 'annotation';
  score: number;
  difficulty: 'easy' | 'normal' | 'hard';
  verified: false; // Explicitly unverified local preview score
}

export interface AuthProvider {
  readonly isLocalPreview: boolean;
  getCurrentUser(): Promise<PreviewUserProfile | null>;
  signInAsGuest(): Promise<PreviewUserProfile>;
  signInLocalPreviewProfile(profileId: 'preview_a' | 'preview_b'): Promise<PreviewUserProfile>;
  linkGuestSavesToProfile(targetProfileId: 'preview_a' | 'preview_b'): Promise<{
    user: PreviewUserProfile;
    importedSlotIds: string[];
    overflowBackups: string[];
  }>;
  signOut(): Promise<void>;
}

export interface InviteProvider {
  readonly isLocalPreview: boolean;
  redeemCode(code: string, userId: string): Promise<{ ok: boolean; message: string }>;
}

export interface SaveRepository {
  listSlots(ownerUserId: string): Promise<SaveSlotRecord[]>;
  saveSlot(
    ownerUserId: string,
    slotId: string,
    state: GameState,
    options?: { expectedSlot: SaveSlotRecord | null }
  ): Promise<SaveSlotRecord>;
  saveEnding(
    ownerUserId: string,
    slotId: string,
    state: GameState,
    endingIds: string[],
    ngPlusUnlocked: boolean
  ): Promise<{ slot: SaveSlotRecord; meta: AccountMeta }>;
  loadSlot(ownerUserId: string, slotId: string): Promise<SaveSlotRecord | null>;
  renameSlot(ownerUserId: string, slotId: string, newName: string): Promise<void>;
  deleteSlot(ownerUserId: string, slotId: string): Promise<void>;
  createCheckpoint(ownerUserId: string, slotId: string, label: string, state: GameState): Promise<CheckpointRecord>;
  listCheckpoints(ownerUserId: string, slotId: string): Promise<CheckpointRecord[]>;
  saveCorruptBackup(reason: string, rawPayload: string): Promise<CorruptBackupRecord>;
  listCorruptBackups(): Promise<CorruptBackupRecord[]>;
  getAccountMeta(ownerUserId: string): Promise<AccountMeta>;
  saveAccountMeta(ownerUserId: string, meta: AccountMeta): Promise<AccountMeta>;
}

export interface CloudSyncProvider {
  readonly isLocalPreview: boolean;
  getActiveDeviceId(): Promise<string>;
  setActiveDeviceId(deviceId: 'device_a' | 'device_b'): Promise<void>;
  pushSlotRevision(
    ownerUserId: string,
    slotId: string,
    state: GameState,
    idempotencyKey: string
  ): Promise<SyncPushResult>;
  pullCloudSlots(ownerUserId: string): Promise<Array<{ slotId: string; headRevision: number; state: GameState; deviceId: string }>>;
  resolveConflict(
    ownerUserId: string,
    conflict: CloudSyncConflict,
    resolution: 'keep_local' | 'keep_remote' | 'fork_both'
  ): Promise<{ ok: boolean; forkedSlotId?: string; exportedBackupJson?: string; message: string }>;
}

export interface SocialProvider {
  readonly isLocalPreview: boolean;
  listFriends(userId: string): Promise<FriendEntry[]>;
  sendFriendRequest(userId: string, handle: string): Promise<{ ok: boolean; message: string }>;
  respondFriendRequest(userId: string, targetUserId: string, accept: boolean): Promise<void>;
  blockUser(userId: string, targetUserId: string): Promise<void>;
  reportUser(userId: string, targetUserId: string, reason: string): Promise<{ ok: boolean; message: string }>;
  listFeed(userId: string, filter: 'all' | 'friends'): Promise<SocialFeedItem[]>;
  shareAchievement(userId: string, achievementId: string, achievementName: string): Promise<{ ok: boolean; message: string }>;
  listLeaderboard(
    userId: string,
    category: LeaderboardEntry['category'],
    scope: 'global' | 'friends'
  ): Promise<LeaderboardEntry[]>;
}
