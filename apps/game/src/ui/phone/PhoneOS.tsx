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
  formatTimeHHMM,
  getAvailableOptionalArcChapters,
  getAvailableOutingsForCharacter,
  getDayIndex,
  getDisplayClock,
  getMinuteOfDay,
  getNpcSchedules,
  resolveFlag,
  selectNgPlusScene
} from '@hsiabo/game-core';
import {
  Award,
  BatteryCharging,
  BookOpen,
  Bot,
  CalendarClock,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  Globe,
  GraduationCap,
  Home,
  Image,
  MessageCircle,
  Settings,
  Sparkles,
  Users,
  Wallet,
  Wifi
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { CalendarView } from '../calendar/CalendarView';
import { AssetImage } from '../components/AssetImage';
import { useBrandSlotSrc } from '../components/BrandSlot';
import { getPlayerFacingNextEvent, localizeEventTitle } from '../hudLocalization';
import { resolvePresentationTheme } from '../theme/themeResolver';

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

const STAGE_LABEL_ZH: Record<string, string> = {
  acquaintances: '點頭之交',
  friends: '朋友',
  close_friends: '摯友',
  mutual_interest: '互有好感',
  dating: '約會中',
  relationship: '正式交往'
};

const APPS: Array<{
  id: PhoneAppId;
  label: string;
  icon: typeof MessageCircle;
  gradient: string;
}> = [
  { id: 'messages', label: '訊息', icon: MessageCircle, gradient: 'linear-gradient(135deg, #f3bfd0, #e5a9bd)' },
  { id: 'calendar', label: '行事曆', icon: CalendarDays, gradient: 'linear-gradient(135deg, #b8d3eb, #9dbcd8)' },
  { id: 'tasks', label: '待辦', icon: CheckSquare, gradient: 'linear-gradient(135deg, #a7e3be, #7ec499)' },
  { id: 'contacts', label: '聯絡人', icon: Users, gradient: 'linear-gradient(135deg, #cbbbe3, #b5a3d1)' },
  { id: 'wallet', label: '錢包', icon: Wallet, gradient: 'linear-gradient(135deg, #fce2b4, #eec27e)' },
  { id: 'grades', label: '成績單', icon: GraduationCap, gradient: 'linear-gradient(135deg, #f7d6c6, #e5a999)' },
  { id: 'vex', label: 'VEX 戰隊', icon: Bot, gradient: 'linear-gradient(135deg, #a9c6e8, #7fa3cc)' },
  { id: 'mun', label: 'MUN 代表', icon: Globe, gradient: 'linear-gradient(135deg, #bce5e0, #8ac5be)' },
  { id: 'gallery', label: '回憶圖鑑', icon: Image, gradient: 'linear-gradient(135deg, #f2c4dc, #d49bb9)' },
  { id: 'hsiabopedia', label: 'Hsiabo誌', icon: Sparkles, gradient: 'linear-gradient(135deg, #d7c7eb, #b5a3d1)' },
  { id: 'vocab', label: '單字本', icon: BookOpen, gradient: 'linear-gradient(135deg, #fff1d0, #e6cf98)' },
  { id: 'settings', label: '手機設定', icon: Settings, gradient: 'linear-gradient(135deg, #d4d8e2, #a8b0c2)' }
];

export function PhoneOS() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const phoneInitialApp = useGameStore((s) => s.phoneInitialApp);
  const openModal = useGameStore((s) => s.openModal);
  const talkToNpc = useGameStore((s) => s.talkToNpc);
  const bookOuting = useGameStore((s) => s.bookOuting);
  const startGroupScene = useGameStore((s) => s.startGroupScene);
  const startDynamicBoysGroupChat = useGameStore((s) => s.startDynamicBoysGroupChat);
  const startOptInRemoteGroupChat = useGameStore((s) => s.startOptInRemoteGroupChat);
  const startOptionalArcChapter = useGameStore((s) => s.startOptionalArcChapter);
  const startNgPlusScene = useGameStore((s) => s.startNgPlusScene);
  const performMun = useGameStore((s) => s.performMun);
  const startVocabQuiz = useGameStore((s) => s.startVocabQuiz);
  const replaySceneReadOnly = useGameStore((s) => s.replaySceneReadOnly);
  const updateSettings = useGameStore((s) => s.updateSettings);

  const [activeApp, setActiveApp] = useState<PhoneAppId>((phoneInitialApp as PhoneAppId) || 'home');
  const [selectedThreadId, setSelectedThreadId] = useState<string>('boys_group');
  const [selectedContact, setSelectedContact] = useState<CharacterId>('qvb');
  const [showFlaggedWords, setShowFlaggedWords] = useState(false);

  const theme = resolvePresentationTheme(
    gameState?.virtualMinute ?? 420,
    gameState?.inJapan ?? false,
    accountMeta.settings.presentationThemeMode ?? 'follow_time'
  );
  const wallKey =
    theme.timeTheme === 'dusk'
      ? 'ui/phone/wallpaper_dusk.webp'
      : theme.timeTheme === 'night'
      ? 'ui/phone/wallpaper_night.webp'
      : 'ui/phone/wallpaper_morning.webp';
  const approvedWallUrl = useBrandSlotSrc(wallKey);

  if (!gameState) return null;
  const clock = getDisplayClock(gameState.virtualMinute, gameState.inJapan);
  const day = getDayIndex(gameState.virtualMinute);
  const schedules = getNpcSchedules(gameState);
  const nextEv = getPlayerFacingNextEvent(gameState);
  const totalUnread = Object.values(gameState.messages.threads).reduce((s, t) => s + t.unreadCount, 0);

  return (
    <div className="phone-os-shell" data-testid="phone-os">
      {/* Realistic Smartphone Earpiece + Status Bar */}
      <div className="phone-earpiece-bar" aria-hidden="true">
        <span className="phone-speaker-slot" />
        <span className="phone-front-cam" />
      </div>

      <div className="phone-status-bar">
        <span className="num-tabular">
          {clock.timeText} · Day {day}
        </span>
        <span className="phone-status-right num-tabular">
          <Wifi size={12} color="#9DBCD8" />
          <span>5G</span>
          <BatteryCharging size={13} color="#89cfa3" />
          <span>{gameState.player.energy}%</span>
        </span>
      </div>

      {/* Home Screen with Time-of-Day Wallpaper, Calendar Widget & 12 Apps */}
      {activeApp === 'home' && (
        <div
          className={`phone-wallpaper phone-wall-${theme.timeTheme}`}
          style={
            approvedWallUrl
              ? { backgroundImage: `url(${approvedWallUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
              : undefined
          }
        >
          <div className="phone-lock-clock">
            <div className="phone-clock-digits num-tabular">{clock.timeText}</div>
            <div className="phone-clock-date">{clock.dateText}</div>
          </div>

          <button
            type="button"
            className="phone-calendar-widget"
            data-testid="phone-calendar-widget"
            onClick={() => setActiveApp('calendar')}
          >
            <div className="phone-widget-title">
              <CalendarClock size={13} color="#9DBCD8" />
              <span>今日接續行程</span>
            </div>
            <div className="phone-widget-body">
              {nextEv
                ? `${nextEv.title} · ${nextEv.startTimeText}（${nextEv.remainingText}）`
                : '今日其餘時間可自由安排'}
            </div>
          </button>

          <div className="phone-app-grid">
            {APPS.map((app) => {
              const Icon = app.icon;
              return (
                <button
                  key={app.id}
                  type="button"
                  className="phone-app-tile"
                  data-testid={`phone-app-${app.id}`}
                  onClick={() => setActiveApp(app.id)}
                >
                  <div className="phone-app-icon-box" style={{ background: app.gradient }}>
                    <Icon size={23} strokeWidth={2.1} />
                  </div>
                  <span className="phone-app-label">{app.label}</span>
                  {app.id === 'messages' && totalUnread > 0 && (
                    <span className="rail-badge num-tabular" style={{ top: 2, right: 12 }}>
                      {totalUnread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Messages App: Avatars, Timestamps & Chat Bubbles */}
      {activeApp === 'messages' && (
        <div className="phone-app-screen" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="phone-thread-strip">
            {Object.values(gameState.messages.threads).map((th) => {
              const isSelected = selectedThreadId === th.id;
              const charId = th.id.startsWith('dm_') ? th.id.replace('dm_', '') : null;
              return (
                <button
                  key={th.id}
                  type="button"
                  className={`btn btn-sm ${isSelected ? 'btn-primary' : ''}`}
                  style={{ flexShrink: 0, padding: '4px 9px' }}
                  onClick={() => setSelectedThreadId(th.id)}
                >
                  {charId && (
                    <AssetImage
                      logicalKey={`characters/${charId}/vn/neutral.png`}
                      alt={th.title}
                      style={{ width: 18, height: 18, borderRadius: 99, objectFit: 'cover', objectPosition: '50% 14%' }}
                    />
                  )}
                  <span>
                    {charId
                      ? CHARACTER_BY_ID[charId]?.displayName ?? th.title
                      : th.title.replace(/\s*\(.*?\)/g, '')}
                  </span>
                  {th.unreadCount > 0 && (
                    <span className="phone-thread-unread num-tabular">{th.unreadCount}</span>
                  )}
                </button>
              );
            })}
          </div>

          {(() => {
            const th = gameState.messages.threads[selectedThreadId];
            if (!th) return null;
            return (
              <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,247,236,0.1)', paddingBottom: 6 }}>
                  <div>
                    <strong style={{ fontSize: 14 }}>{th.title}</strong>
                    {th.id === 'boys_group' && (
                      <div style={{ fontSize: 10.5, color: 'var(--text-light-muted)' }}>
                        成員 ({gameState.messages.groupMembers.length})：
                        {gameState.messages.groupMembers
                          .map((id) => CHARACTER_BY_ID[id]?.displayName ?? id)
                          .join(' · ')}
                      </div>
                    )}
                  </div>
                  <span className="badge">{th.participantIds.length} 人</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 250, overflowY: 'auto', paddingRight: 4 }}>
                  {th.messages.length === 0 ? (
                    <div style={{ fontSize: 12, color: 'var(--text-light-muted)', textAlign: 'center', padding: '24px 0' }}>
                      尚無對話紀錄，選擇下方動作發起對話。
                    </div>
                  ) : (
                    th.messages.map((m) => {
                      const senderDef = Object.values(CHARACTER_BY_ID).find(
                        (c) => c.displayName === m.senderName || c.id === m.senderId
                      );
                      const msgDay = getDayIndex(m.virtualMinute);
                      return (
                        <div
                          key={m.id}
                          style={{
                            alignSelf: m.isPlayer ? 'flex-end' : 'flex-start',
                            maxWidth: '88%',
                            display: 'flex',
                            alignItems: 'flex-end',
                            flexDirection: m.isPlayer ? 'row-reverse' : 'row',
                            gap: 7
                          }}
                        >
                          {!m.isPlayer && (
                            senderDef?.hasPortrait ? (
                              <AssetImage
                                logicalKey={`characters/${senderDef.id}/vn/neutral.png`}
                                alt={m.senderName}
                                style={{
                                  width: 24,
                                  height: 24,
                                  borderRadius: 99,
                                  objectFit: 'cover',
                                  objectPosition: '50% 14%',
                                  background: 'rgba(255,247,236,0.14)',
                                  flexShrink: 0
                                }}
                              />
                            ) : (
                              <span className="vn-phone-avatar-fallback" style={{ width: 24, height: 24 }}>
                                {m.senderName.slice(0, 2)}
                              </span>
                            )
                          )}
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: m.isPlayer ? 'flex-end' : 'flex-start',
                              gap: 2
                            }}
                          >
                            <span className="num-tabular" style={{ fontSize: 10, color: 'var(--text-light-muted)' }}>
                              {m.senderName} · D{msgDay} {formatTimeHHMM(getMinuteOfDay(m.virtualMinute))}
                            </span>
                            <div className={`vn-phone-bubble ${m.isPlayer ? 'is-self' : 'is-other'}`}>{m.text}</div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {th.id === 'boys_group' && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', borderTop: '1px solid rgba(255,247,236,0.1)', paddingTop: 8 }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      data-testid="phone-boys-dynamic-btn"
                      onClick={() => startDynamicBoysGroupChat()}
                    >
                      群聊日常 (15m)
                    </button>
                    <button type="button" className="btn btn-sm" onClick={() => startGroupScene('boys.qvb.02')}>
                      提及 QVB
                    </button>
                    {selectNgPlusScene(gameState, { contextMode: 'boys_group' }) && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => startNgPlusScene({ contextMode: 'boys_group' })}
                      >
                        NG+ 群聊
                      </button>
                    )}
                    {resolveFlag(gameState, 'war1_ready') === true && (
                      <button type="button" className="btn btn-sm badge-warn" onClick={() => startGroupScene('boys.war.01')}>
                        群組衝突事件 1
                      </button>
                    )}
                    {resolveFlag(gameState, 'rejoin_wait_elapsed') === true && (
                      <button type="button" className="btn btn-sm btn-sky" onClick={() => startGroupScene('boys.war.rejoin')}>
                        申請重返群組
                      </button>
                    )}
                  </div>
                )}

                {th.id === 'opt_in_group' && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', borderTop: '1px solid rgba(255,247,236,0.1)', paddingTop: 8 }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      data-testid="phone-optin-group-btn"
                      onClick={() => startOptInRemoteGroupChat()}
                    >
                      開啟跨海三人視訊／群聊 (10m)
                    </button>
                  </div>
                )}

                {th.id.startsWith('dm_') && (() => {
                  const dmChar = th.id.replace('dm_', '') as CharacterId;
                  const phoneArcs = getAvailableOptionalArcChapters(gameState, dmChar, 'phone');
                  const phoneNgPlus = selectNgPlusScene(gameState, { characterId: dmChar, contextMode: 'phone' });
                  return (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', borderTop: '1px solid rgba(255,247,236,0.1)', paddingTop: 8 }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => talkToNpc(dmChar, 'stage_chat', 'phone')}
                      >
                        傳訊聊天 (5m)
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-sky"
                        onClick={() => talkToNpc(dmChar, 'route_next')}
                      >
                        推進專屬對話
                      </button>
                      {phoneArcs.map((arcInfo) => (
                        <button
                          key={arcInfo.nextScene.id}
                          type="button"
                          className="btn btn-sm badge-sakura"
                          onClick={() => startOptionalArcChapter(arcInfo.nextScene.id, { contextMode: 'phone' })}
                        >
                          手機支線：{arcInfo.arc.title} ({arcInfo.chapterNumber}/{arcInfo.totalChapters})
                        </button>
                      ))}
                      {phoneNgPlus && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => startNgPlusScene({ characterId: dmChar, contextMode: 'phone' })}
                        >
                          NG+ 傳訊
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>
            );
          })()}
        </div>
      )}

      {activeApp === 'calendar' && (
        <div className="phone-embedded-notebook" data-theme-family="student-notebook">
          <CalendarView />
        </div>
      )}

      {activeApp === 'tasks' && (
        <div className="phone-app-screen" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="surface-paper">
            <strong>Annotation 文學標註</strong>
            <div style={{ fontSize: 12, marginTop: 4, color: 'var(--text-dark-muted)' }}>
              進度：{gameState.annotation.workMinutesDone}/{gameState.annotation.baseWorkMinutes} 分 ·{' '}
              {gameState.annotation.submitted ? '本週已繳交' : '進行中'}
            </div>
            <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 8 }} onClick={() => openModal('annotation')}>
              開啟標註筆記本
            </button>
          </div>
          <div className="surface-glass">
            <strong>MUN 雙人代表準備進度</strong>
            <div style={{ fontSize: 12, marginTop: 4, color: 'var(--text-light-muted)' }}>
              報名：{gameState.munState.registered ? '已報名' : '未報名'} · 立場文件：{gameState.munState.paperProgress}% · 演講排練：{gameState.munState.speechPracticed ? '完成' : '未完成'}
            </div>
          </div>
        </div>
      )}

      {activeApp === 'contacts' && (
        <div className="phone-app-screen" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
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
              <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <AssetImage
                    logicalKey={`characters/${selectedContact}/vn/smile.png`}
                    alt={selectedContact}
                    style={{ width: 46, height: 64, objectFit: 'contain' }}
                  />
                  <div>
                    <strong>{CHARACTER_BY_ID[selectedContact].displayName}</strong>
                    <div style={{ fontSize: 11, color: 'var(--accent-sakura)' }}>
                      關係階段：{STAGE_LABEL_ZH[stage] ?? stage}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-light-muted)' }}>
                      熟悉 {rel.familiarity} · 信任 {rel.trust} · 好感 {rel.affection}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-light-muted)' }}>
                  已知時段：{sched?.knownAvailabilityWindow}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <strong style={{ fontSize: 12 }}>約定外出地點：</strong>
                  {outings.map((o) => (
                    <div key={o.sceneId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                      <span>{o.location} ({o.minutes}m · NT${o.costTwd} · Rizz≥{o.rizzThreshold})</span>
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
                        {o.attended ? '再約一次' : '預約明日'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {activeApp === 'wallet' && (
        <div className="surface-paper phone-app-screen" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div>現金餘額：<strong className="num-tabular">NT${gameState.player.cashTwd}</strong></div>
          <div style={{ fontSize: 12 }}>模擬副卡本月花費：NT${gameState.player.cardSpentThisMonthTwd} / 5000</div>
          <div style={{ fontSize: 12 }}>下次零用錢發放：Day {gameState.player.nextAllowanceDay}</div>
          <div style={{ fontSize: 11, color: 'var(--text-dark-muted)', maxHeight: 170, overflowY: 'auto' }}>
            {gameState.player.walletHistory.map((tx) => (
              <div key={tx.id}>• {tx.label}: {tx.amountTwd >= 0 ? `+${tx.amountTwd}` : tx.amountTwd}</div>
            ))}
          </div>
        </div>
      )}

      {activeApp === 'grades' && (
        <div className="surface-paper phone-app-screen" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong>學業總平均：{gameState.player.grades.average} 分</strong>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 12 }}>
            <div>文學：{gameState.player.grades.literature}</div>
            <div>英文：{gameState.player.grades.english}</div>
            <div>數學：{gameState.player.grades.math}</div>
            <div>物理：{gameState.player.grades.physics}</div>
            <div>化學：{gameState.player.grades.chemistry}</div>
            <div>歷史：{gameState.player.grades.history}</div>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-dark-muted)', maxHeight: 140, overflowY: 'auto' }}>
            {gameState.player.gradeHistory.slice(-8).map((g) => (
              <div key={g.id}>• Day {g.day} {localizeEventTitle({ title: g.subject, kind: 'class', subject: g.subject })}: {g.score} ({g.note})</div>
            ))}
          </div>
        </div>
      )}

      {activeApp === 'vex' && (
        <div className="surface-glass phone-app-screen" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong>VEX 機器人戰隊控制台</strong>
          <div style={{ fontSize: 12 }}>
            士氣 {gameState.resources.vex_morale} · 準備度 {gameState.resources.vex_readiness} · 勝場 {gameState.vexPrep.matchesWon}/{gameState.vexPrep.matchesPlayed}
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => openModal('vex')}>
            前往 VEX 競技場
          </button>
        </div>
      )}

      {activeApp === 'mun' && (
        <div className="surface-glass phone-app-screen" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong>MUN 模擬聯合國代表</strong>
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
        <div className="surface-glass phone-app-screen" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong>手機回憶圖鑑 ({accountMeta.unlockedEndings.length}/32 結局)</strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 230, overflowY: 'auto' }}>
            {Object.keys(gameState.completedScenes).map((sid) => (
              <div key={sid} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                <span>{ALL_SCENES.find((s) => s.id === sid)?.title ?? sid}</span>
                <button type="button" className="btn btn-sm" onClick={() => replaySceneReadOnly(sid)}>
                  重播
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeApp === 'hsiabopedia' && (
        <div className="surface-glass phone-app-screen" style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 5 }}>
          <strong><Award size={14} /> Hsiabopedia 個人紀錄</strong>
          <div>QVB 提及次數：{gameState.hsiabopedia.qvbMentions}</div>
          <div>偷偷讀書總時數：{gameState.hsiabopedia.secretBookMinutes} 分鐘</div>
          <div>Annotation 累計：{gameState.hsiabopedia.annotationMinutesTotal} 分鐘</div>
          <div>連續早睡天數：{gameState.hsiabopedia.consecutiveBeforeMidnightSleeps}</div>
          <div>星旅虛擬星瓊最高：{gameState.hsiabopedia.maxStellarJade}</div>
          <div>已解鎖成就：{accountMeta.achievements.length}/{ACHIEVEMENTS_CONFIG.length}</div>
        </div>
      )}

      {activeApp === 'vocab' && (
        <div className="surface-glass phone-app-screen" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <strong>英文單字本 (V1100)</strong>
          <div style={{ fontSize: 12 }}>
            已學習：{gameState.vocab.seenWordIds.length}/189 · 錯題待複習：{gameState.vocab.wrongWordIds.length}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => startVocabQuiz({ isGraded: false })}>
              開始 10 題自由練習（不計分）
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setShowFlaggedWords((v) => !v)}>
              {showFlaggedWords ? '隱藏' : '檢視'}待覆核單字 (7)
            </button>
          </div>
          {showFlaggedWords && (
            <div style={{ fontSize: 11, color: '#ffe5bc', maxHeight: 140, overflowY: 'auto' }}>
              {VOCAB_WORDS.filter((w) => !w.gradedEligible).map((w) => (
                <div key={w.id}>• {w.wordOriginal} — {w.meaningZhOriginal}</div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeApp === 'settings' && (
        <div className="surface-glass phone-app-screen" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
          <label style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>靜音</span>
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

      {/* Bottom Phone Navigation Bar */}
      <div className="phone-bottom-nav">
        <button type="button" className="btn btn-sm" onClick={() => setActiveApp('home')}>
          <ChevronLeft size={14} /> 返回桌面
        </button>
        <button type="button" className="btn btn-sm" onClick={() => setActiveApp('home')}>
          <Home size={14} /> 主畫面
        </button>
      </div>
    </div>
  );
}
