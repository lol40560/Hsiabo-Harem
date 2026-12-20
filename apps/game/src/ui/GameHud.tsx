import { melodyReplied } from '@hsiabo/game-core';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bot,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Coins,
  Hand,
  Lock,
  MapPin,
  Moon,
  Sparkles,
  Square,
  Sun,
  Sunset,
  Zap
} from 'lucide-react';
import { CHARACTER_BY_ID } from '@hsiabo/content';
import {
  bookingMap,
  computeNextAutopilotStep,
  formatTimeHHMM,
  getAvailableCoPresentCampusScenes,
  getCampusSchedule,
  getDayIndex,
  getDisplayClock,
  getEventsForDay,
  type AutopilotPriority
} from '@hsiabo/game-core';
import { useGameStore } from '../store/useGameStore';
import { ENRICHED_MAPS } from '../world/mapCatalog';
import { SakuraConfirmDialog, SakuraMeter } from './components/sakura';
import { isFeatureUnlocked } from './featureGates';
import { useViewportProfile } from './hooks/useViewportProfile';
import {
  getPlayerFacingNextEvent,
  localizeAutopilotSuggestion,
  localizeEventTitle,
  localizeMapName
} from './hudLocalization';
import { resolvePresentationTheme } from './theme/themeResolver';

export function GameHud() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const activeModal = useGameStore((s) => s.activeModal);
  const developerMode = useGameStore((s) => s.developerMode);
  const showWorldDebug = useGameStore((s) => s.showWorldDebug);
  const presentationThemeMode =
    useGameStore((s) => s.accountMeta.settings.presentationThemeMode) ?? 'follow_time';
  const notifyLockedFeature = useGameStore((s) => s.notifyLockedFeature);
  const triggerFirstUseGuideIfNeeded = useGameStore((s) => s.triggerFirstUseGuideIfNeeded);

  const moveToMap = useGameStore((s) => s.moveToMap);
  const advanceCampusSchedule = useGameStore((s) => s.advanceCampusSchedule);
  const passCampusStop = useGameStore((s) => s.passCampusStop);
  const chooseFirstLunch = useGameStore((s) => s.chooseFirstLunch);
  const attendSpecialCalendarEvent = useGameStore((s) => s.attendSpecialCalendarEvent);
  const startVocabQuiz = useGameStore((s) => s.startVocabQuiz);
  const openModal = useGameStore((s) => s.openModal);
  const secretStudy = useGameStore((s) => s.secretStudy);
  const playHsrDaily = useGameStore((s) => s.playHsrDaily);
  const talkToNpc = useGameStore((s) => s.talkToNpc);
  const executeBooking = useGameStore((s) => s.executeBooking);
  const checkAndTriggerEnding = useGameStore((s) => s.checkAndTriggerEnding);
  const sleepMorning = useGameStore((s) => s.sleepMorning);
  const toggleAutopilot = useGameStore((s) => s.toggleAutopilot);
  const stepAutopilot = useGameStore((s) => s.stepAutopilot);
  const configureAutopilot = useGameStore((s) => s.configureAutopilot);
  const scratchHead = useGameStore((s) => s.scratchHead);
  const startMixedCampusScene = useGameStore((s) => s.startMixedCampusScene);

  const viewport = useViewportProfile();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [autopilotExpanded, setAutopilotExpanded] = useState(false);
  const [dismissedGuide, setDismissedGuide] = useState('');
  const [confirmSleep, setConfirmSleep] = useState(false);
  const [confirmSkipQuiz, setConfirmSkipQuiz] = useState(false);

  useEffect(() => {
    if (!gameState?.autopilot.enabled) return;
    if (activeModal !== 'none' || gameState.activeScene) return;

    const timer = setInterval(() => {
      if (document.hidden) return;
      useGameStore.getState().stepAutopilot();
    }, 850);
    return () => clearInterval(timer);
  }, [gameState?.autopilot.enabled, activeModal, gameState?.activeScene]);

  if (!gameState || gameState.activeScene) return null;

  const clock = getDisplayClock(gameState.virtualMinute, gameState.inJapan);
  const day = getDayIndex(gameState.virtualMinute);
  const nextEv = getPlayerFacingNextEvent(gameState);
  const locationLabel = localizeMapName(gameState.currentMapId);
  const autoPlan = computeNextAutopilotStep(gameState);
  const availableMixedScenes = getAvailableCoPresentCampusScenes(gameState);
  const theme = resolvePresentationTheme(
    gameState.virtualMinute,
    gameState.inJapan,
    presentationThemeMode
  );

  // Hide Autopilot dock in standard Galgame play (keep available under Developer Mode or if manually enabled)
  const showAutopilotDock = developerMode || gameState.autopilot.enabled;
  const campus = getCampusSchedule(gameState);
  const stop = campus.stop;
  const atStop = stop && gameState.virtualMinute >= stop.absStartMinute;
  const atFirstLunch = stop?.id === 'd01.lunch' && atStop;
  const showFirstDayGuide = day === 1 && !gameState.flags['first_day_guide_dismissed'];
  const guidedTutorial = gameState.flags['day1_tutorial_enabled'] === true && !gameState.flags['day1_tutorial_skipped'];
  const showMorningGuide = showFirstDayGuide && !guidedTutorial && gameState.completedScenes['common.02'] &&
    gameState.academicReview.attendanceTotalThisWeek === 0 && campus.canAdvance;
  const showAfterSchoolGuide = showFirstDayGuide && !campus.canAdvance &&
    gameState.currentMapId !== 'bedroom' && gameState.completedScenes['common.02'] &&
    !gameState.completedScenes['common.09'];
  const showEveningGuide = showFirstDayGuide && gameState.currentMapId === 'bedroom' &&
    gameState.completedScenes['common.09'];
  const teachingPhone = showEveningGuide && gameState.flags['day1_tutorial_enabled'] === true &&
    !gameState.flags['day1_tutorial_skipped'] && !gameState.flags['day1_tutorial_phone_later'] &&
    !gameState.completedScenes['melody.route.01'];
  const guideKey = showMorningGuide ? 'morning' : showAfterSchoolGuide ? 'afternoon' : showEveningGuide ? 'evening' : '';
  const stopName = stop?.id === 'd01.notes' ? 'Pheona 的初遇' :
    stop?.id === 'd01.lunch' ? '午休' :
    stop?.kind === 'free_window' ? '午休自由時間' : stop ? localizeEventTitle(stop) : '放學';
  const todayBooking = gameState.bookings.filter(b => b.confirmed && b.scheduledDay === day &&
    b.scheduledMinute + 30 >= gameState.virtualMinute % 1440).sort((a,b) => a.scheduledMinute - b.scheduledMinute)[0];
  const canEnterSemesterClimax = !gameState.inJapan && day >= 35 && !gameState.flags['semester_climax_resolved'] && !gameState.worldlineEnded;

  // Build one-click actionable objective CTA so players always know the next concrete step
  const objectiveCta = (() => {
    if (!gameState.completedScenes['common.02'] && gameState.currentMapId === 'bedroom') {
      return {
        isActionable: true,
        label: '出門前往學校（07:40 到校集合）',
        compactLabel: '出門前往學校',
        onClick: () => moveToMap('school_gate', ENRICHED_MAPS.school_gate.spawn)
      };
    }

    if (gameState.vocab.activeQuiz) {
      return {
        isActionable: true,
        label: '繼續進行中的單字測驗',
        compactLabel: '繼續單字測驗',
        onClick: () => openModal('vocab')
      };
    }

    if (!campus.canAdvance && todayBooking && (todayBooking.type === 'call' || bookingMap(todayBooking) === gameState.currentMapId)) {
      const partnerName = CHARACTER_BY_ID[todayBooking.character]?.displayName ?? todayBooking.character;
      const timeText = formatTimeHHMM((todayBooking.scheduledMinute + (gameState.inJapan ? 60 : 0)) % 1440);
      return {
        isActionable: true,
        label: `💕 開始約會：與 ${partnerName}（${timeText}）`,
        compactLabel: `開始約會 · ${partnerName}`,
        onClick: () => executeBooking(todayBooking.id)
      };
    }

    if (campus.canAdvance) {
      const go = (label: string, compactLabel: string, onClick: () => void) =>
        ({ isActionable: true, label, compactLabel, onClick });
      if (!atStop || !stop) {
        return go(`推進到${stopName}`, `到${stopName}`, advanceCampusSchedule);
      }
      if (stop.id === 'd01.lunch') return null;
      if (stop.kind === 'class') {
        return go('開始單字小考', '開始單字小考', () => startVocabQuiz({ classEventId: stop.id, isGraded: true }));
      }
      if (stop.kind === 'free_window') {
        return go('結束自由時間並繼續上課', '繼續上課', () => passCampusStop(stop.id));
      }
      if (stop.sceneId && ['opportunity', 'story', 'notice', 'invitation'].includes(stop.kind)) {
        const label = stop.id === 'd01.notes' ? '跟 Pheona 打招呼' : `參與 ${stopName}`;
        return go(label, label, () => attendSpecialCalendarEvent(stop.id));
      }
      if (stop.kind === 'appointment') {
        const booking = gameState.bookings.find((entry) => `booking.${entry.id}` === stop.id);
        if (booking) {
          return go('開始預約活動', '開始預約活動', () => executeBooking(booking.id));
        }
      }
      return go(`查看 ${stopName}`, '查看行事曆', () => openModal('calendar'));
    }

    if (todayBooking && bookingMap(todayBooking) !== gameState.currentMapId) {
      const partnerName = CHARACTER_BY_ID[todayBooking.character]?.displayName ?? todayBooking.character;
      const locName = localizeMapName(bookingMap(todayBooking));
      const timeText = formatTimeHHMM((todayBooking.scheduledMinute + (gameState.inJapan ? 60 : 0)) % 1440);
      return {
        isActionable: true,
        label: `💕 前往${locName}赴約：${partnerName}（${timeText}）`,
        compactLabel: `前往赴約 · ${partnerName}`,
        onClick: () => moveToMap(bookingMap(todayBooking), [6, 5])
      };
    }

    if (canEnterSemesterClimax) {
      return {
        isActionable: true,
        label: '🎓 回顧本學期（進入結局篇章）',
        compactLabel: '進入結局篇章',
        onClick: () => checkAndTriggerEnding()
      };
    }

    if (nextEv && nextEv.day === day && nextEv.locationMapId && nextEv.locationMapId !== gameState.currentMapId) {
      return {
        isActionable: true,
        label: `前往${nextEv.locationLabel}：${nextEv.title}（${nextEv.startTimeText}）`,
        compactLabel: `前往${nextEv.locationLabel}`,
        onClick: () => moveToMap(nextEv.locationMapId!, [6, 5])
      };
    }

    if (gameState.currentMapId === 'bedroom') {
      return {
        isActionable: true,
        label: '結束今日 · 上床睡覺迎接明天',
        compactLabel: '上床睡覺',
        onClick: () => setConfirmSleep(true)
      };
    }

    return {
      isActionable: true,
      label: '放學自由時間 · 回房間休息 / 睡覺',
      compactLabel: '回房間休息',
      onClick: () => moveToMap('bedroom', [5, 5])
    };
  })();

  const missedIds = new Set([...gameState.calendar.missedEventIds, ...gameState.calendar.declinedEventIds]);
  const settledIds = new Set([...gameState.calendar.attendedEventIds, ...gameState.calendar.settledEventIds]
    .filter((id) => !missedIds.has(id)));
  const guideEvents = getEventsForDay(gameState, day)
    .filter((event) => settledIds.has(event.id) || event.id === nextEv?.id)
    .filter((event) => event.kind !== 'free_window' && event.kind !== 'notice');
  const dailySteps = guideEvents.map((event) => ({
    id: event.id,
    text: localizeEventTitle(event),
    done: settledIds.has(event.id)
  }));
  const firstDaySteps = day === 1 ? [
    { id: 'opening', text: '完成早晨對話', done: Boolean(gameState.completedScenes['common.01']) },
    { id: 'arrival', text: '完成到校對話', done: Boolean(gameState.completedScenes['common.02']) }
  ] : [];
  const steps = [...firstDaySteps, ...dailySteps.filter((event) => event.id !== 'd01.arrival')].slice(-5);

  const hasCampusGuide = activeModal === 'none' && ((Boolean(guideKey) && dismissedGuide !== guideKey) || atStop);
  const hasCampusActions = Boolean(
    hasCampusGuide && (
      atFirstLunch ||
      (atStop && stop && stop.kind !== 'free_window' && !gameState.vocab.activeQuiz) ||
      showAfterSchoolGuide ||
      (showEveningGuide && !gameState.completedScenes['melody.route.01']) ||
      (showEveningGuide && gameState.player.hsrDailyDoneDay !== day) ||
      (showEveningGuide && gameState.hsiabopedia.secretBookMinutes === 0) ||
      showMorningGuide ||
      showEveningGuide
    )
  );

  const renderCampusGuideBody = (compact = false) => {
    if (!hasCampusGuide) return null;
    const tipText = showMorningGuide
      ? '時間不會自行流逝；移動和活動才會讓時間前進。點上方按鈕會自動上完一般課，遇到劇情、午休或小考就會停下。'
      : atStop && stop?.kind === 'free_window'
      ? '午休自由時間：時間不會自行流逝，可以聊天或逛逛校園；準備好再繼續上課。'
      : atFirstLunch
      ? showFirstDayGuide
        ? '午休想怎麼安排？選一項後就會結束這次午休選擇。'
        : '午休時間，想怎麼安排？'
      : showAfterSchoolGuide
      ? '放學自由時間！可點畫面裡的同學聊天、去圖書館、看手機，或直接回房間。'
      : showEveningGuide
      ? '今晚自由安排。可以查看手機、用桌機或讀書，累了就上床睡覺。'
      : null;

    return (
      <div className={compact ? 'hud-unified-actions-wrap' : 'hud-card hud-campus-guide'} aria-label="校園日程提示">
        {tipText && <p className={compact ? 'hud-unified-tip' : undefined}>{tipText}</p>}
        {hasCampusActions && (
          <div className={compact ? 'hud-unified-actions' : 'hud-campus-actions'} data-testid={atFirstLunch ? 'day1-lunch-options' : undefined}>
            {atFirstLunch && (
              <>
                <button type="button" onClick={() => chooseFirstLunch('friends')}>和朋友吃午餐 · 40 分鐘</button>
                <button type="button" onClick={() => chooseFirstLunch('pheona')}>找 Pheona</button>
                <button type="button" onClick={() => chooseFirstLunch('rest')}>休息 · 30 分鐘</button>
              </>
            )}
            {atStop && stop && stop.kind !== 'free_window' && !gameState.vocab.activeQuiz && (
              <button type="button" className="is-subtle" onClick={() => stop.kind === 'class' ? setConfirmSkipQuiz(true) : passCampusStop(stop.id)}>
                {stop.kind === 'class' ? '略過小考' : atFirstLunch ? '繼續上課' : '略過這次活動'}
              </button>
            )}
            {showAfterSchoolGuide && gameState.currentMapId !== 'school_library' && (
              <button type="button" onClick={() => moveToMap('school_library', ENRICHED_MAPS.school_library.spawn)}>去圖書館逛逛</button>
            )}
            {showAfterSchoolGuide && (
              <button type="button" onClick={() => openModal('phone')}>打開手機</button>
            )}
            {showEveningGuide && !gameState.completedScenes['melody.route.01'] && (
              <button type="button" onClick={() => teachingPhone ? openModal('phone', { phoneApp: 'home' }) : talkToNpc('melody', 'route_next', 'phone', 'phone')}>{melodyReplied(gameState) ? '繼續和 Melody 聊天' : teachingPhone ? '打開手機回覆 Melody' : '回覆 Melody'}</button>
            )}
            {showEveningGuide && gameState.player.hsrDailyDoneDay !== day && (
              <button type="button" onClick={() => playHsrDaily()}>崩鐵每日 (15m)</button>
            )}
            {showEveningGuide && gameState.hsiabopedia.secretBookMinutes === 0 && (
              <button type="button" onClick={() => secretStudy(30)}>偷偷讀書 30m</button>
            )}
            {guideKey && dismissedGuide !== guideKey && (
              <button type="button" className="hud-guide-dismiss" onClick={() => setDismissedGuide(guideKey)}>知道了</button>
            )}
          </div>
        )}
      </div>
    );
  };

  const confirmations = <>
    <SakuraConfirmDialog open={confirmSleep} title="結束今天？" message="將睡到明天 07:00，期間的行程與今天限定的機會可能會錯過。還想安排時間的話，可以先返回。" confirmLabel="睡到明天" cancelLabel="繼續安排" onCancel={() => setConfirmSleep(false)} onConfirm={() => { setConfirmSleep(false); sleepMorning(); }} />
    <SakuraConfirmDialog open={confirmSkipQuiz} title="略過這次小考？" message="略過後不會作答，也不會產生這次小考成績；日程會繼續向前。" confirmLabel="略過小考" cancelLabel="返回" onCancel={() => setConfirmSkipQuiz(false)} onConfirm={() => { setConfirmSkipQuiz(false); if (stop) passCampusStop(stop.id); }} />
  </>;

  const TimeIcon =
    theme.clockPhase === 'night'
      ? Moon
      : theme.clockPhase === 'dusk'
      ? Sunset
      : Sun;

  const suggestionText = autoPlan.canRun
    ? localizeAutopilotSuggestion(autoPlan.label)
    : autoPlan.pauseReason ?? '已暫停等待玩家選擇';

  const renderAutopilotDetails = () => (
    <div className="hud-autopilot-popover-body">
      <div className="hud-autopilot-meta-row">
        <span className="num-tabular" title="Rizz 指數">
          <Sparkles size={12.5} className="hud-rizz-icon" /> Rizz {gameState.player.rizz}
        </span>
        <span className="num-tabular" title="手邊現金">
          <Coins size={12.5} className="hud-cash-icon" /> NT${gameState.player.cashTwd}
        </span>
        <button
          type="button"
          className="hud-mini-btn"
          title="Hsiabo 整理思緒"
          onClick={scratchHead}
        >
          整理思緒
        </button>
      </div>

      <div className="hud-autopilot-meta">
        <select
          aria-label="Autopilot 優先權"
          data-testid="autopilot-priority-select"
          value={gameState.autopilot.priority ?? 'balanced'}
          onChange={(e) => configureAutopilot({ priority: e.target.value as AutopilotPriority })}
          className="hud-select"
        >
          <option value="balanced">均衡</option>
          <option value="academic">學業</option>
          <option value="social">社交</option>
          <option value="gaming">崩鐵</option>
          <option value="vex_mun">VEX·MUN</option>
        </select>
        <span className="num-tabular">保留 {gameState.autopilot.reserveFreeMinutes ?? 120}m</span>
        {!gameState.autopilot.enabled && (
          <button type="button" className="hud-mini-btn" onClick={stepAutopilot}>
            執行建議
          </button>
        )}
      </div>

      <div className="hud-autopilot-suggestion">建議：{suggestionText}</div>

      {autoPlan.warnings.length > 0 && (
        <div data-testid="autopilot-warning" className="hud-autopilot-warning">
          ⚠ {autoPlan.warnings[0]}
        </div>
      )}
    </div>
  );

  const renderAutopilotContent = (alwaysShowDetails = false) => {
    const showDetails = alwaysShowDetails || autopilotExpanded;
    return (
      <div className="hud-autopilot-inner">
        {alwaysShowDetails && showDetails && renderAutopilotDetails()}
        <div className="hud-autopilot-row">
          <div className="hud-seg-group" role="group" aria-label="託管模式切換">
            <button
              type="button"
              className={`hud-seg-btn ${!gameState.autopilot.enabled ? 'active' : ''}`}
              onClick={() => toggleAutopilot(false)}
            >
              <Hand size={12} /> 手動
            </button>
            {(() => {
              const autopilotUnlocked = isFeatureUnlocked('autopilot', gameState, accountMeta, developerMode);
              return (
                <button
                  type="button"
                  className={`hud-seg-btn ${gameState.autopilot.enabled ? 'active' : ''} ${!autopilotUnlocked ? 'is-feature-locked' : ''}`}
                  data-testid="autopilot-start-btn"
                  onClick={() => {
                    if (!autopilotUnlocked) {
                      notifyLockedFeature('autopilot');
                      return;
                    }
                    triggerFirstUseGuideIfNeeded('autopilot');
                    toggleAutopilot(true);
                  }}
                >
                  {autopilotUnlocked ? <Bot size={12} /> : <Lock size={11} />} 託管
                </button>
              );
            })()}
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            {gameState.autopilot.enabled && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                data-testid="autopilot-stop-btn"
                onClick={() => toggleAutopilot(false)}
              >
                <Square size={11} /> 停止
              </button>
            )}
            {!alwaysShowDetails && (
              <button
                type="button"
                className="hud-icon-btn"
                data-testid="autopilot-config-toggle"
                aria-expanded={showDetails}
                aria-label={showDetails ? '收合隨身狀態與託管設定' : '展開隨身狀態與託管設定'}
                title={showDetails ? '收合隨身狀態與託管' : '展開隨身狀態、Rizz 與託管'}
                onClick={() => setAutopilotExpanded((v) => !v)}
              >
                {showDetails ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ==================== MOBILE PORTRAIT / LANDSCAPE HUD SHELL ====================
  if (viewport.isMobile) {
    return (
      <>
        {confirmations}
        <div className={`hud-mobile-top ${viewport.isMobileLandscape ? 'is-landscape' : 'is-portrait'}`}>
          <div className="hud-mobile-primary-row">
            <div className="hud-card hud-mobile-time-loc">
              <TimeIcon size={14} className="hud-time-icon" />
              <strong className="num-tabular hud-time-strong">{clock.timeText}</strong>
              <span className="hud-divider" aria-hidden="true" />
              <span className="hud-location-inline" data-testid="hud-location-pill">
                <MapPin size={13} className="hud-pin-icon" />
                <span className="hud-loc-text">{locationLabel}</span>
              </span>
            </div>

            <div className="hud-card hud-mobile-energy" data-testid="hud-status-pill" title="體力 Energy">
              <Zap size={13} className="hud-energy-icon" />
              <SakuraMeter value={gameState.player.energy} label="體力 Energy" compact />
            </div>

            {viewport.isMobileLandscape && objectiveCta && (
              <button
                type="button"
                className={`hud-card hud-mobile-next-inline ${objectiveCta.isActionable ? 'hud-objective-cta' : ''} ${nextEv?.isUrgent ? 'is-urgent' : ''}`}
                data-testid="hud-next-event"
                onClick={objectiveCta.onClick}
              >
                {objectiveCta.isActionable ? <ArrowRight size={13} /> : <CalendarClock size={13} />}
                <span className="hud-next-truncate">{objectiveCta.compactLabel}</span>
              </button>
            )}

            <button
              type="button"
              className="hud-card hud-mobile-more-btn"
              data-testid="mobile-hud-drawer-toggle"
              aria-expanded={mobileDrawerOpen}
              aria-label="展開狀態與自動託管選單"
              onClick={() => setMobileDrawerOpen((v) => !v)}
            >
              {gameState.autopilot.enabled && <span className="hud-status-dot is-auto" aria-hidden="true" />}
              {mobileDrawerOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>

          {gameState.completedScenes['common.02'] && day <= 35 && !gameState.flags['semester_climax_resolved'] && <div className="day1-semester-goal is-mobile">本學期：認識彼此，尋找屬於你的關係</div>}

          {!viewport.isMobileLandscape && objectiveCta && (
            <button
              type="button"
              className={`hud-card hud-mobile-next-bar ${objectiveCta.isActionable ? 'hud-objective-cta' : ''} ${nextEv?.isUrgent ? 'is-urgent' : ''}`}
              data-testid="hud-next-event"
              onClick={objectiveCta.onClick}
            >
              {objectiveCta.isActionable ? <ArrowRight size={13} /> : <CalendarClock size={13} />}
              <span className="hud-next-truncate">{objectiveCta.label}</span>
              {gameState.academicReview.warningIssuedDay !== null && (
                <span className="hud-urgent-tag">學業預警</span>
              )}
            </button>
          )}

          {steps.length > 0 && (
            <ol className="hud-guide-steps" aria-label="今日任務">
              {steps.map((step, index) => (
                <li key={step.id} className={step.done ? 'is-done' : ''} style={{ animationDelay: `${index * 100}ms` }}>
                  <span aria-hidden="true">{step.done ? '☑' : '☐'}</span>
                  <span className="hud-guide-step-text">{step.text}</span>
                </li>
              ))}
            </ol>
          )}
          {renderCampusGuideBody(false)}

          {mobileDrawerOpen && (
            <div className="hud-card hud-mobile-drawer" data-testid="mobile-hud-drawer">
              <div className="hud-mobile-drawer-stats">
                <span>
                  <strong>Day {day}</strong> · {clock.dateText} · {clock.parts.phaseLabelZh}
                </span>
                <div className="hud-mobile-drawer-nums num-tabular">
                  <span>
                    <Sparkles size={13} /> Rizz {gameState.player.rizz}
                  </span>
                  <span>
                    <Coins size={13} /> NT${gameState.player.cashTwd}
                  </span>
                  <button type="button" className="hud-mini-btn" onClick={scratchHead}>
                    整理思緒
                  </button>
                </div>
              </div>
              {showAutopilotDock && renderAutopilotContent(true)}
            </div>
          )}
        </div>

        <div className="hud-mobile-bottom-right">
          {availableMixedScenes.length > 0 && activeModal === 'none' && (
            <button
              type="button"
              className="btn btn-sky btn-sm hud-touch-cta"
              data-testid="hud-mixed-event-btn"
              onClick={() => startMixedCampusScene(availableMixedScenes[0].id)}
            >
              {availableMixedScenes[0].title}
            </button>
          )}
        </div>
      </>
    );
  }

  // ==================== UNIFIED DESKTOP HUD CARD (STEP 1) ====================
  return (
    <>
      {confirmations}
      <div className="hud-top-bar">
        <div className="hud-unified-card" data-testid="hud-unified-card">
          {/* Row 1: Compact status bar */}
          <div className="hud-unified-meta">
            <span className="hud-time-cluster">
              <TimeIcon size={14} className="hud-time-icon" />
              <strong className="num-tabular hud-time-strong">{clock.timeText}</strong>
            </span>
            <span className="hud-unified-sub num-tabular">
              Day {day} · {clock.dateText}
            </span>
            <span className="hud-unified-dot" aria-hidden="true">·</span>
            <span className="hud-location-cluster" data-testid="hud-location-pill">
              <MapPin size={12.5} className="hud-pin-icon" />
              <strong>{locationLabel}</strong>
              {developerMode && showWorldDebug && (
                <span className="hud-debug-coord">
                  ({gameState.playerCell[0]},{gameState.playerCell[1]})
                </span>
              )}
            </span>
            <span className="hud-unified-dot" aria-hidden="true">·</span>
            <span className="hud-unified-energy num-tabular" data-testid="hud-status-pill" title="體力 Energy">
              <Zap size={12.5} className="hud-energy-icon" />
              <span>{gameState.player.energy}</span>
            </span>
          </div>

          {gameState.completedScenes['common.02'] && day <= 35 && !gameState.flags['semester_climax_resolved'] && <div className="day1-semester-goal">本學期：認識彼此，尋找屬於你的關係</div>}

          {/* Row 2: Highlighted primary objective CTA */}
          {objectiveCta && <div className="hud-unified-cta-row">
            <button
              type="button"
              className={`hud-unified-cta ${nextEv?.isUrgent ? 'is-urgent' : ''}`}
              data-testid="hud-next-event"
              onClick={objectiveCta.onClick}
            >
              {objectiveCta.isActionable ? (
                <ArrowRight size={14} className="hud-cta-arrow" />
              ) : (
                <CalendarClock size={13} className="hud-next-icon" />
              )}
              <span>{objectiveCta.label}</span>
            </button>

            {gameState.academicReview.warningIssuedDay !== null && (
              <span className="hud-unified-warning">學業預警</span>
            )}
          </div>}

          {/* Row 2.5: Always-visible Day 1 guidance & stop action strip */}
          {hasCampusGuide && (
            <div className="hud-unified-section">
              {renderCampusGuideBody(true)}
            </div>
          )}

          {/* Row 3: Collapsible daily schedule checklist */}
          {steps.length > 0 && (
            <div className="hud-unified-section">
              <button
                type="button"
                className="hud-unified-toggle"
                aria-expanded={scheduleOpen}
                onClick={() => setScheduleOpen((v) => !v)}
              >
                <span>最近行程</span>
                {scheduleOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>

              {scheduleOpen && (
                <div className="hud-unified-collapse">
                  <ol className="hud-unified-steps" aria-label="今日任務">
                    {steps.map((step) => (
                      <li key={step.id} className={step.done ? 'is-done' : ''}>
                        <span aria-hidden="true" className="hud-unified-check">
                          {step.done ? '✓' : ''}
                        </span>
                        <span className="hud-unified-step-text">{step.text}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Left: Hidden on Day 1 to keep opening screen clean */}
      {showAutopilotDock && (
        <div className="hud-bottom-left">
          {autopilotExpanded && (
            <div className="hud-card hud-autopilot-popover">
              {renderAutopilotDetails()}
            </div>
          )}
          <div className="hud-card hud-autopilot-card">{renderAutopilotContent()}</div>
        </div>
      )}

      {/* Bottom Right: Co-Present Mixed Event only */}
      <div className="hud-bottom-right">
        {availableMixedScenes.length > 0 && activeModal === 'none' && (
          <button
            type="button"
            className="btn btn-sky btn-sm"
            data-testid="hud-mixed-event-btn"
            onClick={() => startMixedCampusScene(availableMixedScenes[0].id)}
          >
            群體事件：{availableMixedScenes[0].title} (10m)
          </button>
        )}
      </div>
    </>
  );
}
