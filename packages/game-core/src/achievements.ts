import { ACHIEVEMENTS_CONFIG } from '@hsiabo/content';
import { getDayIndex } from './clock';
import type { AccountMeta, GameState } from './types';

export function getCounterValueForState(
  state: GameState,
  meta: AccountMeta,
  counter: string
): number {
  const day = getDayIndex(state.virtualMinute);
  switch (counter) {
    case 'secretBookMinutes':
      return state.hsiabopedia.secretBookMinutes;
    case 'annotationTasksCompleted':
      return state.annotation.completedCount;
    case 'maxWeekendAnnotationMinutes':
      return state.hsiabopedia.weekendMaxAnnotationMinutes;
    case 'vexWins':
      return state.hsiabopedia.vexWins;
    case 'munConferencesCompleted':
      return state.hsiabopedia.munConferencesCompleted;
    case 'munAwards':
      return state.hsiabopedia.munAwards;
    case 'maxStellarJade':
      return Math.max(state.hsiabopedia.maxStellarJade, state.player.stellarJade);
    case 'fictional648Purchases':
      return state.hsiabopedia.fictional648Purchases;
    case 'qvbMentions':
      return state.hsiabopedia.qvbMentions;
    case 'groupWarsCompleted':
      return state.hsiabopedia.groupWarsCompleted;
    case 'groupRejoins':
      return state.hsiabopedia.groupRejoins;
    case 'consecutiveBeforeMidnightSleeps':
      return state.hsiabopedia.consecutiveBeforeMidnightSleeps;
    case 'consecutiveDaysAllMajorCommitments':
      return state.hsiabopedia.consecutiveDaysAllMajorCommitments;
    case 'perfectVocabularyQuizzes':
      return state.vocab.perfectQuizCount;
    case 'uniqueMemories':
      return Math.max(state.inventory.ownedMemoryIds.length, meta.unlockedMemoryIds.length);
    case 'daysSurvived':
      return day;
    case 'japanTripsCompleted':
      return state.hsiabopedia.japanTripsCompleted;
    case 'uniqueEndings':
      return meta.unlockedEndings.length;
    default:
      return 0;
  }
}

export function evaluateAchievements(
  state: GameState,
  meta: AccountMeta
): { meta: AccountMeta; newlyUnlocked: string[] } {
  const existing = new Set(meta.achievements);
  const newlyUnlocked: string[] = [];

  for (const def of ACHIEVEMENTS_CONFIG) {
    if (existing.has(def.id)) continue;
    const val = getCounterValueForState(state, meta, def.counter);
    if (val >= def.threshold) {
      existing.add(def.id);
      newlyUnlocked.push(def.id);
    }
  }

  if (newlyUnlocked.length === 0) {
    return { meta, newlyUnlocked: [] };
  }

  return {
    meta: {
      ...meta,
      achievements: Array.from(existing)
    },
    newlyUnlocked
  };
}
