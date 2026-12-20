import { describe, expect, it } from 'vitest';
import {
  ALL_SCENES,
  CORE_ROMANCE_CANDIDATES,
  MEMORIES_BY_ID,
  MEMORIES_CATALOG,
  SCENES_BY_ID,
  type CharacterId,
  type NormalizedStage
} from '@hsiabo/content';
import {
  advanceActiveScene,
  bookOutingOrDateAction,
  createDefaultAccountMeta,
  createNewGameState,
  evaluateCalendarRequires,
  evaluateConditions,
  exportSaveJson, executeBookingAction,
  getEventsForDay,
  getVisibleChoices,
  importSaveJson,
  migrateGameState,
  munAction,
  pickSeededMemoryForStage,
  resolveFlag,
  resolveSceneLineText,
  selectActiveSceneChoice,
  selectSemesterEndingId,
  startScene,
  toAbsoluteMinute,
  triggerAnyEligibleEnding,
  type GameState
} from '@hsiabo/game-core';

function walkSceneToEnd(state: GameState, preferChoiceIndex = 0): GameState {
  let cur = state;
  let guard = 0;
  while (cur.activeScene && guard < 150) {
    guard++;
    const scene = SCENES_BY_ID[cur.activeScene.sceneId];
    const node = scene?.nodes.find((n) => n.id === cur.activeScene!.nodeId);
    if (!node) break;
    if (node.type === 'choice') {
      const visible = getVisibleChoices(cur, cur.activeScene);
      const picked =
        visible.find((c) => c.originalIndex === preferChoiceIndex && c.available) ??
        visible.find((c) => c.available);
      if (!picked) break;
      const res = selectActiveSceneChoice(cur, picked.originalIndex);
      if (!res.ok) break;
      cur = res.state;
    } else {
      cur = advanceActiveScene(cur).state;
    }
  }
  return cur;
}

