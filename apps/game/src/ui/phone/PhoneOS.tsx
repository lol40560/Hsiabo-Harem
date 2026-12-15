import { useState } from 'react';
import {
  ACHIEVEMENTS_CONFIG,
  ALL_SCENES,
  CHARACTER_BY_ID,
  CORE_ROMANCE_CANDIDATES,
  VOCAB_WORDS,
  type CharacterId
} from '@hsiabo/content';
import {
  computeNormalizedStage,
  getAvailableOutingsForCharacter,
  getDayIndex,
  getDisplayClock,
  getNpcSchedules,
  resolveFlag
} from '@hsiabo/game-core';
import { useGameStore } from '../../store/useGameStore';
import { CalendarView } from '../calendar/CalendarView';

type PhoneAppId =
  | 'home'
  | 'messages'
  | 'calendar'
  | 'tasks'
  | 'contacts'
  | 'wallet'
  | 'grades'
  | 'vex'
  | 'mun'
  | 'gallery'
  | 'hsiabopedia'
  | 'vocab'
  | 'settings';

const APPS: Array<{ id: PhoneAppId; icon: string; label: string }> = [
  { id: 'messages', icon: '💬', label: '訊息' },
  { id: 'calendar', icon: '📅', label: '行事曆' },
  { id: 'tasks', icon: '✅', label: '待辦' },
  { id: 'contacts', icon: '👥', label: '聯絡人' },
  { id: 'wallet', icon: '💳', label: '錢包' },
  { id: 'grades', icon: '📝', label: '成績' },
  { id: 'vex', icon: '🤖', label: 'VEX' },
  { id: 'mun', icon: '🌐', label: 'MUN' },
  { id: 'gallery', icon: '🖼', label: '圖鑑' },
  { id: 'hsiabopedia', icon: '📖', label: 'Hsiabo誌' },
  { id: 'vocab', icon: '🔤', label: '單字' },
  { id: 'settings', icon: '⚙️', label: '設定' }
];

