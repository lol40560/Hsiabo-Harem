import { useEffect, useState } from 'react';
import { getCampusSchedule, getDayIndex } from '@hsiabo/game-core';
import { useGameStore } from '../../store/useGameStore';
import './day-one-tutorial.css';

type TutorialHint = {
  step: string;
  title: string;
  body: string;
  target: HTMLElement;
  rect: DOMRect;
  optional?: 'character_seen' | 'phone_later';
};

function visible(selector: string): HTMLElement | null {
  return Array.from(document.querySelectorAll<HTMLElement>(selector)).find((element) =>
    element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden'
  ) ?? null;
}

export function DayOneTutorial() {
  const gameState = useGameStore((s) => s.gameState);
  const activeModal = useGameStore((s) => s.activeModal);
  const activeFeatureGuide = useGameStore((s) => s.activeFeatureGuide);
  const pendingIntroCharacterId = useGameStore((s) => s.pendingIntroCharacterId);
  const confirmDialog = useGameStore((s) => s.confirmDialog);
  const setFlag = useGameStore((s) => s.setDayOneTutorialFlag);
  const [hint, setHint] = useState<TutorialHint | null>(null);

  useEffect(() => {
    if (!gameState || getDayIndex(gameState.virtualMinute) !== 1 ||
      gameState.flags['day1_tutorial_enabled'] !== true || gameState.flags['day1_tutorial_skipped'] ||
      gameState.activeScene || activeFeatureGuide || pendingIntroCharacterId || confirmDialog) {
      setHint(null);
      return;
    }

    const refresh = () => {
      let next: Omit<TutorialHint, 'target' | 'rect'> & { selector: string } | null = null;
      const campus = getCampusSchedule(gameState);
      const atLunch = campus.stop?.id === 'd01.lunch' && gameState.virtualMinute >= campus.stop.absStartMinute;
      const atHomeEvening = gameState.currentMapId === 'bedroom' && Boolean(gameState.completedScenes['common.09']);
      const phoneDone = Boolean(gameState.completedScenes['melody.route.01'] || gameState.flags['day1_tutorial_phone_later']);
      if (document.querySelector('[data-testid="sakura-confirm-dialog"]')) next = null;
      else if (activeModal === 'none' && !gameState.completedScenes['common.02']) {
        next = { step: 'depart', selector: '[data-testid="hud-next-event"]', title: '先出門吧', body: '點亮起的按鈕前往學校。這裡會提示並帶你完成下一個行程。' };
      } else if (activeModal === 'none' && gameState.completedScenes['common.02'] && gameState.academicReview.attendanceTotalThisWeek === 0) {
        next = { step: 'class', selector: '[data-testid="hud-next-event"]', title: '接下來要上課', body: '點這裡推進日程，一般課程會自動上完，遇到劇情或選擇就會停下。時間不會自己流逝。' };
      } else if (activeModal === 'none' && atLunch) {
        next = { step: 'lunch', selector: '[data-testid="day1-lunch-options"]', title: '午休由你決定', body: '選一個安排，或繼續上課。這次選擇沒有唯一正解。' };
      } else if (activeModal === 'none' && !atHomeEvening && !gameState.flags['day1_tutorial_character_seen'] && gameState.virtualMinute >= 720 && visible('[data-testid^="scene-char-"]')) {
        next = { step: 'character', selector: '[data-testid^="scene-char-"]', title: '認識身邊的人', body: '例如點亮起的同學，就能查看互動選項；也可以選其他人，或稍後再聊。', optional: 'character_seen' };
      } else if (atHomeEvening && !phoneDone && activeModal === 'none') {
        next = { step: 'phone', selector: '[data-testid="rail-btn-phone"]', title: '看看 Melody 的訊息', body: '打開手機，試著回覆早上的訊息。之後也可以用手機聯絡其他朋友。', optional: 'phone_later' };
      } else if (atHomeEvening && !phoneDone && activeModal === 'phone') {
        const phone = visible('[data-testid="phone-os"]');
        const app = phone?.dataset.activeApp;
        if (app === 'home') next = { step: 'phone-app', selector: '[data-testid="phone-app-messages"]', title: '打開訊息', body: '點「訊息」進入收件匣。', optional: 'phone_later' };
        else if (app === 'messages' && visible('[data-testid="messages-inbox"]') && visible('[data-testid="msg-thread-dm_melody"]')) next = { step: 'phone-thread', selector: '[data-testid="msg-thread-dm_melody"]', title: '找到 Melody', body: '點 Melody 的對話，看看她說了什麼。', optional: 'phone_later' };
        else if (app === 'messages' && visible('[data-testid="messages-inbox"]')) next = { step: 'phone-filter', selector: '[data-testid="msg-filter-all"]', title: '查看所有訊息', body: '點「全部」找到 Melody 的對話。', optional: 'phone_later' };
        else if (app === 'messages' && visible('[data-testid="msg-story-melody"]')) next = { step: 'phone-reply', selector: '[data-testid="msg-story-melody"]', title: '回覆訊息', body: '點這裡開始和 Melody 的對話。手機和校園筆電的訊息會同步。', optional: 'phone_later' };
        else if (app === 'messages') next = { step: 'phone-inbox', selector: '[data-testid="msg-back-inbox-btn"]', title: '回到收件匣', body: '先回收件匣，就能選擇 Melody。', optional: 'phone_later' };
        else next = { step: 'phone-back', selector: '[data-testid="phone-back-home-btn"]', title: '回到手機首頁', body: '返回首頁後，打開「訊息」。', optional: 'phone_later' };
      } else if (atHomeEvening && gameState.completedScenes['melody.route.01'] && activeModal === 'phone') {
        next = { step: 'phone-close', selector: '[data-testid="phone-os"] [aria-label="收起手機"]', title: '回到房間', body: '訊息已回覆。點這裡收起手機，繼續安排晚上的時間。' };
      } else if (atHomeEvening && phoneDone && activeModal === 'none') {
        next = { step: 'sleep', selector: '[data-testid="hud-next-event"]', title: '準備結束今天', body: '想休息時點這裡，可預覽並確認睡到明天。你也可以先自由安排時間。' };
      }
      const target = next ? visible(next.selector) : null;
      const rect = target?.getBoundingClientRect();
      if (!next || !target || !rect || rect.width === 0 || rect.height === 0) {
        setHint(null);
        return;
      }
      const { selector: _selector, ...copy } = next;
      void _selector;
      setHint((old) => old && old.step === copy.step && old.target === target &&
        Math.abs(old.rect.x - rect.x) < 1 && Math.abs(old.rect.y - rect.y) < 1 &&
        Math.abs(old.rect.width - rect.width) < 1 && Math.abs(old.rect.height - rect.height) < 1
        ? old : { ...copy, target, rect });
    };
    refresh();
    const observer = new MutationObserver(refresh);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', refresh);
    window.addEventListener('scroll', refresh, true);
    return () => { observer.disconnect(); window.removeEventListener('resize', refresh); window.removeEventListener('scroll', refresh, true); };
  }, [gameState, activeModal, activeFeatureGuide, pendingIntroCharacterId, confirmDialog]);

  if (!hint) return null;
  const width = Math.min(300, window.innerWidth - 24);
  const left = Math.max(12, Math.min(window.innerWidth - width - 12, hint.rect.left));
  const below = hint.rect.bottom + 10;
  const top = below + 175 < window.innerHeight ? below : Math.max(8, hint.rect.top - 175);

  return <>
    <div className="day1-tutorial-ring" aria-hidden="true" style={{ left: hint.rect.left - 4, top: hint.rect.top - 4, width: hint.rect.width + 8, height: hint.rect.height + 8 }} />
    <aside className="day1-tutorial-card" data-testid={`day1-tutorial-${hint.step}`} aria-live="polite" style={{ left, top, width }}>
      <strong>{hint.title}</strong>
      <p>{hint.body}</p>
      <div className="day1-tutorial-actions">
        {hint.optional && <button type="button" onClick={() => setFlag(hint.optional!, true)}>稍後再說</button>}
        <button type="button" onClick={() => setFlag('skipped', true)}>略過新手教學</button>
      </div>
    </aside>
  </>;
}
