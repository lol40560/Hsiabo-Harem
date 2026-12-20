import { bookingMap } from '@hsiabo/game-core';
import { useState } from 'react';
import { CHARACTER_BY_ID, CORE_ROMANCE_CANDIDATES, GAMEPLAY_CONFIG, type CharacterId } from '@hsiabo/content';
import {
  computeNormalizedStage,
  evaluateConditions,
  getAvailableCoPresentCampusScenes,
  getAvailableOptionalArcChapters,
  getCharacterStoryStatus,
  getDayIndex,
  getEventsForDay,
  getNextWakeMinute,
  getNpcSchedules,
  previewAction,
  selectNgPlusScene
} from '@hsiabo/game-core';
import { Lock } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { ActionPreviewCard } from '../components/ActionPreviewCard';
import { AssetImage } from '../components/AssetImage';
import { isFeatureUnlocked, type FeatureId } from '../featureGates';
import { localizeEventTitle, localizeRelationshipStage } from '../hudLocalization';
import './stage-interaction.css';

export function InteractionModal() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const developerMode = useGameStore((s) => s.developerMode);
  const target = useGameStore((s) => s.interactionTarget);
  const notifyLockedFeature = useGameStore((s) => s.notifyLockedFeature);
  const triggerFirstUseGuideIfNeeded = useGameStore((s) => s.triggerFirstUseGuideIfNeeded);
  const closeModal = useGameStore((s) => s.closeModal);
  const openModal = useGameStore((s) => s.openModal);
  const talkToNpc = useGameStore((s) => s.talkToNpc);
  const startOptionalArcChapter = useGameStore((s) => s.startOptionalArcChapter);
  const startMixedCampusScene = useGameStore((s) => s.startMixedCampusScene);
  const startNgPlusScene = useGameStore((s) => s.startNgPlusScene);
  const secretStudy = useGameStore((s) => s.secretStudy);
  const sleepMorning = useGameStore((s) => s.sleepMorning);
  const eatMeal = useGameStore((s) => s.eatMeal);
  const restNap = useGameStore((s) => s.restNap);
  const waitTime = useGameStore((s) => s.waitTime);
  const attendClass = useGameStore((s) => s.attendClass);
  const executeBooking = useGameStore((s) => s.executeBooking);
  const planOrDepartJapan = useGameStore((s) => s.planOrDepartJapan);
  const performMun = useGameStore((s) => s.performMun);

  const [pendingPreview, setPendingPreview] = useState<30 | 60 | null>(null);

  if (!gameState || !target) return null;
  const day = getDayIndex(gameState.virtualMinute);
  const isUnlocked = (featureId: FeatureId) =>
    isFeatureUnlocked(featureId, gameState, accountMeta, developerMode);
  const runGuarded = (featureId: FeatureId, action: () => void) => {
    if (!isUnlocked(featureId)) {
      notifyLockedFeature(featureId);
      return;
    }
    triggerFirstUseGuideIfNeeded(featureId);
    action();
  };

  if (target.kind === 'npc') {
    const npcInfo = getNpcSchedules(gameState).find((n) => n.characterId === target.id);
    const displayName = npcInfo?.displayName ?? target.label;
    const isCore = (CORE_ROMANCE_CANDIDATES as readonly string[]).includes(target.id);
    const charId = target.id as CharacterId;
    const rel = isCore ? gameState.relationships[charId] : null;
    const stage = isCore ? computeNormalizedStage(charId, gameState) : null;
    const todayBooking = gameState.bookings.find(
      (b) => b.confirmed && b.character === charId && b.scheduledDay === day
    );
    const availableArcs = isCore
      ? getAvailableOptionalArcChapters(gameState, charId, 'in_person')
      : [];
    const availableMixed = getAvailableCoPresentCampusScenes(gameState).filter((sc) =>
      sc.nodes.some((n) => n.type === 'line' && n.speaker === target.id)
    );
    const ngPlusScene = isCore
      ? selectNgPlusScene(gameState, { characterId: charId, contextMode: 'in_person' })
      : null;

    // Auto-select the single best narrative conversation action for core heroines
    const storyStatus = isCore
      ? getCharacterStoryStatus(gameState, charId, evaluateConditions, 'in_person')
      : null;
    const smartTalkAction = storyStatus
      ? {
          kind: storyStatus.actionKind,
          label: storyStatus.buttonLabel
        }
      : null;

    return (
      <div className="stage-interaction" data-testid="interaction-npc-modal">
        <div className="stage-interaction-speaker">
          {CHARACTER_BY_ID[target.id]?.hasPortrait && (
            <AssetImage
              logicalKey={`characters/${target.id}/vn/neutral.png`}
              alt=""
              className="stage-interaction-portrait"
            />
          )}
          <div>
            <h3>{displayName}</h3>
            {npcInfo?.activityLabel && <p className="character-mood">♪ {npcInfo.activityLabel}</p>}
            {storyStatus?.hint && (
              <p
                className="character-mood"
                style={{
                  fontSize: 12,
                  color: storyStatus.hasNewStory ? '#9A4864' : undefined,
                  fontWeight: storyStatus.hasNewStory ? 600 : undefined
                }}
              >
                {storyStatus.hasNewStory ? '★ ' : '提示：'}{storyStatus.hint}
              </p>
            )}
            {rel && stage && (
              <details className="stage-interaction-bond">
                <summary>{localizeRelationshipStage(stage)} · 關係詳情</summary>
                <p>熟悉 {rel.familiarity} · 信任 {rel.trust} · 好感 {rel.affection}</p>
              </details>
            )}
          </div>
        </div>

        {isCore && smartTalkAction ? (
          <div className="stage-interaction-actions">
            <button
              type="button"
              className="stage-interaction-main"
              data-testid="npc-smart-talk-btn"
              onClick={() => {
                closeModal();
                talkToNpc(charId, smartTalkAction.kind);
              }}
            >
              {smartTalkAction.label}
            </button>
            {rel?.pendingGiftStage && (
              <button type="button" className="stage-interaction-main" onClick={() => talkToNpc(charId, 'claim_gift')}>
                收下紀念品
              </button>
            )}
            {todayBooking && (
              <button type="button" className="stage-interaction-main" onClick={() => executeBooking(todayBooking.id)}>
                前往約會
              </button>
            )}
            <button
              type="button"
              className={!isUnlocked('outings') ? 'is-feature-locked' : undefined}
              onClick={() => runGuarded('outings', () => openModal('phone', { phoneApp: 'contacts' }))}
            >
              {!isUnlocked('outings') && <Lock size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />}
              約定改天出遊
            </button>
            {availableArcs.map((arcInfo) => (
              <button
                key={arcInfo.nextScene.id}
                type="button"
                onClick={() => {
                  closeModal();
                  startOptionalArcChapter(arcInfo.nextScene.id, { contextMode: 'in_person' });
                }}
              >
                支線：{arcInfo.arc.title} ({arcInfo.chapterNumber}/{arcInfo.totalChapters})
              </button>
            ))}
            {availableMixed.length > 0 && (
              <button
                type="button"

                onClick={() => {
                  closeModal();
                  startMixedCampusScene(availableMixed[0].id);
                }}
              >
                同場多人事件：{availableMixed[0].title}
              </button>
            )}
            {ngPlusScene && (
              <button
                type="button"

                onClick={() => {
                  closeModal();
                  startNgPlusScene({ characterId: charId, contextMode: 'in_person' });
                }}
              >
                NG+ 對話：{ngPlusScene.title}
              </button>
            )}
          </div>
        ) : (
          <div className="stage-interaction-actions">
            <button type="button" className="stage-interaction-main" onClick={() => talkToNpc(target.id, 'generic_chat')}>
              打招呼　5 分鐘
            </button>
            <button
              type="button"
              className={!isUnlocked('qvb_meme') ? 'is-feature-locked' : undefined}
              onClick={() => runGuarded('qvb_meme', () => talkToNpc(target.id, 'qvb_meme'))}
            >
              {!isUnlocked('qvb_meme') && <Lock size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />}
              突然喊 QVB　5 分鐘
            </button>
            {availableMixed.length > 0 && (
              <button
                type="button"

                onClick={() => {
                  closeModal();
                  startMixedCampusScene(availableMixed[0].id);
                }}
              >
                多人校園互動：{availableMixed[0].title}
              </button>
            )}
          </div>
        )}
        <button type="button" className="stage-interaction-leave" onClick={closeModal}>離開</button>
      </div>
    );
  }

  // Prop interaction
  const iType = target.interactionType;
  const todayClasses = getEventsForDay(gameState, day).filter(
    (e) =>
      e.kind === 'class' &&
      !gameState.calendar.attendedEventIds.includes(e.id) &&
      !gameState.calendar.missedEventIds.includes(e.id) &&
      gameState.virtualMinute < e.absEndMinute
  );
  const todayOutings = gameState.bookings.filter(
    (b) => b.confirmed && b.scheduledDay === day && bookingMap(b) === gameState.currentMapId
  );

  return (
    <div className="stage-interaction-prop" data-testid="interaction-prop-modal">
      <h3>{target.label}</h3>

      {iType === 'sleep' && (() => {
        const sleepDurationMin = getNextWakeMinute(gameState.virtualMinute) - gameState.virtualMinute;
        const rawRecovered = Math.round((sleepDurationMin / 60) * GAMEPLAY_CONFIG.player.sleepRecoveryPerHour);
        const cappedRecovered = Math.max(
          0,
          Math.min(GAMEPLAY_CONFIG.player.energyMax - gameState.player.energy, rawRecovered)
        );
        return (
          <>
            <p style={{ margin: 0, fontSize: 13 }}>睡到早上 07:00，期間的行程與今天限定的機會可能會錯過。今晚可能做夢。</p>
            <ActionPreviewCard
              preview={previewAction(gameState, {
                actionType: 'sleep',
                label: '睡到 07:00',
                durationMinutes: sleepDurationMin,
                energyDelta: cappedRecovered,
                ignoreEnergyBlock: true
              })}
              confirmLabel="確認就寢"
              onConfirm={sleepMorning}
              onCancel={closeModal}
            />
          </>
        );
      })()}

      {iType === 'book' && (
        <div className="stage-prop-book">
          <div className="stage-prop-options">
            <button type="button" aria-pressed={pendingPreview === 60} onClick={() => setPendingPreview(60)}>
              讀書　60 分鐘
            </button>
            <button type="button" aria-pressed={pendingPreview === 30} onClick={() => setPendingPreview(30)}>
              快速看書　30 分鐘
            </button>
            <button
              type="button"
              className={!isUnlocked('annotation') ? 'is-feature-locked' : undefined}
              onClick={() => runGuarded('annotation', () => openModal('annotation'))}
            >
              {!isUnlocked('annotation') && <Lock size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />}
              開啟 Annotation 作業
            </button>
          </div>
          {pendingPreview !== null && (
            <ActionPreviewCard
              preview={previewAction(gameState, {
                actionType: 'book',
                label: '讀書',
                durationMinutes: pendingPreview,
                energyDelta: -Math.round(GAMEPLAY_CONFIG.actions.book.energyCost * pendingPreview / 60)
              })}
              onConfirm={() => {
                secretStudy(pendingPreview);
                setPendingPreview(null);
              }}
              onCancel={() => setPendingPreview(null)}
            />
          )}
        </div>
      )}

      {iType === 'hsr' && (
        <div className="stage-prop-options">
          <button type="button" className="stage-prop-main" onClick={() => openModal('computer', { computerApp: 'hsr' })}>
            開啟房間桌機 (SakuraDesk OS)
          </button>
          <button type="button" onClick={() => openModal('hsr')}>
            直接啟動《崩鐵》
          </button>
        </div>
      )}

      {iType === 'memories' && (
        <button type="button" className="stage-prop-main" onClick={() => openModal('items')}>
          檢視 20 格記憶展示架與收藏品
        </button>
      )}

      {iType === 'class' && (
        <div className="stage-prop-options">
          {todayClasses.length === 0 ? (
            <div style={{ fontSize: 13 }}>目前沒有待上的課程。</div>
          ) : (
            todayClasses.slice(0, 3).map((ev) => {
              const gap = ev.absStartMinute - 15 - gameState.virtualMinute;
              const ready = gap <= 0;
              return (
                <div key={ev.id} className="stage-prop-class">
                  <span>
                    {localizeEventTitle(ev)} ({ev.durationMinutes}m)
                  </span>
                  <button
                    type="button"
                    className="stage-prop-main"
                    onClick={() => {
                      if (gap > 0) {
                        waitTime(gap);
                      }
                      attendClass(ev.id);
                      closeModal();
                    }}
                  >
                    {ready ? '去上這堂課' : '等待並上課'}
                  </button>
                </div>
              );
            })
          )}
          <div className="stage-prop-options">
            <button
              type="button"
              className={!isUnlocked('rizz') ? 'is-feature-locked' : undefined}
              onClick={() => runGuarded('rizz', () => openModal('rizz'))}
            >
              {!isUnlocked('rizz') && <Lock size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />}
              Rizz 課堂觀察練習
            </button>
            <button
              type="button"
              className={!isUnlocked('vocab') ? 'is-feature-locked' : undefined}
              onClick={() => runGuarded('vocab', () => openModal('vocab'))}
            >
              {!isUnlocked('vocab') && <Lock size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />}
              單字隨堂測驗 / 練習
            </button>
            <button
              type="button"
              className={!isUnlocked('computer') ? 'is-feature-locked' : undefined}
              onClick={() => runGuarded('computer', () => openModal('computer', { computerApp: 'messages' }))}
            >
              {!isUnlocked('computer') && <Lock size={13} style={{ marginRight: 5, verticalAlign: 'middle' }} />}
              打開校用筆電 (CampusBook)
            </button>
          </div>
        </div>
      )}

      {iType === 'rizz' && (
        <button type="button" className="stage-prop-main" onClick={() => openModal('rizz')}>
          開始 Rizz 觀察挑戰　30 秒
        </button>
      )}

      {iType === 'vocab' && (
        <button type="button" className="stage-prop-main" onClick={() => openModal('vocab')}>
          打開英文單字測驗 / 練習
        </button>
      )}

      {iType === 'annotation' && (
        <div className="stage-prop-options">
          <button type="button" className="stage-prop-main" onClick={() => openModal('annotation')}>
            開啟 Annotation 文學標註工作區
          </button>
          <button type="button" onClick={() => openModal('computer', { computerApp: 'annotation' })}>
            於個人電腦編輯
          </button>
        </div>
      )}

      {(iType === 'vex_prep' || iType === 'vex_match') && (
        <button type="button" className="stage-prop-main" onClick={() => openModal('vex')}>
          進入 VEX 訓練與競技場控制台
        </button>
      )}

      {(iType === 'mun_prep' || iType === 'mun_session') && (
        <div className="stage-prop-options">
          <button type="button" className="stage-prop-main" onClick={() => openModal('computer', { computerApp: 'docs' })}>
            開啟 MUN 文件與備賽工作區
          </button>
          <button type="button" onClick={() => openModal('phone', { phoneApp: 'mun' })}>
            手機端 MUN 議程
          </button>
          {gameState.munState.registered && day >= 20 && (
            <button type="button" onClick={() => performMun(day === 20 ? 'attend_day1' : 'attend_day2')}>
              立即出席 Day {day} MUN 議程
            </button>
          )}
        </div>
      )}

      {iType === 'meal' && (
        <ActionPreviewCard
          preview={previewAction(gameState, {
            actionType: 'meal',
            label: '享用熱食餐點',
            durationMinutes: GAMEPLAY_CONFIG.actions.meal.minutes,
            energyDelta: Math.min(GAMEPLAY_CONFIG.player.energyMax - gameState.player.energy, -GAMEPLAY_CONFIG.actions.meal.energyCost),
            cashCostTwd: 120,
            ignoreEnergyBlock: true
          })}
          confirmLabel="確認用餐"
          onConfirm={() => { eatMeal(120); closeModal(); }}
          onCancel={closeModal}
        />
      )}

      {iType === 'rest' && (
        <ActionPreviewCard
          preview={previewAction(gameState, {
            actionType: 'rest',
            label: '免費休息恢復體力',
            durationMinutes: GAMEPLAY_CONFIG.actions.rest.minutes,
            energyDelta: Math.min(GAMEPLAY_CONFIG.player.energyMax - gameState.player.energy, -GAMEPLAY_CONFIG.actions.rest.energyCost),
            ignoreEnergyBlock: true
          })}
          confirmLabel="開始休息"
          onConfirm={() => { restNap(); closeModal(); }}
          onCancel={closeModal}
        />
      )}

      {iType === 'outing_spot' && (
        <div className="stage-prop-options">
          {todayOutings.length === 0 ? (
            <div style={{ fontSize: 13 }}>此地點今日無已確認的約會預約，請先透過手機聯絡人預約。</div>
          ) : (
            todayOutings.map((b) => (
              <button key={b.id} type="button" className="stage-prop-main" onClick={() => executeBooking(b.id)}>
                赴約：與 {CHARACTER_BY_ID[b.character].displayName} ({b.durationMinutes}m / NT${b.costTwd})
              </button>
            ))
          )}
        </div>
      )}

      {iType === 'japan_depart' && (
        <div className="stage-prop-options">
          <button type="button" onClick={() => planOrDepartJapan('approve_plan')}>
            家人審核與安排五日預算 (NT$20,000)
          </button>
          <button
            type="button"
            className="stage-prop-main"
            disabled={!gameState.japanPlanApproved}
            onClick={() => planOrDepartJapan('depart')}
          >
            搭機出發前往日本！(5日)
          </button>
        </div>
      )}
    </div>
  );
}
