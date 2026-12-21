import { z } from 'zod';
import { createDefaultAccountMeta, createNewGameState } from './activities';
import { getDayIndex } from './clock';
import type { AccountMeta, GameState } from './types';

export const CURRENT_SAVE_SCHEMA_VERSION = 1;
export const CURRENT_CONTENT_VERSION = '3.0.0';

export interface SaveEnvelope {
  format: 'hsiabo_save_v1';
  checksum: string;
  exportedAtIso: string;
  state: GameState;
}

const SaveStateMinimalSchema = z.object({
  schemaVersion: z.number().int().min(0),
  timelineId: z.string().min(1),
  name: z.string().min(1),
  virtualMinute: z.number().int().min(0),
  rngSeed: z.number().int(),
  difficulty: z.enum(['easy', 'normal', 'hard']),
  currentMapId: z.string().min(1),
  player: z.object({
    energy: z.number().min(0).max(100),
    cashTwd: z.number(),
    skills: z.record(z.number()),
    grades: z.record(z.number())
  }).passthrough(),
  relationships: z.record(z.any()),
  flags: z.record(z.union([z.boolean(), z.string(), z.number(), z.null()])),
  completedScenes: z.record(z.any())
}).passthrough();

const AccountMetaSchema = z.object({
  accountId: z.string().min(1),
  schemaVersion: z.number().int().min(1),
  galleryCgIds: z.array(z.string()),
  unlockedEndings: z.array(z.string()),
  unlockedMemoryIds: z.array(z.string()),
  unlockedDreamIds: z.array(z.string()),
  achievements: z.array(z.string()),
  titles: z.array(z.string()),
  ngPlusUnlocked: z.boolean(),
  settings: z.object({
    audioVolume: z.number().min(0).max(1),
    bgmVolume: z.number().min(0).max(1).optional(),
    muted: z.boolean(),
    reducedMotion: z.boolean(),
    textSpeed: z.enum(['slow', 'normal', 'fast']),
    accessibleRizz: z.boolean(),
    untimedVocab: z.boolean(),
    preferGreybox: z.boolean(),
    preferGreyboxExplicit: z.boolean().optional(),
    autoSaveEnabled: z.boolean(),
    presentationThemeMode: z.enum(['follow_time', 'light', 'dark']).default('follow_time'),
    vnPresentationMode: z.enum(['aokana', 'classic', 'senren']).optional(),
    vnPresentationModeExplicit: z.boolean().optional()
  })
});

export function computeSaveChecksum(raw: unknown): string {
  const str = JSON.stringify(raw);
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return ((4294967296 * (2097151 & h2) + (h1 >>> 0)) >>> 0).toString(16).padStart(8, '0');
}

