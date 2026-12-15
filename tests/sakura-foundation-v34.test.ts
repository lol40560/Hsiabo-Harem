import { describe, expect, it } from 'vitest';
import { createNewGameState } from '@hsiabo/game-core';
import {
  formatRemainingVirtualMinutes,
  getPlayerFacingNextEvent,
  localizeAutopilotSuggestion,
  localizeEventTitle,
  localizeMapName
} from '../apps/game/src/ui/hudLocalization';
import {
  getClockTimePhase,
  resolvePresentationTheme
} from '../apps/game/src/ui/theme/themeResolver';

describe('Project Sakura v3.4 Foundation Helpers', () => {
  it('resolves time-of-day presentation themes across clock phases and user overrides', () => {
    // 07:00 -> morning (light)
    expect(getClockTimePhase(420, false)).toBe('morning');
    const morning = resolvePresentationTheme(420, false, 'follow_time');
    expect(morning.timeTheme).toBe('morning');
    expect(morning.colorMode).toBe('light');

    // 13:30 -> afternoon (light)
    const afternoon = resolvePresentationTheme(810, false, 'follow_time');
    expect(afternoon.timeTheme).toBe('afternoon');
    expect(afternoon.colorMode).toBe('light');

    // 17:30 -> dusk (dark)
    const dusk = resolvePresentationTheme(1050, false, 'follow_time');
    expect(dusk.timeTheme).toBe('dusk');
    expect(dusk.colorMode).toBe('dark');

    // 22:00 -> night (dark)
    const night = resolvePresentationTheme(1320, false, 'follow_time');
    expect(night.timeTheme).toBe('night');
    expect(night.colorMode).toBe('dark');

    // Fixed overrides ignore darkness / daylight polarity
    const forcedLightAtNight = resolvePresentationTheme(1320, false, 'light');
    expect(forcedLightAtNight.colorMode).toBe('light');

    const forcedDarkAtMorning = resolvePresentationTheme(420, false, 'dark');
    expect(forcedDarkAtMorning.colorMode).toBe('dark');

    // Japan display offset (+60m): 16:00 local Taiwan -> 17:00 JST (dusk)
    expect(getClockTimePhase(960, true)).toBe('dusk');
  });

  it('localizes internal map/event/autopilot identifiers and hides hidden story spoilers from HUD', () => {
    expect(localizeMapName('classroom')).toBe('教室 (G11)');
    expect(localizeMapName('bedroom')).toBe('Hsiabo 的房間');
    expect(localizeEventTitle({ title: 'math', kind: 'class', subject: 'math' })).toBe('數學課');
    expect(localizeEventTitle({ title: 'School arrival', kind: 'story' })).toBe('到校集合');
    expect(localizeAutopilotSuggestion('前往 classroom 上 math')).toContain('教室 (G11)');
    expect(localizeAutopilotSuggestion('前往 classroom 上 math')).toContain('數學課');

    expect(formatRemainingVirtualMinutes(0)).toBe('進行中');
    expect(formatRemainingVirtualMinutes(40)).toBe('40 分鐘後');
    expect(formatRemainingVirtualMinutes(95)).toBe('1 小時 35 分後');

    const gs = createNewGameState({ startWithIntroScene: false });
    // At Day 1 07:00, next known event is School arrival (07:40 -> 40m away)
    const firstNext = getPlayerFacingNextEvent(gs);
    expect(firstNext).not.toBeNull();
    expect(firstNext?.title).toBe('到校集合');
    expect(firstNext?.startTimeText).toBe('07:40');
    expect(firstNext?.remainingText).toBe('40 分鐘後');

    // Advance past School arrival & math/english/chemistry to 10:45:
    // Opportunity event "Volume control" (10:50) should be spoiler-guarded, revealing "物理課" (11:00) instead
    gs.virtualMinute = 645;
    gs.calendar.attendedEventIds.push('d01.intro', 'd01.arrival', 'd01.period1', 'd01.period2', 'd01.period3');
    const guardedNext = getPlayerFacingNextEvent(gs);
    expect(guardedNext).not.toBeNull();
    expect(guardedNext?.title).not.toMatch(/Volume control|The Boys lunch/i);
    expect(guardedNext?.title).toBe('物理課');
  });
});
