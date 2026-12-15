/**
 * Computes skill gain with smooth diminishing returns at high skill tiers
 * so early-game progress stays rewarding without hitting 100 in a few days.
 */
export function computeDiminishedSkillGain(
  currentVal: number,
  rawGain: number,
  counterSeed: number
): number {
  if (rawGain <= 0 || currentVal >= 100) return 0;
  const maxHeadroom = 100 - currentVal;
  let gain = 0;

  if (currentVal < 55) {
    gain = rawGain;
  } else if (currentVal < 75) {
    gain = rawGain >= 2 ? Math.max(1, Math.floor(rawGain * 0.5)) : counterSeed % 2 === 0 ? 1 : 0;
  } else if (currentVal < 90) {
    gain = counterSeed % 4 === 0 ? 1 : 0;
  } else {
    gain = counterSeed % 8 === 0 ? 1 : 0;
  }

  return Math.max(0, Math.min(maxHeadroom, gain));
}

/**
 * Computes Rizz minigame reward with soft diminishing returns above thresholds
 * so Rizz remains meaningful without runaway inflation.
 */
export function computeDiminishedRizzGain(currentRizz: number, baseGain: number): number {
  if (baseGain <= 0) return 0;
  if (currentRizz < 60) return baseGain;
  if (currentRizz < 100) return Math.max(1, Math.round(baseGain * 0.65));
  return Math.max(1, Math.round(baseGain * 0.4));
}