export function PhoneOS() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const phoneInitialApp = useGameStore((s) => s.phoneInitialApp);
  const openModal = useGameStore((s) => s.openModal);
  const talkToNpc = useGameStore((s) => s.talkToNpc);
  const bookOuting = useGameStore((s) => s.bookOuting);
  const startGroupScene = useGameStore((s) => s.startGroupScene);
  const performMun = useGameStore((s) => s.performMun);
  const startVocabQuiz = useGameStore((s) => s.startVocabQuiz);
  const replaySceneReadOnly = useGameStore((s) => s.replaySceneReadOnly);
  const updateSettings = useGameStore((s) => s.updateSettings);

  const [activeApp, setActiveApp] = useState<PhoneAppId>((phoneInitialApp as PhoneAppId) || 'home');
  const [selectedThreadId, setSelectedThreadId] = useState<string>('boys_group');
  const [selectedContact, setSelectedContact] = useState<CharacterId>('qvb');
  const [showFlaggedWords, setShowFlaggedWords] = useState(false);

  if (!gameState) return null;
  const clock = getDisplayClock(gameState.virtualMinute, gameState.inJapan);
  const day = getDayIndex(gameState.virtualMinute);
  const schedules = getNpcSchedules(gameState);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} data-testid="phone-os">
      {/* Status Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 11,
          padding: '4px 8px',
          background: 'rgba(255,247,236,0.08)',
          borderRadius: 8
        }}
      >
        <span>{clock.timeText} · Day {day}</span>
        <span>📶 5G · ⚡{gameState.player.energy}%</span>
      </div>

      {/* App Content */}
      {activeApp === 'home' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 10,
            padding: '10px 4px'
          }}
        >
          {APPS.map((app) => (
            <button
              key={app.id}
              type="button"
              className="card"
              data-testid={`phone-app-${app.id}`}
              onClick={() => setActiveApp(app.id)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
                padding: '12px 6px',
                cursor: 'pointer',
                color: 'var(--text-light)'
              }}
            >
              <span style={{ fontSize: 22 }}>{app.icon}</span>
              <span style={{ fontSize: 12, fontWeight: 600 }}>{app.label}</span>
            </button>
          ))}
        </div>
      )}

      {activeApp === 'messages' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {Object.values(gameState.messages.threads).map((th) => (
              <button
                key={th.id}
                type="button"
                className={`btn btn-sm ${selectedThreadId === th.id ? 'btn-primary' : ''}`}
                onClick={() => setSelectedThreadId(th.id)}
              >
                {th.title.split(' ')[0]}
              </button>
            ))}
          </div>
          {(() => {
            const th = gameState.messages.threads[selectedThreadId];
            if (!th) return null;
            return (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{th.title}</strong>
                  <span className="badge">{th.participantIds.length} 人</span>
                </div>
                {th.id === 'boys_group' && (
                  <div style={{ fontSize: 11, color: '#cfc8de' }}>
                    成員：{gameState.messages.groupMembers.join(', ')}
                    {gameState.flags['group_left'] === true && '（你已退出群組）'}
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 210, overflowY: 'auto' }}>
                  {th.messages.length === 0 ? (
                    <div style={{ fontSize: 12, color: '#cfc8de' }}>尚無訊息紀錄，點擊下方展開對話。</div>
                  ) : (
                    th.messages.map((m) => (
                      <div key={m.id} style={{ background: 'rgba(255,247,236,0.06)', padding: 8, borderRadius: 8, fontSize: 12 }}>
                        <strong>{m.senderName}:</strong> {m.text}
                      </div>
                    ))
                  )}
                </div>

                {th.id === 'boys_group' && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => startGroupScene('boys.normal.01')}>
                      群聊日常 (15m)
                    </button>
                    <button type="button" className="btn btn-sm" onClick={() => startGroupScene('boys.qvb.02')}>
                      群聊提及 QVB
                    </button>
                    {resolveFlag(gameState, 'war1_ready') === true && (
                      <button type="button" className="btn btn-sm badge-warn" onClick={() => startGroupScene('boys.war.01')}>
                        群組衝突事件 1
                      </button>
                    )}
                    {resolveFlag(gameState, 'rejoin_wait_elapsed') === true && (
                      <button type="button" className="btn btn-sm btn-sky" onClick={() => startGroupScene('boys.war.rejoin')}>
                        申請重返男生群組
                      </button>
                    )}
                  </div>
                )}

                {th.id.startsWith('dm_') && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => talkToNpc(th.id.replace('dm_', ''), 'stage_chat')}
                    >
                      傳訊階段對話 (5m)
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => talkToNpc(th.id.replace('dm_', ''), 'route_next')}
                    >
                      推進手機劇情
                    </button>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {activeApp === 'calendar' && <CalendarView />}

      {activeApp === 'tasks' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="card">
            <strong>Annotation 文學標註</strong>
            <div style={{ fontSize: 12, marginTop: 4 }}>
              進度：{gameState.annotation.workMinutesDone}/{gameState.annotation.baseWorkMinutes} 分 ·{' '}
              {gameState.annotation.submitted ? '已繳交' : '待完成'}
            </div>
            <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 8 }} onClick={() => openModal('annotation')}>
              開啟作業面板
            </button>
          </div>
          <div className="card">
            <strong>MUN 雙人代表準備</strong>
            <div style={{ fontSize: 12, marginTop: 4 }}>
              報名：{gameState.munState.registered ? '已報名' : '未報名'} · 立場文件：{gameState.munState.paperProgress}% · 演講練習：{gameState.munState.speechPracticed ? '完成' : '未完成'}
            </div>
          </div>
        </div>
      )}

      {activeApp === 'contacts' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {CORE_ROMANCE_CANDIDATES.map((c) => (
              <button
                key={c}
                type="button"
                className={`btn btn-sm ${selectedContact === c ? 'btn-primary' : ''}`}
                onClick={() => setSelectedContact(c)}
              >
                {CHARACTER_BY_ID[c].displayName}
              </button>
            ))}
          </div>
          {(() => {
            const rel = gameState.relationships[selectedContact];
            const stage = computeNormalizedStage(selectedContact, gameState);
            const sched = schedules.find((s) => s.characterId === selectedContact);
            const outings = getAvailableOutingsForCharacter(gameState, selectedContact);
            return (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <strong>{CHARACTER_BY_ID[selectedContact].displayName} · 階段 {stage}</strong>
                <div style={{ fontSize: 12 }}>
                  熟悉 {rel.familiarity} · 信任 {rel.trust} · 好感 {rel.affection} · CP {rel.cp}
                </div>
                <div style={{ fontSize: 11, color: '#cfc8de' }}>
                  已知時段：{sched?.knownAvailabilityWindow}
                </div>
                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 6, marginTop: 4 }}>
                  <strong style={{ fontSize: 12 }}>出遊預約規劃：</strong>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                    {outings.map((o) => (
                      <div key={o.sceneId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                        <span>
                          {o.location} ({o.minutes}m, NT${o.costTwd}, Rizz≥{o.rizzThreshold})
                        </span>
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={!o.eligible}
                          title={o.blockedReason ?? '預約明日出遊'}
                          onClick={() =>
                            bookOuting({
                              character: selectedContact,
                              sceneId: o.sceneId,
                              day: day + 1,
                              minuteOfDay: 600
                            })
                          }
                        >
                          {o.attended ? '再去一次' : '預約明日'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {activeApp === 'wallet' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div>現金餘額：<strong>NT${gameState.player.cashTwd}</strong></div>
          <div>模擬副卡本月花費：NT${gameState.player.cardSpentThisMonthTwd} / 5000</div>
          <div>下次零用錢發放：Day {gameState.player.nextAllowanceDay}</div>
          <div style={{ fontSize: 11, color: '#cfc8de', maxHeight: 160, overflowY: 'auto' }}>
            {gameState.player.walletHistory.map((tx) => (
              <div key={tx.id}>• {tx.label}: {tx.amountTwd >= 0 ? `+${tx.amountTwd}` : tx.amountTwd}</div>
            ))}
          </div>
        </div>
      )}

      {activeApp === 'grades' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <strong>學業總平均：{gameState.player.grades.average}</strong>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 12 }}>
            <div>文學：{gameState.player.grades.literature}</div>
            <div>英文：{gameState.player.grades.english}</div>
            <div>數學：{gameState.player.grades.math}</div>
            <div>物理：{gameState.player.grades.physics}</div>
            <div>化學：{gameState.player.grades.chemistry}</div>
            <div>歷史：{gameState.player.grades.history}</div>
          </div>
          <div style={{ fontSize: 11, color: '#cfc8de', maxHeight: 130, overflowY: 'auto' }}>
            {gameState.player.gradeHistory.slice(-8).map((g) => (
              <div key={g.id}>• D{g.day} {g.subject}: {g.score} ({g.note})</div>
            ))}
          </div>
        </div>
      )}

      {activeApp === 'vex' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <strong>VEX 機器人戰隊控制台</strong>
          <div style={{ fontSize: 12 }}>
            士氣 {gameState.resources.vex_morale} · 準備度 {gameState.resources.vex_readiness} · 勝場 {gameState.vexPrep.matchesWon}/{gameState.vexPrep.matchesPlayed}
          </div>
          <div style={{ fontSize: 12 }}>
            機構 {gameState.vexPrep.mechanical} · 自動 {gameState.vexPrep.autonomous} · 駕駛 {gameState.vexPrep.driver} · 團隊 {gameState.vexPrep.team} · 器材 {gameState.vexPrep.equipment}
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => openModal('vex')}>
            前往 VEX 模擬競技場
          </button>
        </div>
      )}

      {activeApp === 'mun' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <strong>MUN 模擬聯合國代表進度</strong>
          <div style={{ fontSize: 12 }}>
            準備度：{gameState.resources.mun_readiness} · 雙代默契：{gameState.resources.mun_teamwork}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {!gameState.munState.registered && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => performMun('register')}>
                確認報名 MUN
              </button>
            )}
            <button type="button" className="btn btn-sm" disabled={!gameState.munState.registered} onClick={() => performMun('write_paper')}>
              撰寫立場文件 (60m)
            </button>
            <button type="button" className="btn btn-sm" disabled={!gameState.munState.registered} onClick={() => performMun('practice_speech')}>
              演講排練 (45m)
            </button>
            <button type="button" className="btn btn-sky btn-sm" disabled={!gameState.munState.registered || day < 20} onClick={() => performMun('attend_day1')}>
              出席 Day 20 會議
            </button>
            <button type="button" className="btn btn-sky btn-sm" disabled={!gameState.munState.registered || day < 21} onClick={() => performMun('attend_day2')}>
              出席 Day 21 議程
            </button>
          </div>
        </div>
      )}

      {activeApp === 'gallery' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <strong>圖鑑與唯讀重播 (Gallery)</strong>
          <div style={{ fontSize: 12 }}>
            已解鎖結局：{accountMeta.unlockedEndings.length}/32 · 記憶：{accountMeta.unlockedMemoryIds.length}/70 · 夢境：{accountMeta.unlockedDreamIds.length}/6
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 220, overflowY: 'auto' }}>
            {Object.keys(gameState.completedScenes).map((sid) => (
              <div key={sid} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                <span>{ALL_SCENES.find((s) => s.id === sid)?.title ?? sid}</span>
                <button type="button" className="btn btn-sm" onClick={() => replaySceneReadOnly(sid)}>
                  唯讀重播
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeApp === 'hsiabopedia' && (
        <div className="card" style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <strong>Hsiabopedia 真實行為統計</strong>
          <div>QVB 提及次數：{gameState.hsiabopedia.qvbMentions}</div>
          <div>偷偷讀書總時數：{gameState.hsiabopedia.secretBookMinutes} 分鐘</div>
          <div>Annotation 累計：{gameState.hsiabopedia.annotationMinutesTotal} 分鐘</div>
          <div>連續早睡天數：{gameState.hsiabopedia.consecutiveBeforeMidnightSleeps}</div>
          <div>抓頭次數：{gameState.hsiabopedia.headScratches} 🤔</div>
          <div>星旅虛擬星瓊最高：{gameState.hsiabopedia.maxStellarJade}</div>
          <div>已解鎖成就：{accountMeta.achievements.length}/{ACHIEVEMENTS_CONFIG.length}</div>
        </div>
      )}

      {activeApp === 'vocab' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong>英文單字複習與練習 (V1100)</strong>
          <div style={{ fontSize: 12 }}>
            已見單字：{gameState.vocab.seenWordIds.length}/189 · 錯題待複習：{gameState.vocab.wrongWordIds.length} · 滿分次數：{gameState.vocab.perfectQuizCount}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => startVocabQuiz({ isGraded: false })}>
              開始 10 題自由練習（不計分）
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setShowFlaggedWords((v) => !v)}>
              {showFlaggedWords ? '隱藏' : '檢視'}待人工校對拼寫字 (7)
            </button>
          </div>
          {showFlaggedWords && (
            <div style={{ fontSize: 11, color: '#ffe5bc', maxHeight: 140, overflowY: 'auto' }}>
              ⚠ 以下 7 字待外部字典覆核，絕不會出現在計分隨堂考中：
              {VOCAB_WORDS.filter((w) => !w.gradedEligible).map((w) => (
                <div key={w.id}>• {w.wordOriginal} — {w.meaningZhOriginal}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeApp === 'settings' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
          <label style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>靜音 Mute</span>
            <input type="checkbox" checked={accountMeta.settings.muted} onChange={(e) => void updateSettings({ muted: e.target.checked })} />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>無障礙無限時單字</span>
            <input type="checkbox" checked={accountMeta.settings.untimedVocab} onChange={(e) => void updateSettings({ untimedVocab: e.target.checked })} />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>無障礙寬鬆 Rizz 時機</span>
            <input type="checkbox" checked={accountMeta.settings.accessibleRizz} onChange={(e) => void updateSettings({ accessibleRizz: e.target.checked })} />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>減少動態效果</span>
            <input type="checkbox" checked={accountMeta.settings.reducedMotion} onChange={(e) => void updateSettings({ reducedMotion: e.target.checked })} />
          </label>
        </div>
      )}

      {/* Bottom Phone Nav */}
      <div style={{ display: 'flex', justifyContent: 'space-around', borderTop: '1px solid var(--border-subtle)', paddingTop: 8 }}>
        <button type="button" className="btn btn-sm" onClick={() => setActiveApp('home')}>
          ◀ 返回桌面
        </button>
        <button type="button" className="btn btn-sm" onClick={() => setActiveApp('home')}>
          ⚪ Home
        </button>
      </div>
    </div>
  );
}