export function migrateGameState(raw: unknown): {
  ok: boolean;
  state?: GameState;
  migratedFrom?: number;
  error?: string;
} {
  try {
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: '存檔格式無效：非 JSON 物件' };
    }
    const obj = raw as Record<string, unknown>;
    const rawVersion = typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 0;

    if (rawVersion > CURRENT_SAVE_SCHEMA_VERSION) {
      return {
        ok: false,
        error: `存檔版本 (${rawVersion}) 高於目前引擎版本 (${CURRENT_SAVE_SCHEMA_VERSION})，不可覆蓋`
      };
    }

    // Build baseline template for missing fields in v0/v3.0/v3.1 saves
    const template = createNewGameState({ startWithIntroScene: false });
    const prevContentVersion =
      typeof obj.contentVersion === 'string' && obj.contentVersion.length > 0
        ? obj.contentVersion
        : '2.0.0';
    const vMin =
      typeof obj.virtualMinute === 'number' ? obj.virtualMinute : template.virtualMinute;
    const migrationDay = getDayIndex(vMin);
    const hadExpansionDispatch = Boolean(obj.expansionDispatch && typeof obj.expansionDispatch === 'object');
    const prevDispatch = hadExpansionDispatch
      ? (obj.expansionDispatch as Record<string, unknown>)
      : {};

    const rawCompleted =
      typeof obj.completedScenes === 'object' && obj.completedScenes
        ? (obj.completedScenes as Record<string, { count?: number; firstDay?: number; lastDay?: number }>)
        : {};
    const normalizedCompleted: Record<string, { count: number; firstDay: number; lastDay: number }> = {};
    for (const [sid, rec] of Object.entries(rawCompleted)) {
      normalizedCompleted[sid] = {
        count: typeof rec?.count === 'number' ? rec.count : 1,
        firstDay: typeof rec?.firstDay === 'number' ? rec.firstDay : migrationDay,
        lastDay: typeof rec?.lastDay === 'number' ? rec.lastDay : migrationDay
      };
    }

    const prevMessages =
      typeof obj.messages === 'object' && obj.messages
        ? (obj.messages as Record<string, unknown>)
        : {};
    const prevThreadsRaw =
      typeof prevMessages.threads === 'object' && prevMessages.threads
        ? (prevMessages.threads as Record<string, unknown>)
        : {};
    const prevThreads: Record<string, unknown> = { ...prevThreadsRaw };

    // Safely migrate metCharacterIds for legacy saves (only Melody is known at Day 1; Gia unlocks after first VEX)
    const giaUnlockedByProgress =
      Boolean(normalizedCompleted['common.11']) ||
      Object.keys(normalizedCompleted).some((sid) => sid.startsWith('gia.')) ||
      (prevThreads.dm_gia &&
        typeof prevThreads.dm_gia === 'object' &&
        Array.isArray((prevThreads.dm_gia as { messages?: unknown[] }).messages) &&
        (prevThreads.dm_gia as { messages: unknown[] }).messages.length > 0);

    let migratedMet: string[] = ['melody'];
    if (Array.isArray(obj.metCharacterIds)) {
      const filtered = obj.metCharacterIds.filter(
        (x): x is string => typeof x === 'string' && (x !== 'gia' || Boolean(giaUnlockedByProgress))
      );
      migratedMet = Array.from(new Set(['melody', ...filtered]));
    } else {
      const metSet = new Set<string>(['melody']);
      for (const sid of Object.keys(normalizedCompleted)) {
        const prefix = sid.split('.')[0];
        if (['qvb', 'big_c', 'big_a', 'gia', 'jj', 'big_j', 'melody'].includes(prefix)) {
          metSet.add(prefix);
        }
      }
      if (normalizedCompleted['common.11']) {
        metSet.add('gia');
        metSet.add('jj');
      }
      for (const [tid, th] of Object.entries(prevThreads)) {
        if (tid.startsWith('dm_') && th && typeof th === 'object' && Array.isArray((th as { messages?: unknown[] }).messages) && ((th as { messages: unknown[] }).messages.length > 0)) {
          metSet.add(tid.replace('dm_', ''));
        }
      }
      migratedMet = Array.from(metSet);
    }

    // Clean residual premature Big J Day-1 DM (m_init_big_j) on legacy saves
    const bigJMet = migratedMet.includes('big_j');
    const melody02Done = Boolean(normalizedCompleted['melody.route.02']);
    if (!bigJMet && !melody02Done && prevThreads.dm_big_j && typeof prevThreads.dm_big_j === 'object') {
      const bigJThread = prevThreads.dm_big_j as Record<string, unknown>;
      const rawMsgs = Array.isArray(bigJThread.messages) ? bigJThread.messages : [];
      const filteredMsgs = rawMsgs.filter(
        (m) => !(m && typeof m === 'object' && (m as { id?: unknown }).id === 'm_init_big_j')
      );
      if (filteredMsgs.length !== rawMsgs.length) {
        prevThreads.dm_big_j = {
          ...bigJThread,
          messages: filteredMsgs,
          unreadCount: filteredMsgs.length === 0 ? 0 : bigJThread.unreadCount
        };
      }
    }

    // Migrate legacy big_c.route.06 bookings (location 'arcade' -> 'cafe') without touching generic outings
    const migratedBookings = Array.isArray(obj.bookings)
      ? obj.bookings.map((b) => {
          if (
            b &&
            typeof b === 'object' &&
            (b as { character?: unknown }).character === 'big_c' &&
            (b as { sceneId?: unknown }).sceneId === 'big_c.route.06' &&
            (b as { location?: unknown }).location === 'arcade'
          ) {
            return { ...(b as Record<string, unknown>), location: 'cafe' };
          }
          return b;
        })
      : template.bookings;

    // Migrate legacy flags: if big_c.route.06 was already completed, mark cup_sleeve_obtained
    const rawFlags =
      typeof obj.flags === 'object' && obj.flags
        ? ({ ...(obj.flags as Record<string, boolean | string | number | null>) })
        : { ...template.flags };
    if (
      normalizedCompleted['big_c.route.06'] &&
      rawFlags['big_c.cup_sleeve_obtained'] === undefined
    ) {
      rawFlags['big_c.cup_sleeve_obtained'] = true;
    }

    const merged: Record<string, unknown> = {
      ...template,
      ...obj,
      bookings: migratedBookings,
      flags: rawFlags,
      metCharacterIds: migratedMet,
      schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
      contentVersion: CURRENT_CONTENT_VERSION,
      completedScenes: normalizedCompleted,
      player: {
        ...template.player,
        ...(typeof obj.player === 'object' && obj.player ? (obj.player as Record<string, unknown>) : {})
      },
      resources: {
        ...template.resources,
        ...(typeof obj.resources === 'object' && obj.resources ? (obj.resources as Record<string, unknown>) : {})
      },
      hsiabopedia: {
        ...template.hsiabopedia,
        ...(typeof obj.hsiabopedia === 'object' && obj.hsiabopedia ? (obj.hsiabopedia as Record<string, unknown>) : {})
      },
      messages: {
        ...template.messages,
        ...prevMessages,
        threads: {
          ...template.messages.threads,
          ...prevThreads
        }
      },
      qaConfig: {
        ...template.qaConfig,
        ...(typeof obj.qaConfig === 'object' && obj.qaConfig ? (obj.qaConfig as Record<string, unknown>) : {})
      },
      autopilot: {
        ...template.autopilot,
        ...(typeof obj.autopilot === 'object' && obj.autopilot ? (obj.autopilot as Record<string, unknown>) : {})
      },
      expansionDispatch: {
        dailyPoolCounts:
          typeof prevDispatch.dailyPoolCounts === 'object' && prevDispatch.dailyPoolCounts
            ? prevDispatch.dailyPoolCounts
            : {},
        migratedFromContentVersion:
          typeof prevDispatch.migratedFromContentVersion === 'string'
            ? prevDispatch.migratedFromContentVersion
            : prevContentVersion !== CURRENT_CONTENT_VERSION || !hadExpansionDispatch
            ? prevContentVersion
            : null,
        migrationDay:
          typeof prevDispatch.migrationDay === 'number'
            ? prevDispatch.migrationDay
            : prevContentVersion !== CURRENT_CONTENT_VERSION || !hadExpansionDispatch
            ? migrationDay
            : null
      }
    };

    const parsed = SaveStateMinimalSchema.safeParse(merged);
    if (!parsed.success) {
      return {
        ok: false,
        error: `存檔結構驗證失敗：${parsed.error.issues[0]?.message ?? 'unknown'}`
      };
    }

    return {
      ok: true,
      migratedFrom: rawVersion,
      state: parsed.data as unknown as GameState
    };
  } catch (err) {
    return {
      ok: false,
      error: `遷移例外錯誤：${err instanceof Error ? err.message : String(err)}`
    };
  }
}

