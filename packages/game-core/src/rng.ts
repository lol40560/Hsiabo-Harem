import type { GameState } from './types';

/**
 * Deterministic Mulberry32 PRNG stepped via GameState.rngCounter.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function nextRandom(state: GameState): { value: number; state: GameState } {
  const combinedSeed = (state.rngSeed ^ Math.imul(state.rngCounter + 1, 0x9e3779b9)) >>> 0;
  const val = mulberry32(combinedSeed)();
  return {
    value: val,
    state: {
      ...state,
      rngCounter: state.rngCounter + 1
    }
  };
}

export function randomIntFromSeed(seed: number, counter: number, min: number, maxInclusive: number): number {
  const combined = (seed ^ Math.imul(counter + 1, 0x9e3779b9)) >>> 0;
  const r = mulberry32(combined)();
  return min + Math.floor(r * (maxInclusive - min + 1));
}

export function shuffleWithSeed<T>(items: readonly T[], seed: number): T[] {
  const arr = [...items];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
