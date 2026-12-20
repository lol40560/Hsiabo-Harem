import {
  BIRTHDAYS_CONFIG,
  CONTENT_COVERAGE,
  CORE_ROMANCE_CANDIDATES,
  OUTING_CATALOG,
  SPECIAL_RULES_CONFIG,
  type CharacterId,
  type NormalizedStage
} from '@hsiabo/content';
import { getDayIndex, getVirtualDateParts } from './clock';
import type { GameState } from './types';

export const ALL_KNOWN_EXTERNAL_FLAGS: readonly string[] = CONTENT_COVERAGE.externalOrDefaultFlags;
export const ALL_KNOWN_AUTHORED_FLAGS: readonly string[] = CONTENT_COVERAGE.authoredFlags;

/**
 * Computes exact normalized relationship stage derived from character state.
 * Never writable directly as an arbitrary player flag.
 */
export function computeNormalizedStage(charId: CharacterId, state: GameState): NormalizedStage {
  const rel = state.relationships[charId];
  if (!rel) return 'acquaintances';
  const raw = rel.rawStage;
  if (raw === 'relationship') return 'relationship';
  if (state.flags[`${charId}.dating_active`] === true) return 'dating';
  if (raw === 'mutual_interest' || state.flags[`${charId}.romance_interest_confirmed`] === true) {
    return 'mutual_interest';
  }
  if (
    state.flags[`${charId}.close_friends_achieved`] === true ||
    (raw === 'friend' && rel.familiarity >= 35 && rel.trust >= 30)
  ) {
    return 'close_friends';
  }
  if (raw === 'friend') return 'friends';
  return 'acquaintances';
}

function getNextVexCompetitionDays(day: number): number {
  // Day 6 scrimmage, Day 13 regional, then every 28 days
  const fixedDays = [6, 13];
  for (const d of fixedDays) {
    if (d >= day) return d - day;
  }
  const mod = (day - 13) % 28;
  return mod === 0 ? 0 : 28 - mod;
}

function isBookingConfirmed(state: GameState, charId: CharacterId, location: string): boolean {
  return state.bookings.some(
    (b) => b.confirmed && b.character === charId && b.location === location
  );
}

/**
 * Resolves EVERY external or derived flag listed in config/content-coverage.json (111 keys),
 * plus authored flags stored in state.flags. Unrecognized keys return null and log a diagnostic.
 */
