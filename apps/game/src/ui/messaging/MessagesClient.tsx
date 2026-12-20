import { melodyReplied } from '@hsiabo/game-core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CHARACTER_BY_ID, type CharacterId } from '@hsiabo/content';
import {
  getEligibleStageChat,
  evaluateConditions,
  formatTimeHHMM,
  getAvailableOptionalArcChapters,
  getCharacterStoryStatus,
  getDayIndex,
  getMinuteOfDay,
  resolveFlag,
  selectNgPlusScene
} from '@hsiabo/game-core';
import { CalendarHeart, ChevronLeft, Lock, MessageCircle, Send, UserRound, Users } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';
import { isFeatureUnlocked } from '../featureGates';
import { localizeMapName } from '../hudLocalization';
import './messages.css';

export interface MessagesClientProps {
  layout: 'phone' | 'desktop';
  deviceOrigin: 'phone' | 'computer';
  initialThreadId?: string;
  onOpenContactProfile?: (charId: CharacterId) => void;
}

export function MessagesClient({
  layout,
  deviceOrigin,
  initialThreadId,
  onOpenContactProfile
}: MessagesClientProps) {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const developerMode = useGameStore((s) => s.developerMode);
  const selectedThreadId = useGameStore((s) => s.selectedThreadId);
  const setSelectedThreadId = useGameStore((s) => s.setSelectedThreadId);
  const markThreadRead = useGameStore((s) => s.markThreadRead);
  const notifyLockedFeature = useGameStore((s) => s.notifyLockedFeature);
  const triggerFirstUseGuideIfNeeded = useGameStore((s) => s.triggerFirstUseGuideIfNeeded);

  const talkToNpc = useGameStore((s) => s.talkToNpc);
  const startGroupScene = useGameStore((s) => s.startGroupScene);
  const startDynamicBoysGroupChat = useGameStore((s) => s.startDynamicBoysGroupChat);
  const startOptInRemoteGroupChat = useGameStore((s) => s.startOptInRemoteGroupChat);
  const startOptionalArcChapter = useGameStore((s) => s.startOptionalArcChapter);
  const startNgPlusScene = useGameStore((s) => s.startNgPlusScene);

  const [filter, setFilter] = useState<'all' | 'private' | 'group'>('all');
  const [phoneView, setPhoneView] = useState<'inbox' | 'chat'>(
    initialThreadId ? 'chat' : 'inbox'
  );
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialThreadId && gameState?.messages.threads[initialThreadId]) {
      setSelectedThreadId(initialThreadId);
      if (layout === 'phone') setPhoneView('chat');
    }
  }, [initialThreadId, layout, gameState?.messages.threads, setSelectedThreadId]);

  const activeThreadId =
    (gameState?.messages.threads[selectedThreadId] ? selectedThreadId : null) ??
    (gameState ? Object.keys(gameState.messages.threads)[0] : '');

  // Mark thread read whenever visibly viewing it on either Phone or Computer
  useEffect(() => {
    if (!gameState || !activeThreadId) return;
    if (layout === 'phone' && phoneView !== 'chat') return;
    const th = gameState.messages.threads[activeThreadId];
    if (th && th.unreadCount > 0) {
      markThreadRead(activeThreadId);
    }
  }, [activeThreadId, layout, phoneView, gameState, markThreadRead]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [activeThreadId, gameState?.messages.threads[activeThreadId]?.messages.length]);

  const threads = useMemo(() => {
    if (!gameState) return [];
    const metSet = new Set(gameState.metCharacterIds ?? ['melody']);
    return Object.values(gameState.messages.threads)
      .filter((t) => {
        if (t.type === 'private' && t.id.startsWith('dm_')) {
          const charId = t.id.replace('dm_', '');
          if (!metSet.has(charId) && t.messages.length === 0 && t.unreadCount === 0) {
            return false;
          }
        }
        if (t.id === 'opt_in_group' && !metSet.has('big_j') && t.messages.length === 0) {
          return false;
        }
        if (filter === 'private') return t.type === 'private';
        if (filter === 'group') return t.type !== 'private';
        return true;
      })
      .sort((a, b) => {
        if (a.unreadCount !== b.unreadCount) return b.unreadCount - a.unreadCount;
        const aLast = a.messages.at(-1)?.virtualMinute ?? 0;
        const bLast = b.messages.at(-1)?.virtualMinute ?? 0;
        if (aLast !== bLast) return bLast - aLast;
        if (a.id === 'boys_group') return -1;
        if (b.id === 'boys_group') return 1;
        return a.title.localeCompare(b.title);
      });
  }, [gameState, filter]);

  if (!gameState) return null;

  const activeThread = gameState.messages.threads[activeThreadId];
  const totalUnread = Object.values(gameState.messages.threads).reduce((s, t) => s + t.unreadCount, 0);

  const openThread = (tid: string) => {
    setSelectedThreadId(tid);
    markThreadRead(tid);
    if (layout === 'phone') setPhoneView('chat');
  };

  const renderThreadAvatar = (tid: string, title: string, type: string) => {
    const charId = tid.startsWith('dm_') ? tid.replace('dm_', '') : null;
    if (charId && CHARACTER_BY_ID[charId]?.hasPortrait) {
      return (
        <div className="s3-msg-avatar-wrap">
          <AssetImage
            logicalKey={`characters/${charId}/vn/neutral.png`}
            alt={title}
            className="s3-msg-avatar-img"
          />
        </div>
      );
    }
    return (
      <div className="s3-msg-avatar-wrap">
        {type === 'private' ? (
          <MessageCircle size={17} color="#E5A9BD" />
        ) : (
          <Users size={17} color="#9DBCD8" />
        )}
      </div>
    );
  };

  const renderSidebar = () => (
    <div className="s3-msg-sidebar" data-testid="messages-inbox">
      <div className="s3-msg-inbox-head">
        <div className="s3-msg-title-row">
          <strong style={{ fontSize: 14 }}>
            訊息 {totalUnread > 0 ? `(${totalUnread} 未讀)` : ''}
          </strong>
          <span style={{ fontSize: 10.5, color: 'var(--text-light-muted)' }}>
            跨裝置即時同步
          </span>
        </div>
        <div className="s3-msg-filter-row" role="group" aria-label="訊息分類篩選">
          {([
            ['all', '全部'],
            ['private', '私訊'],
            ['group', '群組']
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              data-testid={`msg-filter-${key}`}
              className={`s3-msg-filter-chip ${filter === key ? 'active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="s3-msg-thread-list s3-scroll-thin">
        {threads.map((th) => {
          const isSel = th.id === activeThreadId;
          const charId = th.id.startsWith('dm_') ? th.id.replace('dm_', '') : null;
          const displayTitle = charId
            ? CHARACTER_BY_ID[charId]?.displayName ?? th.title
            : th.title.replace(/\s*\(.*?\)/g, '');
          const lastMsg = th.messages.at(-1);
          const lastTime = lastMsg
            ? `D${getDayIndex(lastMsg.virtualMinute)} ${formatTimeHHMM(getMinuteOfDay(lastMsg.virtualMinute))}`
            : '無紀錄';

          return (
            <button
              key={th.id}
              type="button"
              data-testid={`msg-thread-${th.id}`}
              className={`s3-msg-thread-row ${isSel && layout === 'desktop' ? 'is-active' : ''}`}
              onClick={() => openThread(th.id)}
            >
              {renderThreadAvatar(th.id, displayTitle, th.type)}
              <div className="s3-msg-thread-meta">
                <div className="s3-msg-thread-top">
                  <span className="s3-msg-thread-name">
                    {displayTitle}
                    {charId && getCharacterStoryStatus(gameState, charId as CharacterId, evaluateConditions, 'phone').hasNewStory && (
                      <span style={{ marginLeft: 5, color: '#E5A9BD', fontSize: 11 }} title="有新劇情">★</span>
                    )}
                  </span>
                  <span className="s3-msg-thread-time num-tabular">{lastTime}</span>
                </div>
                <div className="s3-msg-thread-snippet">
                  {lastMsg ? `${lastMsg.senderName}: ${lastMsg.text}` : '點此展開互動選項'}
                </div>
              </div>
              {th.unreadCount > 0 && (
                <span className="s3-msg-unread-pill num-tabular" data-testid={`msg-unread-${th.id}`}>
                  {th.unreadCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderChat = () => {
    if (!activeThread) return null;
    const dmChar = activeThread.id.startsWith('dm_')
      ? (activeThread.id.replace('dm_', '') as CharacterId)
      : null;
    const activeBooking = dmChar
      ? gameState.bookings.find((b) => b.confirmed && b.character === dmChar)
      : null;

    let prevDay = -1;

    return (
      <div className="s3-msg-chat-pane" data-testid="messages-chat-pane">
        <div className="s3-msg-chat-header">
          <div className="s3-msg-chat-title-group">
            {layout === 'phone' && (
              <button
                type="button"
                className="btn btn-sm"
                data-testid="msg-back-inbox-btn"
                style={{ padding: '4px 8px' }}
                onClick={() => setPhoneView('inbox')}
              >
                <ChevronLeft size={14} /> 收件匣
              </button>
            )}
            {renderThreadAvatar(activeThread.id, activeThread.title, activeThread.type)}
            <div style={{ minWidth: 0 }}>
              <strong style={{ fontSize: 13.5, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {activeThread.title}
              </strong>
              <span style={{ fontSize: 10.5, color: 'var(--text-light-muted)' }}>
                {activeThread.id === 'boys_group'
                  ? `成員 ${gameState.messages.groupMembers.length} 人`
                  : `${activeThread.participantIds.length} 人對話`}
              </span>
            </div>
          </div>

          {dmChar && onOpenContactProfile && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onOpenContactProfile(dmChar)}
            >
              <UserRound size={12} /> 檔案
            </button>
          )}
        </div>

        <div ref={scrollRef} className="s3-msg-chat-scroll s3-scroll-thin">
          {activeThread.messages.length === 0 ? (
            <div style={{ margin: 'auto', textAlign: 'center', padding: '24px 12px', color: 'var(--text-light-muted)', fontSize: 12.5 }}>
              尚無歷史訊息，可使用下方官方回覆話題開啟對話。
            </div>
          ) : (
            activeThread.messages.map((m) => {
              const msgDay = getDayIndex(m.virtualMinute);
              const showDaySep = msgDay !== prevDay;
              prevDay = msgDay;
              const senderDef = Object.values(CHARACTER_BY_ID).find(
                (c) => c.displayName === m.senderName || c.id === m.senderId
              );
              return (
                <div key={m.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {showDaySep && (
                    <div className="s3-msg-day-divider num-tabular">Day {msgDay}</div>
                  )}
                  <div className={`s3-msg-bubble-row ${m.isPlayer ? 'is-self' : 'is-other'}`}>
                    {!m.isPlayer && (
                      senderDef?.hasPortrait ? (
                        <AssetImage
                          logicalKey={`characters/${senderDef.id}/vn/neutral.png`}
                          alt={m.senderName}
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: 99,
                            objectFit: 'cover',
                            objectPosition: '50% 14%',
                            background: 'rgba(255,247,236,0.14)',
                            flexShrink: 0
                          }}
                        />
                      ) : (
                        <span className="vn-phone-avatar-fallback" style={{ width: 26, height: 26 }}>
                          {m.senderName.slice(0, 2)}
                        </span>
                      )
                    )}
                    <div className="s3-msg-bubble-col">
                      <span className="s3-msg-bubble-meta num-tabular">
                        <span>{m.senderName}</span>
                        <span>{formatTimeHHMM(getMinuteOfDay(m.virtualMinute))}</span>
                        {m.isPlayer && <span>· 已讀</span>}
                      </span>
                      <div className={`s3-msg-bubble ${m.isPlayer ? 'is-self' : 'is-other'}`}>
                        {m.text}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {activeBooking && (
          <div className="s3-msg-booking-banner">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <CalendarHeart size={14} color="#9DBCD8" />
              已約定 Day {activeBooking.scheduledDay} {formatTimeHHMM(activeBooking.scheduledMinute)} 前往 {localizeMapName(activeBooking.location)}
            </span>
          </div>
        )}

        <div className="s3-msg-composer">
          <div className="s3-msg-composer-hint">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Send size={11} color="#E5A9BD" /> 選擇話題回覆
            </span>
            <span>{deviceOrigin === 'computer' ? '筆電／桌面端同步' : '手機端同步'}</span>
          </div>

          {activeThread.id === 'boys_group' && (
            <div className="s3-msg-actions-row">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                data-testid="phone-boys-dynamic-btn"
                onClick={() => startDynamicBoysGroupChat(deviceOrigin)}
              >
                群聊日常 (15m)
              </button>
              {(() => {
                const qvbUnlocked = isFeatureUnlocked('qvb_meme', gameState, accountMeta, developerMode);
                return (
                  <button
                    type="button"
                    className={`btn btn-sm ${!qvbUnlocked ? 'is-feature-locked' : ''}`}
                    onClick={() => {
                      if (!qvbUnlocked) {
                        notifyLockedFeature('qvb_meme');
                        return;
                      }
                      triggerFirstUseGuideIfNeeded('qvb_meme');
                      startGroupScene('boys.qvb.02', deviceOrigin);
                    }}
                  >
                    {!qvbUnlocked && <Lock size={12} style={{ marginRight: 4, verticalAlign: 'middle' }} />}
                    提及 QVB
                  </button>
                );
              })()}
              {selectNgPlusScene(gameState, { contextMode: 'boys_group' }) && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => startNgPlusScene({ contextMode: 'boys_group', deviceOrigin })}
                >
                  NG+ 群聊
                </button>
              )}
              {resolveFlag(gameState, 'war1_ready') === true && (
                <button
                  type="button"
                  className="btn btn-sm badge-warn"
                  onClick={() => startGroupScene('boys.war.01', deviceOrigin)}
                >
                  群組衝突事件 1
                </button>
              )}
              {resolveFlag(gameState, 'rejoin_wait_elapsed') === true && (
                <button
                  type="button"
                  className="btn btn-sm btn-sky"
                  onClick={() => startGroupScene('boys.war.rejoin', deviceOrigin)}
                >
                  申請重返群組
                </button>
              )}
            </div>
          )}

          {activeThread.id === 'opt_in_group' && (
            <div className="s3-msg-actions-row">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                data-testid="phone-optin-group-btn"
                onClick={() => startOptInRemoteGroupChat(deviceOrigin)}
              >
                開啟跨海三人視訊／群聊 (10m)
              </button>
            </div>
          )}

          {activeThread.id === 'vex_team' && (
            <div style={{ fontSize: 11.5, color: 'var(--text-light-muted)' }}>
              週四 16:15 VEX 實驗室集訓公告群組（目前無待回覆的額外事件）。
            </div>
          )}

          {dmChar && (() => {
            const phoneStory = getCharacterStoryStatus(gameState, dmChar, evaluateConditions, 'phone');
            const phoneArcs = getAvailableOptionalArcChapters(gameState, dmChar, 'phone');
            const phoneNgPlus = selectNgPlusScene(gameState, { characterId: dmChar, contextMode: 'phone' });
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {phoneStory.hint && (
                  <div
                    style={{
                      fontSize: 11,
                      padding: '4px 8px',
                      borderRadius: 6,
                      background: phoneStory.hasNewStory
                        ? 'rgba(229, 169, 189, 0.22)'
                        : 'rgba(255, 247, 236, 0.08)',
                      color: phoneStory.hasNewStory ? '#F7C9D7' : 'var(--text-light-muted)'
                    }}
                  >
                    {phoneStory.hasNewStory ? '★ ' : '提示：'}{phoneStory.hint}
                  </div>
                )}
                <div className="s3-msg-actions-row">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    disabled={!getEligibleStageChat(gameState, dmChar, evaluateConditions, {contextMode:'phone'}).scene}
                    onClick={() => talkToNpc(dmChar, 'stage_chat', 'phone', deviceOrigin)}
                  >
                    隨意聊聊（5 分鐘）
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-sky"
                    disabled={!['route_next','route_finale'].includes(phoneStory.actionKind)}
                    data-testid={`msg-story-${dmChar}`}
                    onClick={() => talkToNpc(dmChar, phoneStory.actionKind === 'route_finale' ? 'route_finale' : 'route_next', 'phone', deviceOrigin)}
                  >
                    {phoneStory.actionKind === 'route_finale' ? '★ 視訊告別' : phoneStory.actionKind === 'route_next' ? (dmChar === 'melody' && !gameState.completedScenes['melody.route.01'] ? (melodyReplied(gameState) ? '★ 繼續和 Melody 聊天' : '★ 回覆 Melody 的訊息') : `★ 繼續與 ${activeThread.title.replace(/（.*?）/g, '')} 的故事`) : '查看專屬對話'}
                  </button>
                  {(phoneStory.needsOuting || phoneStory.actionKind === 'route_finale') && onOpenContactProfile && (
                    <button
                      type="button"
                      className="btn btn-sm badge-sakura"
                      onClick={() => onOpenContactProfile(dmChar)}
                    >
                      📅 直接約她見面
                    </button>
                  )}
                  {phoneArcs.map((arcInfo) => (
                    <button
                      key={arcInfo.nextScene.id}
                      type="button"
                      className="btn btn-sm badge-sakura"
                      onClick={() =>
                        startOptionalArcChapter(arcInfo.nextScene.id, {
                          contextMode: 'phone',
                          deviceOrigin
                        })
                      }
                    >
                      支線：{arcInfo.arc.title} ({arcInfo.chapterNumber}/{arcInfo.totalChapters})
                    </button>
                  ))}
                  {phoneNgPlus && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        startNgPlusScene({
                          characterId: dmChar,
                          contextMode: 'phone',
                          deviceOrigin
                        })
                      }
                    >
                      NG+ 傳訊
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    );
  };

  if (layout === 'phone') {
    return (
      <div className="s3-msg-root is-phone" data-testid="messages-client">
        {phoneView === 'inbox' ? renderSidebar() : renderChat()}
      </div>
    );
  }

  return (
    <div className="s3-msg-root is-desktop" data-testid="messages-client">
      {renderSidebar()}
      {renderChat()}
    </div>
  );
}
