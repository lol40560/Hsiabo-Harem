import { useState } from 'react';
import { CHARACTER_BY_ID, CORE_ROMANCE_CANDIDATES, GAMEPLAY_CONFIG, type CharacterId } from '@hsiabo/content';
import {
  computeNormalizedStage,
  getAvailableCoPresentCampusScenes,
  getAvailableOptionalArcChapters,
  getDayIndex,
  getEventsForDay,
  getNextWakeMinute,
  getNpcSchedules,
  previewAction,
  selectNgPlusScene
} from '@hsiabo/game-core';
import { useGameStore } from '../../store/useGameStore';
import { ActionPreviewCard } from '../components/ActionPreviewCard';
import { AssetImage } from '../components/AssetImage';
import { localizeEventTitle } from '../hudLocalization';

export function InteractionModal() {
  const gameState = useGameStore((s) => s.gameState);
  const target = useGameStore((s) => s.interactionTarget);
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
  const attendClass = useGameStore((s) => s.attendClass);
  const executeBooking = useGameStore((s) => s.executeBooking);
  const planOrDepartJapan = useGameStore((s) => s.planOrDepartJapan);
  const performMun = useGameStore((s) => s.performMun);

  const [pendingPreview, setPendingPreview] = useState<'sleep' | 'book60' | 'meal' | null>(null);

  if (!gameState || !target) return null;
  const day = getDayIndex(gameState.virtualMinute);

  if (target.kind === 'npc') {
    const npcInfo = getNpcSchedules(gameState).find((n) => n.characterId === target.id);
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

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="interaction-npc-modal">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {CHARACTER_BY_ID[target.id]?.hasPortrait && (
            <AssetImage
              logicalKey={`characters/${target.id}/vn/neutral.png`}
              alt={target.label}
              style={{ width: 72, height: 108, objectFit: 'contain' }}
            />
          )}
          <div>
            <h3 style={{ margin: 0 }}>{npcInfo?.displayName ?? target.label}</h3>
            <div style={{ fontSize: 12, color: '#cfc8de', marginTop: 2 }}>
              狀態：{npcInfo?.activityLabel ?? '校園內'}
            </div>
            {rel && stage && (
              <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                <span className="badge">階段：{stage}</span>
                <span className="badge">熟悉 {rel.familiarity}</span>
                <span className="badge">信任 {rel.trust}</span>
                <span className="badge">好感 {rel.affection}</span>
              </div>
            )}
          </div>
        </div>

        {isCore ? (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => { closeModal(); talkToNpc(charId, 'stage_chat'); }}>
              階段日常對話 (5m)
            </button>
            <button type="button" className="btn btn-sky btn-sm" onClick={() => { closeModal(); talkToNpc(charId, 'route_next'); }}>
              推進角色章節 (5m)
            </button>
            {gameState.completedScenes[`${charId}.route.07`] && !gameState.flags[`${charId}.outcome`] && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => { closeModal(); talkToNpc(charId, 'route_finale'); }}>
                ✨ 路線最終抉擇 (route.08)
              </button>
            )}
            <button type="button" className="btn btn-sm" onClick={() => talkToNpc(charId, 'generic_chat')}>
              輕鬆閒聊 (5m)
            </button>
            {rel?.pendingGiftStage && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => talkToNpc(charId, 'claim_gift')}>
                🎁 收下 {rel.pendingGiftStage} 紀念品
              </button>
            )}
            {todayBooking && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => executeBooking(todayBooking.id)}>
                立即前往預約約會 ({todayBooking.location})
              </button>
            )}
            <button type="button" className="btn btn-sm" onClick={() => openModal('phone', { phoneApp: 'contacts' })}>
              約定改天出遊
            </button>
            {availableArcs.map((arcInfo) => (
              <button
                key={arcInfo.nextScene.id}
                type="button"
                className="btn btn-sm badge-sakura"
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
                className="btn btn-sky btn-sm"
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
                className="btn btn-sm"
                onClick={() => {
                  closeModal();
                  startNgPlusScene({ characterId: charId, contextMode: 'in_person' });
                }}
              >
                ✨ NG+ 對話：{ngPlusScene.title}
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => talkToNpc(target.id, 'generic_chat')}>
              跟兄弟打招呼 (5m)
            </button>
            <button type="button" className="btn btn-sm" onClick={() => talkToNpc(target.id, 'qvb_meme')}>
              突兀地對他喊 QVB 🤔 (5m)
            </button>
            {availableMixed.length > 0 && (
              <button
                type="button"
                className="btn btn-sky btn-sm"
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
    (b) => b.confirmed && b.scheduledDay === day && b.location === gameState.currentMapId
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="interaction-prop-modal">
      <h3 style={{ margin: 0 }}>{target.label}</h3>

      {iType === 'sleep' && (
        <>
          <p style={{ margin: 0, fontSize: 13 }}>睡眠至下一個 07:00，依時數每小時回復 {GAMEPLAY_CONFIG.player.sleepRecoveryPerHour} 點體力，並有機率觸發符合條件的夢境。</p>
          <ActionPreviewCard
            preview={previewAction(gameState, {
              actionType: 'sleep',
              label: '睡到 07:00',
              durationMinutes: getNextWakeMinute(gameState.virtualMinute) - gameState.virtualMinute,
              energyDelta: 80,
              ignoreEnergyBlock: true
            })}
            confirmLabel="確認就寢"
            onConfirm={() => {
              closeModal();
              sleepMorning();
            }}
            onCancel={closeModal}
          />
        </>
      )}

      {iType === 'book' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setPendingPreview('book60')}>
              偷偷讀書 (60m · 預覽)
            </button>
            <button type="button" className="btn btn-sm" onClick={() => secretStudy(30)}>
              快速看書 (30m)
            </button>
            <button type="button" className="btn btn-sm" onClick={() => openModal('annotation')}>
              開啟 Annotation 作業
            </button>
          </div>
          {pendingPreview === 'book60' && (
            <ActionPreviewCard
              preview={previewAction(gameState, {
                actionType: 'book',
                label: '偷偷讀書 (Book 瘋了)',
                durationMinutes: 60,
                energyDelta: -12
              })}
              onConfirm={() => {
                secretStudy(60);
                setPendingPreview(null);
              }}
              onCancel={() => setPendingPreview(null)}
            />
          )}
        </div>
      )}

      {iType === 'hsr' && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={() => openModal('computer', { computerApp: 'hsr' })}>
            開啟房間桌機 (SakuraDesk OS)
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => openModal('hsr')}>
            直接啟動《星旅》
          </button>
        </div>
      )}

      {iType === 'memories' && (
        <button type="button" className="btn btn-primary" onClick={() => openModal('items')}>
          檢視 20 格記憶展示架與收藏品
        </button>
      )}

      {iType === 'class' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {todayClasses.length === 0 ? (
            <div style={{ fontSize: 13 }}>目前沒有待上的課程。</div>
          ) : (
            todayClasses.slice(0, 3).map((ev) => {
              const ready = gameState.virtualMinute >= ev.absStartMinute - 15;
              return (
                <div key={ev.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span>
                    {localizeEventTitle(ev)} ({ev.durationMinutes}m)
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={!ready}
                    title={ready ? '前往教室上課' : '尚未到課前 15 分鐘'}
                    onClick={() => {
                      attendClass(ev.id);
                      closeModal();
                    }}
                  >
                    {ready ? '去上這堂課' : '尚未開課'}
                  </button>
                </div>
              );
            })
          )}
          <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm" onClick={() => openModal('rizz')}>Rizz 課堂觀察練習</button>
            <button type="button" className="btn btn-sm" onClick={() => openModal('vocab')}>單字隨堂測驗 / 練習</button>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => openModal('computer', { computerApp: 'messages' })}>
              打開校用筆電 (CampusBook)
            </button>
          </div>
        </div>
      )}

      {iType === 'rizz' && (
        <button type="button" className="btn btn-primary" onClick={() => openModal('rizz')}>
          進入 Rizz 回頭觀察挑戰 (30s)
        </button>
      )}

      {iType === 'vocab' && (
        <button type="button" className="btn btn-primary" onClick={() => openModal('vocab')}>
          打開英文單字測驗 / 練習
        </button>
      )}

      {iType === 'annotation' && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" onClick={() => openModal('annotation')}>
            開啟 Annotation 文學標註工作區
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => openModal('computer', { computerApp: 'annotation' })}>
            於個人電腦編輯
          </button>
        </div>
      )}

      {(iType === 'vex_prep' || iType === 'vex_match') && (
        <button type="button" className="btn btn-primary" onClick={() => openModal('vex')}>
          進入 VEX 訓練與競技場控制台
        </button>
      )}

      {(iType === 'mun_prep' || iType === 'mun_session') && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => openModal('computer', { computerApp: 'docs' })}>
            開啟 MUN 文件與備賽工作區
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openModal('phone', { phoneApp: 'mun' })}>
            手機端 MUN 議程
          </button>
          {gameState.munState.registered && day >= 20 && (
            <button type="button" className="btn btn-sky btn-sm" onClick={() => performMun(day === 20 ? 'attend_day1' : 'attend_day2')}>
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
            durationMinutes: 40,
            energyDelta: 15,
            cashCostTwd: 120,
            ignoreEnergyBlock: true
          })}
          confirmLabel="用餐 (+15 體力, NT$120)"
          onConfirm={() => { eatMeal(120); closeModal(); }}
          onCancel={closeModal}
        />
      )}

      {iType === 'rest' && (
        <ActionPreviewCard
          preview={previewAction(gameState, {
            actionType: 'rest',
            label: '免費休息恢復體力',
            durationMinutes: 30,
            energyDelta: 15,
            ignoreEnergyBlock: true
          })}
          confirmLabel="免費休息 (+15 體力)"
          onConfirm={() => { restNap(); closeModal(); }}
          onCancel={closeModal}
        />
      )}

      {iType === 'outing_spot' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {todayOutings.length === 0 ? (
            <div style={{ fontSize: 13 }}>此地點今日無已確認的約會預約，請先透過手機聯絡人預約。</div>
          ) : (
            todayOutings.map((b) => (
              <button key={b.id} type="button" className="btn btn-primary" onClick={() => executeBooking(b.id)}>
                赴約：與 {CHARACTER_BY_ID[b.character].displayName} ({b.durationMinutes}m / NT${b.costTwd})
              </button>
            ))
          )}
        </div>
      )}

      {iType === 'japan_depart' && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={() => planOrDepartJapan('approve_plan')}>
            家人審核與安排五日預算 (NT$20,000)
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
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
