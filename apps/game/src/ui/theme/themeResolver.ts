import {
  getDisplayClock,
  getMinuteOfDay,
  type PresentationThemeMode
} from '@hsiabo/game-core';

export type TimePresentationPhase = 'morning' | 'afternoon' | 'dusk' | 'night';
export type ThemeColorMode = 'light' | 'dark';
export type ThemeFamily = 'school-life' | 'visual-novel' | 'student-notebook' | 'memories';

export interface WorldAtmospherePalette {
  canvasBg: string;
  ambientTintColor: number;
  ambientTintAlpha: number;
  windowBeamColor: number;
  windowBeamAlpha: number;
}

export interface ResolvedPresentationTheme {
  clockPhase: TimePresentationPhase;
  timeTheme: TimePresentationPhase;
  colorMode: ThemeColorMode;
  labelZh: string;
  world: WorldAtmospherePalette;
}

const WORLD_PALETTES: Record<TimePresentationPhase, WorldAtmospherePalette> = {
  morning: {
    canvasBg: '#ebe0d2',
    ambientTintColor: 0xfff5e4,
    ambientTintAlpha: 0.04,
    windowBeamColor: 0xfff7e6,
    windowBeamAlpha: 0.24
  },
  afternoon: {
    canvasBg: '#e2e9f1',
    ambientTintColor: 0x9dbcd8,
    ambientTintAlpha: 0.03,
    windowBeamColor: 0xfffaf0,
    windowBeamAlpha: 0.18
  },
  dusk: {
    canvasBg: '#2e2236',
    ambientTintColor: 0xf29f7e,
    ambientTintAlpha: 0.11,
    windowBeamColor: 0xffb98a,
    windowBeamAlpha: 0.2
  },
  night: {
    canvasBg: '#1b1828',
    ambientTintColor: 0x1b1936,
    ambientTintAlpha: 0.15,
    windowBeamColor: 0x9dbcd8,
    windowBeamAlpha: 0.08
  }
};

export function getClockTimePhase(virtualMinute: number, inJapan = false): TimePresentationPhase {
  const displayOffset = inJapan ? 60 : 0;
  const mod = getMinuteOfDay(virtualMinute + displayOffset);
  if (mod >= 300 && mod < 690) return 'morning';     // 05:00 - 11:29
  if (mod >= 690 && mod < 990) return 'afternoon';   // 11:30 - 16:29
  if (mod >= 990 && mod < 1170) return 'dusk';       // 16:30 - 19:29
  return 'night';                                    // 19:30 - 04:59
}

export function resolvePresentationTheme(
  virtualMinute: number,
  inJapan: boolean,
  mode: PresentationThemeMode = 'follow_time'
): ResolvedPresentationTheme {
  const clockPhase = getClockTimePhase(virtualMinute, inJapan);
  // Keep clock date helper consistent
  void getDisplayClock(virtualMinute, inJapan);

  if (mode === 'light') {
    const timeTheme: TimePresentationPhase = clockPhase === 'afternoon' ? 'afternoon' : 'morning';
    return {
      clockPhase,
      timeTheme,
      colorMode: 'light',
      labelZh: timeTheme === 'afternoon' ? '日光午後' : '日光晨曦',
      world: WORLD_PALETTES[timeTheme]
    };
  }

  if (mode === 'dark') {
    const timeTheme: TimePresentationPhase = clockPhase === 'dusk' ? 'dusk' : 'night';
    return {
      clockPhase,
      timeTheme,
      colorMode: 'dark',
      labelZh: timeTheme === 'dusk' ? '暮色微光' : '夜色靜謐',
      world: WORLD_PALETTES[timeTheme]
    };
  }

  const colorMode: ThemeColorMode =
    clockPhase === 'morning' || clockPhase === 'afternoon' ? 'light' : 'dark';
  const labelMap: Record<TimePresentationPhase, string> = {
    morning: '晨間校園',
    afternoon: '午後晴空',
    dusk: '黃昏放學',
    night: '夜晚靜思'
  };

  return {
    clockPhase,
    timeTheme: clockPhase,
    colorMode,
    labelZh: labelMap[clockPhase],
    world: WORLD_PALETTES[clockPhase]
  };
}