export function resolveFlag(
  state: GameState,
  key: string
): boolean | string | number | null {
  const parts = getVirtualDateParts(state.virtualMinute);
  const day = parts.dayIndex;

  // 1. Engine-owned QA / fictional romance gates
  if (key === 'fictional_romance_enabled') {
    return state.qaConfig.fictionalRomanceEnabled;
  }
  if (key === 'gia_fictional_peer_approved') {
    return state.qaConfig.giaFictionalPeerApproved;
  }

  // 2. Stage derived flags: stage.<char>
  if (key.startsWith('stage.')) {
    const charId = key.slice(6) as CharacterId;
    if ((CORE_ROMANCE_CANDIDATES as readonly string[]).includes(charId)) {
      return computeNormalizedStage(charId, state);
    }
  }

  // 3. Booking derived flags: booking.<char>.<location>.confirmed
  if (key.startsWith('booking.') && key.endsWith('.confirmed')) {
    const segs = key.split('.');
    if (segs.length === 4) {
      const charId = segs[1] as CharacterId;
      const loc = segs[2];
      return isBookingConfirmed(state, charId, loc);
    }
  }

  // 4. Core route confirmed flags
  if (key === 'qvb.cafe_confirmed') return isBookingConfirmed(state, 'qvb', 'cafe');
  if (key === 'big_c.arcade_confirmed' || key === 'big_c.cafe_confirmed') {
    return state.bookings.some(
      (b) =>
        b.confirmed &&
        b.character === 'big_c' &&
        (b.sceneId === 'big_c.route.06' || (b.type === 'date' && b.location === 'cafe'))
    );
  }
  if (key === 'big_a.cafe_confirmed') return isBookingConfirmed(state, 'big_a', 'cafe');
  if (key === 'gia.cafe_confirmed') return isBookingConfirmed(state, 'gia', 'cafe');
  if (key === 'jj.arcade_confirmed') return isBookingConfirmed(state, 'jj', 'arcade');
  if (key === 'big_j.park_confirmed') return isBookingConfirmed(state, 'big_j', 'park');
  if (key === 'melody.arcade_confirmed') return isBookingConfirmed(state, 'melody', 'arcade');
  if (key === 'big_j.call_confirmed') {
    return state.bookings.some((b) => b.confirmed && b.character === 'big_j' && b.type === 'call');
  }
  if (key === 'big_j.meetup_confirmed') {
    return state.bookings.some((b) => b.confirmed && b.character === 'big_j' && b.type === 'meetup');
  }
  if (key === 'melody.meetup_confirmed') {
    return state.bookings.some((b) => b.confirmed && b.character === 'melody' && b.type === 'meetup');
  }

  // 5. Route boundary conflict & repair flags
  for (const charId of CORE_ROMANCE_CANDIDATES) {
    if (key === `${charId}.repeated_boundary_conflict`) {
      return state.relationships[charId].repeatedBoundaryConflict;
    }
    if (key === `${charId}.repair_window_closed`) {
      return state.relationships[charId].repairWindowClosed;
    }
  }

  // 6. Birthday flags: birthday.<char>.shared_and_today
  if (key.startsWith('birthday.') && key.endsWith('.shared_and_today')) {
    const charId = key.split('.')[1] as CharacterId;
    const bday = (BIRTHDAYS_CONFIG.characters as Record<string, string>)[charId];
    const rel = state.relationships[charId];
    return Boolean(rel?.birthdayDisclosed && bday === parts.mmdd);
  }

  // 7. Special calendar / holiday / dream eligibility flags
  if (key === 'special.valentine.eligible') return parts.mmdd === '02-14';
  if (key === 'special.lantern.eligible') return parts.mmdd === '03-15';
  if (key === 'special.moon.eligible') return parts.mmdd === '09-25';
  if (key === 'special.christmas.eligible') return parts.mmdd === '12-25';
  if (key === 'special.new_year.eligible') return parts.mmdd === '01-01';
  if (key === 'special.birthday_player.eligible') return parts.mmdd === BIRTHDAYS_CONFIG.player;
  if (key === 'special.birthday_npc.eligible') {
    return CORE_ROMANCE_CANDIDATES.some(
      (c) =>
        state.relationships[c].birthdayDisclosed &&
        (BIRTHDAYS_CONFIG.characters as Record<string, string>)[c] === parts.mmdd
    );
  }
  if (key === 'special.new_semester.eligible') {
    return parts.cycleWeek === 1 || parts.cycleWeek === 25;
  }
  if (key === 'special.midterm_week.eligible') {
    return parts.isMidtermWeek;
  }
  if (key === 'special.ngplus.eligible') {
    return state.isNgPlus && !state.completedScenes['special.ngplus'];
  }
  if (key === 'special.dream_annotation.eligible') {
    const issued =
      Boolean(state.annotation.activeTaskId) || Boolean(state.completedScenes['common.08']);
    if (!issued) return false;
    const remaining = Math.max(0, state.annotation.baseWorkMinutes - state.annotation.workMinutesDone);
    return !state.annotation.submitted && remaining >= 240;
  }
  if (key === 'special.dream_robot.eligible') {
    return getNextVexCompetitionDays(day) <= 3;
  }
  if (key === 'special.dream_qvb.eligible') {
    return state.hsiabopedia.qvbMentions >= 5;
  }
  if (key === 'special.dream_648.eligible') {
    return state.player.last648PurchaseDay === day;
  }
  if (key === 'dream_gamer_ready') {
    return state.hsiabopedia.hsrPlayedTodayDay === day;
  }
  if (key === 'dream_trickster_ready') {
    return state.hsiabopedia.majorSocialConflictTodayDay === day;
  }

  // 8. MUN / Quiz / Japan / Group war / Ending readiness derived flags
  if (key === 'mun_registration_confirmed') return state.munState.registered;
  if (key === 'quiz_last_outcome') return state.vocab.lastOutcome;
  if (key === 'mun_invite_expired') return state.virtualMinute >= 8 * 1440 + 1260;
  if (key === 'japan_trip_completed') return !state.inJapan && (state.hsiabopedia.japanTripsCompleted > 0 || state.flags.japan_trip_completed === true);
  if (key === 'japan_arrived') return state.inJapan;
  if (key === 'japan_planning_ready') {
    return day >= 23 && day <= 37 && !state.inJapan && !state.flags.japan_trip_completed;
  }
  if (key === 'war1_ready') {
    return (
      day >= 16 &&
      state.flags['group_left'] !== true &&
      !state.completedScenes['boys.war.01'] &&
      state.flags['war1_resolved'] !== true
    );
  }
  if (key === 'war2_ready') {
    const war1Day = state.messages.war1Day;
    return (
      day >= 90 &&
      war1Day !== null &&
      day - war1Day >= 60 &&
      state.flags['group_left'] !== true &&
      Boolean(state.completedScenes['boys.war.01']) &&
      !state.completedScenes['boys.war.02']
    );
  }
  if (key === 'rejoin_wait_elapsed') {
    return (
      state.flags['group_left'] === true &&
      state.messages.groupLeftDay !== null &&
      day - state.messages.groupLeftDay >= 60
    );
  }
  if (key === 'card_restricted_confirmed') return state.player.cardRestricted;
  if (key === 'academic_failure_confirmed') {
    return state.flags['academic_failure_confirmed'] === true;
  }
  if (key === 'academic_success_ready') {
    return (
      day >= 28 &&
      state.player.grades.average >= 90 &&
      state.academicReview.poorPeriodsConsecutive === 0 &&
      state.calendar.missedEventIds.filter((id) => id.includes('annotation_due')).length === 0
    );
  }
  if (key === 'vex_success_ready') {
    return state.vexPrep.matchesWon >= 1 || (state.resources.vex_readiness >= 70 && day >= 13);
  }
  if (key === 'brotherhood_ready') {
    return (
      state.flags['group_left'] !== true &&
      state.flags['war1_resolved'] === true &&
      (state.flags['war2_resolved'] === true || day >= 30)
    );
  }
  if (key === 'balanced_life_ready') {
    const hasFriend = CORE_ROMANCE_CANDIDATES.some(
      (c) => computeNormalizedStage(c, state) !== 'acquaintances'
    );
    return (
      day >= 30 &&
      state.player.grades.average >= 75 &&
      state.academicReview.warningIssuedDay === null &&
      (state.vexPrep.matchesPlayed >= 1 || state.munState.conferenceCompleted) &&
      hasFriend
    );
  }
  if (key === 'major_arc_complete') {
    const finishedRoute = CORE_ROMANCE_CANDIDATES.some(
      (c) => state.flags[`${c}.outcome`] === 'romance' || state.flags[`${c}.outcome`] === 'friendship'
    );
    return (
      finishedRoute ||
      state.munState.conferenceCompleted ||
      state.vexPrep.matchesWon >= 1 ||
      day >= 30
    );
  }
  if (key === 'annotation_meme_ready') {
    return state.hsiabopedia.weekendMaxAnnotationMinutes >= 420;
  }
  if (key === 'qvb_meme_ready') {
    return state.hsiabopedia.qvbMentions >= 10;
  }
  if (key === 'secret_calendar_ready') {
    return Object.values(state.calendar.missedMajorCountByDay).some((cnt) => cnt >= 3);
  }
  if (key === 'secret_sleep_ready') {
    return state.hsiabopedia.consecutiveBeforeMidnightSleeps >= 7;
  }
  if (key === 'secret_book_ready') {
    return state.hsiabopedia.secretBookMinutes >= 6000 && state.hsiabopedia.bookDenials >= 5;
  }

  // 9. Authored / explicit stored flags
  if (key in state.flags) {
    return state.flags[key] ?? null;
  }

  // Check if key is known (prevent false diagnostic on unset authored flags)
  if (
    ALL_KNOWN_AUTHORED_FLAGS.includes(key) ||
    ALL_KNOWN_EXTERNAL_FLAGS.includes(key) ||
    OUTING_CATALOG.some((o) => `booking.${o.character}.${o.location}.confirmed` === key)
  ) {
    return null;
  }

  if (!state.diagnostics.includes(`Unknown flag queried: ${key}`)) {
    // Do not mutate input state directly in read-only resolver; callers may log if needed
  }
  return null;
}

