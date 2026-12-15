import { GAMEPLAY_CONFIG } from '@hsiabo/content';
import type { Difficulty } from './types';

export interface LongSessionSegment {
  kind: 'work' | 'break';
  minutes: number;
  baseEnergyDelta: number;
  label: string;
}

export interface LongSessionSimulationResult {
  feasible: boolean;
  startEnergy: number;
  finalEnergy: number;
  minEnergy: number;
  totalMinutes: number;
  totalWorkCost: number;
  totalBreakRecovery: number;
  minStartEnergyRequired: number;
  segmentLog: Array<{
    kind: 'work' | 'break';
    minutes: number;
    appliedDelta: number;
    energyBefore: number;
    energyAfter: number;
    label: string;
  }>;
}

/**
 * 540-minute (9h) VEX regional tournament / MUN conference day split into
 * 3 x 160m work blocks and 2 x 30m scheduled recovery breaks = exact 540m.
 * Feasible from full Energy on Easy, Normal, and Hard difficulties without
 * double-charging or exceeding original calendar duration.
 */
export const SESSION_540M_TOURNAMENT: LongSessionSegment[] = [
  { kind: 'work', minutes: 160, baseEnergyDelta: -24, label: '上午場次' },
  { kind: 'break', minutes: 30, baseEnergyDelta: 15, label: '午間休整補給' },
  { kind: 'work', minutes: 160, baseEnergyDelta: -24, label: '下午場次' },
  { kind: 'break', minutes: 30, baseEnergyDelta: 15, label: '場間茶點與伸展' },
  { kind: 'work', minutes: 160, baseEnergyDelta: -24, label: '決賽／閉幕議程' }
];

/**
 * 180-minute (3h) VEX scrimmage split into 2 x 75m sessions + 1 x 30m break.
 */
export const SESSION_180M_SCRIMMAGE: LongSessionSegment[] = [
  { kind: 'work', minutes: 75, baseEnergyDelta: -14, label: '熱身與排位賽' },
  { kind: 'break', minutes: 30, baseEnergyDelta: 12, label: '中場檢修與補給' },
  { kind: 'work', minutes: 75, baseEnergyDelta: -14, label: '淘汰對抗賽' }
];

/**
 * Lightweight 60m practice match when triggered outside a multi-hour calendar block.
 */
export const SESSION_60M_PRACTICE_MATCH: LongSessionSegment[] = [
  { kind: 'work', minutes: 60, baseEnergyDelta: -10, label: '單場模擬對抗' }
];

function evaluateRawPath(
  startEnergy: number,
  difficulty: Difficulty,
  segments: LongSessionSegment[]
): {
  stayedNonNegative: boolean;
  finalEnergy: number;
  minEnergy: number;
  totalMinutes: number;
  totalWorkCost: number;
  totalBreakRecovery: number;
  segmentLog: LongSessionSimulationResult['segmentLog'];
} {
  const maxE = GAMEPLAY_CONFIG.player.energyMax;
  const costMult = GAMEPLAY_CONFIG.difficulty[difficulty].energyCost;
  let energy = Math.max(0, Math.min(maxE, Math.round(startEnergy)));
  let minEnergy = energy;
  let stayedNonNegative = true;
  let totalMinutes = 0;
  let totalWorkCost = 0;
  let totalBreakRecovery = 0;
  const segmentLog: LongSessionSimulationResult['segmentLog'] = [];

  for (const seg of segments) {
    // Apply difficulty energy multiplier ONLY to positive energy expenditure (negative delta),
    // never reducing scheduled rest/break recovery.
    const appliedDelta =
      seg.baseEnergyDelta < 0
        ? Math.round(seg.baseEnergyDelta * costMult)
        : Math.round(seg.baseEnergyDelta);
    const before = energy;
    const rawAfter = before + appliedDelta;
    if (rawAfter < 0) {
      stayedNonNegative = false;
    }
    energy = Math.max(0, Math.min(maxE, rawAfter));
    minEnergy = Math.min(minEnergy, rawAfter);
    totalMinutes += seg.minutes;
    if (appliedDelta < 0) totalWorkCost += Math.abs(appliedDelta);
    else totalBreakRecovery += appliedDelta;

    segmentLog.push({
      kind: seg.kind,
      minutes: seg.minutes,
      appliedDelta,
      energyBefore: before,
      energyAfter: energy,
      label: seg.label
    });
  }

  return {
    stayedNonNegative,
    finalEnergy: energy,
    minEnergy: Math.max(0, minEnergy),
    totalMinutes,
    totalWorkCost,
    totalBreakRecovery,
    segmentLog
  };
}

export function simulateLongSessionEnergy(
  startEnergy: number,
  difficulty: Difficulty,
  segments: LongSessionSegment[]
): LongSessionSimulationResult {
  const maxE = GAMEPLAY_CONFIG.player.energyMax;
  let minStartEnergyRequired = maxE + 1;
  for (let candidate = 0; candidate <= maxE; candidate++) {
    if (evaluateRawPath(candidate, difficulty, segments).stayedNonNegative) {
      minStartEnergyRequired = candidate;
      break;
    }
  }

  const run = evaluateRawPath(startEnergy, difficulty, segments);
  return {
    feasible: run.stayedNonNegative,
    startEnergy,
    finalEnergy: run.finalEnergy,
    minEnergy: run.minEnergy,
    totalMinutes: run.totalMinutes,
    totalWorkCost: run.totalWorkCost,
    totalBreakRecovery: run.totalBreakRecovery,
    minStartEnergyRequired,
    segmentLog: run.segmentLog
  };
}

export function getSegmentsForLongEventDuration(durationMinutes: number): LongSessionSegment[] | null {
  if (durationMinutes >= 480) return SESSION_540M_TOURNAMENT;
  if (durationMinutes >= 150) return SESSION_180M_SCRIMMAGE;
  if (durationMinutes >= 45) return SESSION_60M_PRACTICE_MATCH;
  return null;
}