export function exportSaveJson(state: GameState): string {
  const envelope: SaveEnvelope = {
    format: 'hsiabo_save_v1',
    checksum: computeSaveChecksum(state),
    exportedAtIso: new Date().toISOString(),
    state
  };
  return JSON.stringify(envelope, null, 2);
}

export function importSaveJson(jsonText: string): {
  ok: boolean;
  state?: GameState;
  error?: string;
  rawPreserved?: string;
} {
  try {
    const parsed = JSON.parse(jsonText) as Partial<SaveEnvelope> & Record<string, unknown>;
    if (parsed && parsed.format === 'hsiabo_save_v1' && parsed.state) {
      const expected = computeSaveChecksum(parsed.state);
      if (parsed.checksum && parsed.checksum !== expected) {
        return {
          ok: false,
          error: '存檔校驗和 (checksum) 不符，檔案可能已毀損或遭竄改',
          rawPreserved: jsonText
        };
      }
      const mig = migrateGameState(parsed.state);
      if (!mig.ok || !mig.state) {
        return { ok: false, error: mig.error, rawPreserved: jsonText };
      }
      return { ok: true, state: mig.state };
    }
    const mig = migrateGameState(parsed);
    if (!mig.ok || !mig.state) {
      return { ok: false, error: mig.error, rawPreserved: jsonText };
    }
    return { ok: true, state: mig.state };
  } catch (err) {
    return {
      ok: false,
      error: `JSON 解析錯誤：${err instanceof Error ? err.message : String(err)}`,
      rawPreserved: jsonText
    };
  }
}