describe('Fix01 Full Regression Suite', () => {
  describe('1. Christelle (big_c) Bookstore-Cafe Booking, Migration & Cup-Sleeve textVariant', () => {
    it('separates generic arcade/cafe outings from big_c.route.06 bookstore-cafe booking', () => {
      const meta = createDefaultAccountMeta();
      let state = createNewGameState({ startWithIntroScene: false });
      state = {
        ...state,
        player: { ...state.player, rizz: 60, cashTwd: 2000 },
        completedScenes: {
          ...state.completedScenes,
          'big_c.route.01': { count: 1, firstDay: 1, lastDay: 1 },
          'big_c.route.05': { count: 1, firstDay: 5, lastDay: 5 }
        }
      };

      // Generic arcade outing must NOT satisfy big_c.arcade_confirmed
      const arcadeOuting = bookOutingOrDateAction(state, meta, {
        character: 'big_c',
        sceneId: 'big_c.outing.arcade.01',
        day: 6,
        minuteOfDay: 840
      });
      expect(arcadeOuting.result.ok).toBe(true);
      expect(resolveFlag(arcadeOuting.result.state, 'booking.big_c.arcade.confirmed')).toBe(true);
      expect(resolveFlag(arcadeOuting.result.state, 'big_c.arcade_confirmed')).toBe(false);
      expect(evaluateConditions(arcadeOuting.result.state, SCENES_BY_ID['big_c.route.06'].conditions)).toBe(false);

      // Generic cafe outing must NOT satisfy big_c.arcade_confirmed
      const cafeOuting = bookOutingOrDateAction(state, meta, {
        character: 'big_c',
        sceneId: 'big_c.outing.cafe.01',
        day: 6,
        minuteOfDay: 840
      });
      expect(cafeOuting.result.ok).toBe(true);
      expect(resolveFlag(cafeOuting.result.state, 'booking.big_c.cafe.confirmed')).toBe(true);
      expect(resolveFlag(cafeOuting.result.state, 'big_c.arcade_confirmed')).toBe(false);

      // Actual big_c.route.06 booking uses location 'cafe' and satisfies big_c.arcade_confirmed
      expect(SCENES_BY_ID['big_c.route.06'].activity).toMatchObject({ type: 'date', location: 'cafe' });
      const routeDate = bookOutingOrDateAction(state, meta, {
        character: 'big_c',
        sceneId: 'big_c.route.06',
        day: 16,
        minuteOfDay: 1020
      });
      expect(routeDate.result.ok).toBe(true);
      expect(routeDate.result.state.bookings[0].location).toBe('cafe');
      expect(resolveFlag(routeDate.result.state, 'big_c.arcade_confirmed')).toBe(true);
      expect(evaluateConditions(routeDate.result.state, SCENES_BY_ID['big_c.route.06'].conditions)).toBe(true);
    });

    it('sets big_c.cup_sleeve_obtained on big_c.route.06 completion and switches big_c.route.08 p01-p04 textVariant', () => {
      let state = createNewGameState({ startWithIntroScene: false });
      const scene08 = SCENES_BY_ID['big_c.route.08'];
      const pNodes = ['p01', 'p02', 'p03', 'p04'].map((id) => {
        const n = scene08.nodes.find((x) => x.id === id);
        if (!n || n.type !== 'line') throw new Error(`Missing line node ${id}`);
        return n;
      });

      // Without big_c.route.06 completed -> default corridor fallback lines
      expect(resolveSceneLineText(state, pNodes[0])).toContain('放學後，走廊上的人漸漸散了');
      expect(resolveSceneLineText(state, pNodes[1])).toContain('上次在走廊');

      // Complete big_c.route.06 -> sets big_c.cup_sleeve_obtained = true
      state.virtualMinute = toAbsoluteMinute(16, 1020);
      state.player.rizz = 60;
      state.completedScenes['big_c.route.05'] = {count:1, firstDay:12, lastDay:12};
      const meta = createDefaultAccountMeta();
      const date = bookOutingOrDateAction(state, meta, {character:'big_c',sceneId:'big_c.route.06',day:16,minuteOfDay:1020}).result;
      const started06 = executeBookingAction(date.state, meta, date.state.bookings[0].id).result;
      expect(started06.triggeredSceneId).toBe('big_c.route.06');
      state = walkSceneToEnd(started06.state);
      expect(state.completedScenes['big_c.route.06']).toBeDefined();
      expect(state.flags['big_c.cup_sleeve_obtained']).toBe(true);

      // Now big_c.route.08 p01-p04 resolve to the cup-sleeve variant
      expect(resolveSceneLineText(state, pNodes[0])).toContain('手寫杯套小卡滑了出來');
      expect(resolveSceneLineText(state, pNodes[1])).toContain('咖啡杯套');
      expect(resolveSceneLineText(state, pNodes[2])).toContain('不小心夾在裡面忘了拿出來');
      expect(resolveSceneLineText(state, pNodes[3])).toContain('每次都說不小心');
    });

    it('migrates legacy saves for big_c.route.06 booking location and cup_sleeve_obtained without touching generic outings', () => {
      const base = createNewGameState({ startWithIntroScene: false });
      const legacy = {
        ...base,
        completedScenes: {
          'big_c.route.06': { count: 1, firstDay: 12, lastDay: 12 }
        },
        bookings: [
          {
            id: 'bk_legacy_route06',
            character: 'big_c',
            type: 'date',
            location: 'arcade',
            sceneId: 'big_c.route.06',
            scheduledDay: 12,
            scheduledMinute: 840,
            durationMinutes: 120,
            costTwd: 400,
            rizzThreshold: 45,
            confirmed: true,
            rescheduleCount: 0
          },
          {
            id: 'bk_legacy_outing',
            character: 'big_c',
            type: 'outing',
            location: 'arcade',
            sceneId: 'big_c.outing.arcade.01',
            scheduledDay: 13,
            scheduledMinute: 840,
            durationMinutes: 90,
            costTwd: 200,
            rizzThreshold: 30,
            confirmed: true,
            rescheduleCount: 0
          }
        ]
      };
      const mig = migrateGameState(legacy);
      expect(mig.ok).toBe(true);
      const migrated = mig.state!;
      expect(migrated.bookings.find((b) => b.id === 'bk_legacy_route06')?.location).toBe('cafe');
      expect(migrated.bookings.find((b) => b.id === 'bk_legacy_outing')?.location).toBe('arcade');
      expect(migrated.flags['big_c.cup_sleeve_obtained']).toBe(true);
    });
  });

  describe('2. All 7 Routes, .08 States, Romance/Gia Gates & Confirmed Gia VEX Identity', () => {
    it('preserves Gia as a confirmed VEX member from another school while keeping romance gated', () => {
      const common11Text = SCENES_BY_ID['common.11'].nodes
        .filter((n) => n.type === 'line')
        .map((n) => n.text)
        .join('\n');
      const gia01Text = SCENES_BY_ID['gia.route.01'].nodes
        .filter((n) => n.type === 'line')
        .map((n) => n.text)
        .join('\n');
      expect(common11Text).toContain('他校女生，Gia');
      expect(common11Text).toContain('之前在比賽看過妳們隊');
      expect(gia01Text).toContain('檢錄區的走廊');
      expect(gia01Text).toContain('妳們隊呢');

      // Gia mutual_interest & .08 romance remain gated by gia_fictional_peer_approved
      const base = createNewGameState({
        startWithIntroScene: false,
        fictionalRomanceEnabled: true,
        giaFictionalPeerApproved: false
      });
      const giaReady: GameState = {
        ...base,
        relationships: {
          ...base.relationships,
          gia: { ...base.relationships.gia, trust: 40, familiarity: 40, affection: 10 }
        },
        completedScenes: {
          'gia.route.06': { count: 1, firstDay: 15, lastDay: 15 },
          'gia.route.07': { count: 1, firstDay: 18, lastDay: 18 }
        },
        flags: { ...base.flags, 'gia.romance_interest_confirmed': true }
      };
      expect(evaluateConditions(giaReady, SCENES_BY_ID['gia.mutual_interest'].conditions)).toBe(false);

      const started08 = startScene(giaReady, 'gia.route.08', { replayMode: true }).state;
      // Advance to choice node
      let cur = started08;
      while (cur.activeScene) {
        const node = SCENES_BY_ID['gia.route.08'].nodes.find((n) => n.id === cur.activeScene!.nodeId);
        if (node?.type === 'choice') break;
        cur = advanceActiveScene(cur).state;
      }
      const choicesBlocked = getVisibleChoices(cur, cur.activeScene!);
      expect(choicesBlocked[0].available).toBe(false); // romance blocked
      expect(choicesBlocked[1].available).toBe(true); // friendship always available

      // Enable gia_fictional_peer_approved -> romance unlocks
      const giaApproved: GameState = {
        ...cur,
        qaConfig: { ...cur.qaConfig, giaFictionalPeerApproved: true }
      };
      expect(evaluateConditions(giaApproved, SCENES_BY_ID['gia.mutual_interest'].conditions)).toBe(true);
      const choicesOpen = getVisibleChoices(giaApproved, giaApproved.activeScene!);
      expect(choicesOpen[0].available).toBe(true);
    });

    it('verifies all 7 heroines .08 states: unexpressed, declined, mutual_interest, exclusive_with_other, romance_gate_off', () => {
      for (const charId of CORE_ROMANCE_CANDIDATES) {
        const sceneId = `${charId}.route.08`;
        const scene = SCENES_BY_ID[sceneId];
        expect(scene, `Missing ${sceneId}`).toBeDefined();

        const makeState = (opts: {
          fictionalRomance: boolean;
          giaApproved: boolean;
          interestConfirmed: boolean | null;
          exclusive: string | null;
        }): GameState => {
          const s = createNewGameState({
            startWithIntroScene: false,
            fictionalRomanceEnabled: opts.fictionalRomance,
            giaFictionalPeerApproved: opts.giaApproved
          });
          const completed: GameState['completedScenes'] = {
            [`${charId}.route.01`]: { count: 1, firstDay: 1, lastDay: 1 },
            [`${charId}.route.02`]: { count: 1, firstDay: 3, lastDay: 3 },
            [`${charId}.route.03`]: { count: 1, firstDay: 6, lastDay: 6 },
            [`${charId}.route.04`]: { count: 1, firstDay: 10, lastDay: 10 },
            [`${charId}.route.05`]: { count: 1, firstDay: 14, lastDay: 14 },
            [`${charId}.route.06`]: { count: 1, firstDay: 18, lastDay: 18 },
            [`${charId}.route.07`]: { count: 1, firstDay: 22, lastDay: 22 }
          };
          const flags: GameState['flags'] = {
            ...s.flags,
            [`${charId}.outcome`]: null,
            exclusive_commitment: opts.exclusive
          };
          if (opts.interestConfirmed !== null) {
            flags[`${charId}.romance_interest_confirmed`] = opts.interestConfirmed;
          }
          return {
            ...s,
            completedScenes: completed,
            flags,
            relationships: {
              ...s.relationships,
              [charId]: {
                ...s.relationships[charId],
                trust: 50,
                familiarity: 50,
                affection: 20
              }
            }
          };
        };

        const checkRomanceAvailable = (s: GameState): { romance: boolean; friendship: boolean } => {
          let cur = startScene(s, sceneId, { replayMode: true }).state;
          while (cur.activeScene) {
            const node = scene.nodes.find((n) => n.id === cur.activeScene!.nodeId);
            if (node?.type === 'choice') break;
            cur = advanceActiveScene(cur).state;
          }
          const vis = getVisibleChoices(cur, cur.activeScene!);
          return { romance: vis[0].available, friendship: vis[1].available };
        };

        // 1. Unexpressed
        expect(checkRomanceAvailable(makeState({ fictionalRomance: true, giaApproved: true, interestConfirmed: null, exclusive: null }))).toEqual({
          romance: false,
          friendship: true
        });
        // 2. Declined
        expect(checkRomanceAvailable(makeState({ fictionalRomance: true, giaApproved: true, interestConfirmed: false, exclusive: null }))).toEqual({
          romance: false,
          friendship: true
        });
        // 3. Mutual interest confirmed
        expect(checkRomanceAvailable(makeState({ fictionalRomance: true, giaApproved: true, interestConfirmed: true, exclusive: null }))).toEqual({
          romance: true,
          friendship: true
        });
        // 4. Exclusive with another character
        const other = charId === 'qvb' ? 'big_c' : 'qvb';
        expect(checkRomanceAvailable(makeState({ fictionalRomance: true, giaApproved: true, interestConfirmed: true, exclusive: other }))).toEqual({
          romance: false,
          friendship: true
        });
        // 5. Romance gate off
        expect(checkRomanceAvailable(makeState({ fictionalRomance: false, giaApproved: true, interestConfirmed: true, exclusive: null }))).toEqual({
          romance: false,
          friendship: true
        });
      }
    });
  });

  describe('3. Duplicate Condition Cleanup & Multiple Simultaneous ending_ready Resolution', () => {
    it('has zero duplicate conditions across all 1,002 scenes', () => {
      for (const scene of ALL_SCENES) {
        const seen = new Set<string>();
        for (const cond of scene.conditions) {
          const key = JSON.stringify(cond);
          expect(seen.has(key), `Duplicate condition in ${scene.id}: ${key}`).toBe(false);
          seen.add(key);
        }
      }
    });

    it('resolves multiple simultaneous ending_ready scenes deterministically across triggers and save reloads', () => {
      const meta = createDefaultAccountMeta();
      let state = createNewGameState({
        startWithIntroScene: false,
        fictionalRomanceEnabled: true
      });
      state = {
        ...state,
        virtualMinute: toAbsoluteMinute(36, 600),
        completedScenes: {
          'qvb.route.08': { count: 1, firstDay: 30, lastDay: 30 }
        },
        flags: {
          ...state.flags,
          'qvb.outcome': 'romance',
          'qvb.romance_interest_confirmed': true,
          exclusive_commitment: 'qvb'
        },
        hsiabopedia: {
          ...state.hsiabopedia,
          qvbMentions: 12 // also qualifies secret.qvb
        },
        player: {
          ...state.player,
          grades: { ...state.player.grades, average: 95 } // also qualifies life.academic
        }
      };

      // Priority order: romance -> secret -> life
      expect(selectSemesterEndingId(state)).toBe('qvb.ending.romance');
      const e1 = triggerAnyEligibleEnding(state, meta);
      expect(e1.result.triggeredSceneId).toBe('qvb.ending.romance');
      state = walkSceneToEnd(e1.result.state);
      expect(state.completedScenes['qvb.ending.romance']).toBeDefined();

      // Reload save and verify next eligible ending (secret.qvb) is preserved and triggered
      const reloaded = importSaveJson(exportSaveJson(state));
      expect(reloaded.ok).toBe(true);
      state = reloaded.state!;
      expect(selectSemesterEndingId(state)).toBe('secret.qvb');
      const e2 = triggerAnyEligibleEnding(state, meta);
      expect(e2.result.triggeredSceneId).toBe('secret.qvb');
      state = walkSceneToEnd(e2.result.state);

      // Next eligible ending: life.academic
      expect(selectSemesterEndingId(state)).toBe('life.academic');
      const e3 = triggerAnyEligibleEnding(state, meta);
      expect(e3.result.triggeredSceneId).toBe('life.academic');
    });

    it('does not let an unrelated eligible ending shadow a character ending on scene commit', () => {
      let state = createNewGameState({ startWithIntroScene: false });
      state = {
        ...state,
        hsiabopedia: { ...state.hsiabopedia, qvbMentions: 12 }, // makes secret.qvb eligible
        relationships: {
          ...state.relationships,
          big_c: {
            ...state.relationships.big_c,
            rawStage: 'route_closed',
            repeatedBoundaryConflict: true,
            repairWindowClosed: true
          }
        }
      };
      // Completing a big_c scene should chain into big_c.ending.bad despite secret.qvb also being eligible
      const started = startScene(state, 'big_c.daily.01', { externalTransaction: true }).state;
      let cur = started;
      let chained: string | undefined;
      while (cur.activeScene) {
        const adv = advanceActiveScene(cur);
        cur = adv.state;
        if (adv.chainedSceneId) {
          chained = adv.chainedSceneId;
          break;
        }
      }
      expect(chained).toBe('big_c.ending.bad');
    });
  });

  describe('4. Calendar Dependencies (D6, D20-21 MUN, D23/D26 Japan, D90 War2 & 60d Rejoin)', () => {
    it('verifies D6 dual encounters (gia.route.01 & jj.route.01) require attended:d06.scrimmage', () => {
      const base = createNewGameState({ startWithIntroScene: false });
      const d6Events = getEventsForDay(base, 6);
      const giaEv = d6Events.find((e) => e.id === 'd06.gia');
      const jjEv = d6Events.find((e) => e.id === 'd06.jj');
      expect(giaEv?.sceneId).toBe('gia.route.01');
      expect(jjEv?.sceneId).toBe('jj.route.01');
      expect(evaluateCalendarRequires(base, giaEv!.requires)).toBe(false);
      expect(evaluateCalendarRequires(base, jjEv!.requires)).toBe(false);

      const afterScrimmage: GameState = {
        ...base,
        calendar: { ...base.calendar, attendedEventIds: ['d06.scrimmage'] }
      };
      expect(evaluateCalendarRequires(afterScrimmage, giaEv!.requires)).toBe(true);
      expect(evaluateCalendarRequires(afterScrimmage, jjEv!.requires)).toBe(true);
    });

    it('verifies D20->D21 MUN chaining (jj.mun.04 -> jj.mun.05 -> jj.mun.06 -> jj.mun.07)', () => {
      const meta = createDefaultAccountMeta();
      let state = createNewGameState({ startWithIntroScene: false });
      state = {
        ...state,
        virtualMinute: toAbsoluteMinute(20, 480),
        player: { ...state.player, energy: 95 },
        munState: { ...state.munState, registered: true, paperSubmitted: true, speechPracticed: true },
        completedScenes: {
          'jj.mun.02': { count: 1, firstDay: 10, lastDay: 10 },
          'jj.mun.03': { count: 1, firstDay: 17, lastDay: 17 }
        }
      };

      const d1 = munAction(state, meta, 'attend_day1');
      expect(d1.result.ok).toBe(true);
      expect(d1.result.triggeredSceneId).toBe('jj.mun.04');
      // Walking jj.mun.04 must chain directly into jj.mun.05
      let cur = d1.result.state;
      let sawMun05 = false;
      while (cur.activeScene) {
        if (cur.activeScene.sceneId === 'jj.mun.05') sawMun05 = true;
        const scene = SCENES_BY_ID[cur.activeScene.sceneId];
        const node = scene.nodes.find((n) => n.id === cur.activeScene!.nodeId);
        if (node?.type === 'choice') {
          cur = selectActiveSceneChoice(cur, 0).state;
        } else {
          cur = advanceActiveScene(cur).state;
        }
      }
      expect(sawMun05).toBe(true);
      expect(cur.completedScenes['jj.mun.04']).toBeDefined();
      expect(cur.completedScenes['jj.mun.05']).toBeDefined();

      // Day 21 -> jj.mun.06 -> sets jj.mun_completed -> unlocks jj.mun.07
      cur = { ...cur, virtualMinute: toAbsoluteMinute(21, 480), player: { ...cur.player, energy: 95 } };
      const d2 = munAction(cur, meta, 'attend_day2');
      expect(d2.result.ok).toBe(true);
      expect(d2.result.triggeredSceneId).toBe('jj.mun.06');
      cur = walkSceneToEnd(d2.result.state);
      expect(cur.flags['jj.mun_completed']).toBe(true);
      expect(evaluateConditions(cur, SCENES_BY_ID['jj.mun.07'].conditions)).toBe(true);
    });

    it('verifies D23 japan_planning_ready unlocks common.13 on Day 23 and D90 war2_ready / 60-day rejoin_wait_elapsed', () => {
      const base = createNewGameState({ startWithIntroScene: false });
      expect(resolveFlag({ ...base, virtualMinute: toAbsoluteMinute(22, 600) }, 'japan_planning_ready')).toBe(false);
      expect(resolveFlag({ ...base, virtualMinute: toAbsoluteMinute(23, 600) }, 'japan_planning_ready')).toBe(true);

      const d23Japan = getEventsForDay(base, 23).find((e) => e.id === 'd23.japan_planning');
      expect(d23Japan?.sceneId).toBe('common.13');
      expect(
        evaluateCalendarRequires({ ...base, virtualMinute: toAbsoluteMinute(23, 600) }, d23Japan!.requires)
      ).toBe(true);

      // War 2 requires day >= 90 AND day - war1Day >= 60
      const warBase: GameState = {
        ...base,
        completedScenes: { 'boys.war.01': { count: 1, firstDay: 16, lastDay: 16 } },
        messages: { ...base.messages, war1Day: 16 }
      };
      expect(resolveFlag({ ...warBase, virtualMinute: toAbsoluteMinute(89, 600) }, 'war2_ready')).toBe(false);
      expect(resolveFlag({ ...warBase, virtualMinute: toAbsoluteMinute(90, 600) }, 'war2_ready')).toBe(true);
      // If war1 happened on Day 35, Day 90 is only 55 days later -> still false until Day 95
      const lateWar1: GameState = { ...warBase, messages: { ...warBase.messages, war1Day: 35 } };
      expect(resolveFlag({ ...lateWar1, virtualMinute: toAbsoluteMinute(94, 600) }, 'war2_ready')).toBe(false);
      expect(resolveFlag({ ...lateWar1, virtualMinute: toAbsoluteMinute(95, 600) }, 'war2_ready')).toBe(true);

      // Rejoin requires group_left === true AND day - groupLeftDay >= 60
      const leftBase: GameState = {
        ...base,
        flags: { ...base.flags, group_left: true },
        messages: { ...base.messages, groupLeftDay: 20 }
      };
      expect(resolveFlag({ ...leftBase, virtualMinute: toAbsoluteMinute(79, 600) }, 'rejoin_wait_elapsed')).toBe(false);
      expect(resolveFlag({ ...leftBase, virtualMinute: toAbsoluteMinute(80, 600) }, 'rejoin_wait_elapsed')).toBe(true);
    });
  });

  describe('5. Memory Fallback Pool & Replay Mode Safety', () => {
    it('never awards locked special memories when their eligibleFlag is not true', () => {
      const stages: NormalizedStage[] = ['friends', 'close_friends', 'mutual_interest', 'dating', 'relationship'];
      for (const charId of CORE_ROMANCE_CANDIDATES) {
        const state = createNewGameState({ startWithIntroScene: false });
        const owned: string[] = [];
        for (const stage of stages) {
          const picked = pickSeededMemoryForStage(
            { ...state, inventory: { ...state.inventory, ownedMemoryIds: owned } },
            charId as CharacterId,
            stage
          );
          expect(picked, `Expected a general memory for ${charId} at ${stage}`).not.toBeNull();
          const item = MEMORIES_BY_ID[picked!];
          expect(item.eligibleFlag, `Prematurely awarded locked special memory ${picked}`).toBeNull();
          owned.push(picked!);
        }
        // Once all 5 general memories are owned and no special eligibleFlag is true, returns null instead of leaking locked specials
        const exhausted = pickSeededMemoryForStage(
          { ...state, inventory: { ...state.inventory, ownedMemoryIds: owned } },
          charId as CharacterId,
          'relationship'
        );
        expect(exhausted).toBeNull();

        // When one special memory's eligibleFlag IS true, it gets picked
        const specialItem = MEMORIES_CATALOG.find((m) => m.character === charId && m.eligibleFlag !== null)!;
        const unlockedState: GameState = {
          ...state,
          inventory: { ...state.inventory, ownedMemoryIds: owned },
          flags: { ...state.flags, [specialItem.eligibleFlag!]: true }
        };
        expect(pickSeededMemoryForStage(unlockedState, charId as CharacterId, 'relationship')).toBe(specialItem.id);
      }
    });

    it('guarantees replayMode is 100% read-only across choices, effects, metCharacterIds, and textVariant', () => {
      let state = createNewGameState({
        startWithIntroScene: false,
        fictionalRomanceEnabled: true
      });
      state = {
        ...state,
        completedScenes: { 'big_c.route.06': { count: 1, firstDay: 10, lastDay: 10 } },
        flags: {
          ...state.flags,
          'big_c.cup_sleeve_obtained': true,
          'big_c.romance_interest_confirmed': true,
          'big_c.outcome': null,
          exclusive_commitment: null
        },
        relationships: {
          ...state.relationships,
          big_c: { ...state.relationships.big_c, trust: 40, familiarity: 40, affection: 10 }
        }
      };

      const snapshot = JSON.stringify({
        relationships: state.relationships,
        inventory: state.inventory,
        completedScenes: state.completedScenes,
        flags: state.flags,
        metCharacterIds: state.metCharacterIds,
        resources: state.resources,
        hsiabopedia: state.hsiabopedia
      });

      const started = startScene(state, 'big_c.route.08', { replayMode: true });
      expect(started.started).toBe(true);
      // Confirm textVariant is visible during replay
      expect(started.state.activeScene?.history[0].text).toContain('手寫杯套小卡滑了出來');

      const afterReplay = walkSceneToEnd(started.state, 0);
      expect(afterReplay.activeScene).toBeNull();
      const afterSnapshot = JSON.stringify({
        relationships: afterReplay.relationships,
        inventory: afterReplay.inventory,
        completedScenes: afterReplay.completedScenes,
        flags: afterReplay.flags,
        metCharacterIds: afterReplay.metCharacterIds,
        resources: afterReplay.resources,
        hsiabopedia: afterReplay.hsiabopedia
      });
      expect(afterSnapshot).toBe(snapshot);
    });
  });

  describe('6. Fix01 Script Patch Canon Sanity Checks', () => {
    it('verifies key Fix01 patched lines in canonical story and route files', () => {
      const getText = (sceneId: string, nodeId: string) => {
        const node = SCENES_BY_ID[sceneId]?.nodes.find((n) => n.id === nodeId);
        return node && node.type === 'line' ? node.text : '';
      };

      // Second-person narrator in common.01
      expect(getText('common.01', 's01')).toContain('你把臉埋回枕頭裡');
      // Melody is Day-1 old friend in Japan
      expect(getText('common.01', 's05')).toContain('以前的同班同學 Melody 從日本傳來的');
      // Gia is confirmed VEX member from another school
      expect(getText('common.01', 's05b')).toContain('Gia 的名字就在隔壁隊那一欄');
      // Jeanelle is old Taiwan classmate now in Japan
      expect(getText('big_j.route.01', 'n009')).toContain('Jeanelle，以前在台灣同班那個');
      // Common.13 mentions D23 Japan planning
      expect(getText('common.13', 's02')).toContain('去日本一趟');
    });
  });
});
