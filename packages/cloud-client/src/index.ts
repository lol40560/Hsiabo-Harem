import type {
  AuthProvider,
  CloudSyncProvider,
  InviteProvider,
  SaveRepository,
  SocialProvider
} from './interfaces';
import { defaultLocalDb, HsiaboLocalDatabase } from './localDb';
import {
  LocalIndexedDbSaveRepository,
  LocalPreviewAuthProvider,
  LocalPreviewCloudSyncProvider,
  LocalPreviewInviteProvider,
  LocalPreviewSocialProvider
} from './localProviders';

export * from './interfaces';
export * from './localDb';
export * from './localProviders';

export interface CloudClientBundle {
  mode: 'local_preview';
  auth: AuthProvider;
  invite: InviteProvider;
  saves: SaveRepository;
  sync: CloudSyncProvider;
  social: SocialProvider;
}

export function createLocalPreviewClient(db: HsiaboLocalDatabase = defaultLocalDb): CloudClientBundle {
  const saves = new LocalIndexedDbSaveRepository(db);
  return {
    mode: 'local_preview',
    auth: new LocalPreviewAuthProvider(db, saves),
    invite: new LocalPreviewInviteProvider(db),
    saves,
    sync: new LocalPreviewCloudSyncProvider(db, saves),
    social: new LocalPreviewSocialProvider(db)
  };
}