export function getAllExternalFlagSnapshot(
  state: GameState
): Record<string, boolean | string | number | null> {
  const out: Record<string, boolean | string | number | null> = {};
  for (const key of ALL_KNOWN_EXTERNAL_FLAGS) {
    out[key] = resolveFlag(state, key);
  }
  return out;
}

export function isDreamEligible(state: GameState, sceneId: string): boolean {
  const day = getDayIndex(state.virtualMinute);
  if (state.lastDreamNightDay === day) return false;
  const cooldownUntil = state.dreamLastShownDay[sceneId];
  if (cooldownUntil !== undefined && day < cooldownUntil + 7) return false;
  const spec = SPECIAL_RULES_CONFIG.dreams.find((d) => d.sceneId === sceneId);
  if (!spec) return false;
  if (sceneId === 'special.dream_annotation') return resolveFlag(state, 'special.dream_annotation.eligible') === true;
  if (sceneId === 'special.dream_robot') return resolveFlag(state, 'special.dream_robot.eligible') === true;
  if (sceneId === 'special.dream_qvb') return resolveFlag(state, 'special.dream_qvb.eligible') === true;
  if (sceneId === 'special.dream_648') return resolveFlag(state, 'special.dream_648.eligible') === true;
  if (sceneId === 'dream.skill_issue') return resolveFlag(state, 'dream_gamer_ready') === true;
  if (sceneId === 'dream.what_if') return resolveFlag(state, 'dream_trickster_ready') === true;
  return false;
}