export function createReplayableSnapshot(
  state: GameState,
  options?: { name?: string; reopenWorldline?: boolean }
): GameState {
  const cloned = JSON.parse(JSON.stringify(state)) as GameState;
  const reopen = options?.reopenWorldline ?? true;
  const wasEnded = Boolean(cloned.worldlineEnded);
  return {
    ...cloned,
    name: options?.name?.trim() ? options.name.trim().slice(0, 40) : cloned.name,
    updatedAtIso: new Date().toISOString(),
    replayableBookmark: true,
    activeScene: reopen ? null : cloned.activeScene,
    worldlineEnded: reopen ? false : cloned.worldlineEnded,
    flags: reopen && wasEnded
      ? { ...cloned.flags, continued_after_ending: true }
      : cloned.flags
  };
}

export function branchFromReplayableSave(
  state: GameState,
  options?: { name?: string; reopenWorldline?: boolean }
): GameState {
  const cloned = JSON.parse(JSON.stringify(state)) as GameState;
  const reopen = options?.reopenWorldline ?? true;
  const wasEnded = Boolean(cloned.worldlineEnded);
  const nowIso = new Date().toISOString();
  const baseName = options?.name?.trim()
    ? options.name.trim().slice(0, 40)
    : cloned.name.endsWith(' (續玩)')
      ? cloned.name
      : `${cloned.name.slice(0, 34)} (續玩)`;
  return {
    ...cloned,
    timelineId: `tl_replay_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    parentTimelineId: cloned.timelineId,
    name: baseName,
    revision: 1,
    baseRevision: 0,
    updatedAtIso: nowIso,
    replayableBookmark: false,
    activeScene: reopen ? null : cloned.activeScene,
    worldlineEnded: reopen ? false : cloned.worldlineEnded,
    flags: reopen && wasEnded
      ? { ...cloned.flags, continued_after_ending: true }
      : cloned.flags
  };
}

export function validateAccountMeta(raw: unknown): AccountMeta {
  const parsed = AccountMetaSchema.safeParse(raw);
  if (parsed.success) {
    let settings = { ...parsed.data.settings };
    // Migrate untouched legacy v3.5/v3.6A profiles (where preferGreybox: true was the old default)
    // to production-first rendering while preserving explicit user greybox choices.
    if (settings.preferGreyboxExplicit === undefined) {
      settings = {
        ...settings,
        preferGreybox: false,
        preferGreyboxExplicit: false
      };
    }
    // Migrate untouched legacy VN presentation profiles (where classic was default pre-Phase 1B)
    // to Compact Floating Treatment A while preserving explicit user choices.
    if (settings.vnPresentationModeExplicit === undefined) {
      settings = {
        ...settings,
        vnPresentationMode: 'aokana',
        vnPresentationModeExplicit: false
      };
    }
    return {
      ...parsed.data,
      settings
    };
  }
  return createDefaultAccountMeta();
}
