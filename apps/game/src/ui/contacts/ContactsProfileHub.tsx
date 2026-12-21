import { useState } from 'react';
import {
  BIRTHDAYS_CONFIG,
  CHARACTER_BY_ID,
  MEMORIES_BY_ID,
  SCENES_BY_ID,
  type CharacterId
} from '@hsiabo/content';
import {
  evaluateConditions,
  evaluateDeviceAccess,
  getAllRelationshipSummaries,
  getAvailableOutingsForCharacter,
  getCharacterStoryStatus,
  getDayIndex, getEventsForDay, formatTimeHHMM,
  getMinuteOfDay,
  getNpcSchedules
} from '@hsiabo/game-core';
import {
  BookHeart,
  CalendarPlus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gift,
  Lock,
  MapPin,
  MessageCircle,
  Play,
  Sparkles
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';
import { isFeatureUnlocked } from '../featureGates';
import { localizeMapName, localizeSceneTitle } from '../hudLocalization';
import { HeartGauge } from '../kawaii/Kawaii';
import './contacts-profile.css';

const HEARTS_BY_STAGE: Record<string, number> = {
  acquaintances: 1,
  friends: 2,
  close_friends: 3,
  mutual_interest: 3.5,
  dating: 4,
  relationship: 5,
  route_closed: 0.5
};

const STAGE_LABEL_ZH: Record<string, string> = {
  acquaintances: '點頭之交',
  friends: '朋友',
  close_friends: '摯友',
  mutual_interest: '互有好感',
  dating: '約會中',
  relationship: '正式交往',
  route_closed: '保持距離'
};

const CHAR_ACCENT: Record<string, string> = {
  qvb: 'var(--char-qvb)',
  big_c: 'var(--char-big_c)',
  big_a: 'var(--char-big_a)',
  gia: 'var(--char-gia)',
  jj: 'var(--char-jj)',
  big_j: 'var(--char-big_j)',
  melody: 'var(--char-melody)'
};

const CHAR_ROLE_SUBTITLE: Record<string, string> = {
  qvb: '同班同學 · 簡短文字與微妙表情',
  big_c: '同班同學 · 嘴硬笑鬧與日常反差',
  big_a: '同班同學 · 「欸你」開場與細膩傾聽',
  gia: '跨校交流 · VEX 與日常生活感',
  jj: '跨校好友 · MUN 雙人代表搭檔',
  big_j: '日本舊識 · 無厘頭提問與跨國通話',
  melody: '日本舊識 · 崩鐵攻略與省錢共鳴'
};

function describeBondQualitatively(stage: string, trust: number, familiarity: number, awkwardness: number): string {
  if (stage === 'route_closed') return '彼此曾出現摩擦，目前先留給雙方冷靜空間。';
  if (stage === 'relationship') return '已經確定彼此的心意，無論課業或日常都能放心分享。';
  if (stage === 'dating') return '正處在約會與相處升溫的階段，每次見面都格外令人期待。';
  if (stage === 'mutual_interest') return '彼此都有說不出口卻心照不宣的好感與默契。';
  if (stage === 'close_friends') return '相當信任彼此的摯友，連小秘密或煩惱都能自然吐露。';
  if (stage === 'friends') {
    return awkwardness >= 25
      ? '已是常聊天的朋友，偶爾還有點抓不準距離感。'
      : '已經熟絡起來，下課或傳訊聊起天來很自在。';
  }
  if (familiarity >= 20 || trust >= 20) {
    return '比剛開學時熟了一些，再多互動幾次就能成為好朋友。';
  }
  return '目前還只是同圈子裡的點頭之交，還有很多方面等待了解。';
}

export interface ContactsProfileHubProps {
  variant: 'phone' | 'desktop';
  initialCharId?: CharacterId;
  onMessageCharacter?: (charId: CharacterId) => void;
}

export function ContactsProfileHub({
  variant,
  initialCharId = 'qvb',
  onMessageCharacter
}: ContactsProfileHubProps) {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const developerMode = useGameStore((s) => s.developerMode);
  const talkToNpc = useGameStore((s) => s.talkToNpc);
  const bookOuting = useGameStore((s) => s.bookOuting);
  const replaySceneReadOnly = useGameStore((s) => s.replaySceneReadOnly);
  const openModal = useGameStore((s) => s.openModal);
  const closeModal = useGameStore((s) => s.closeModal);
  const moveToMap = useGameStore((s) => s.moveToMap);
  const setSelectedThreadId = useGameStore((s) => s.setSelectedThreadId);
  const notifyLockedFeature = useGameStore((s) => s.notifyLockedFeature);
  const triggerFirstUseGuideIfNeeded = useGameStore((s) => s.triggerFirstUseGuideIfNeeded);

  const [selectedChar, setSelectedChar] = useState<CharacterId>(initialCharId);
  const [phoneStep, setPhoneStep] = useState<'list' | 'profile'>('list');
  const [showInviteDrawer, setShowInviteDrawer] = useState(false);
  const [showBondDetails, setShowBondDetails] = useState(false);

  if (!gameState) return null;

  const day = getDayIndex(gameState.virtualMinute);
  const minuteOfDay = getMinuteOfDay(gameState.virtualMinute);
  const slot = (date:number) => {
    const earliest = gameState.inJapan ? 600 : 990;
    return Math.max(date === day ? minuteOfDay + 30 : 0, earliest,
      ...getEventsForDay(gameState,date).filter(e => e.kind === 'fixed' || e.kind === 'appointment')
        .map(e => e.startMinute + e.durationMinutes + 30));
  };
  const todayTime = slot(day);
  const canBookToday = todayTime <= 1200;
  const displayTime = (t:number) => formatTimeHHMM(t + (gameState.inJapan ? 60 : 0));
  const rels = getAllRelationshipSummaries(gameState);
  const metSet = new Set(gameState.metCharacterIds ?? ['melody']);
  const isCharMet = (charId: string) => developerMode || metSet.has(charId);
  const outingsUnlocked = isFeatureUnlocked('outings', gameState, accountMeta, developerMode);
  const activeRel =
    (isCharMet(selectedChar) ? rels.find((r) => r.characterId === selectedChar) : undefined) ??
    rels.find((r) => isCharMet(r.characterId)) ??
    rels[0];
  const charDef = CHARACTER_BY_ID[activeRel.characterId];
  const accent = CHAR_ACCENT[activeRel.characterId] ?? 'var(--brand-sakura)';
  const sched = getNpcSchedules(gameState).find((s) => s.characterId === activeRel.characterId);
  const activeStoryStatus = getCharacterStoryStatus(
    gameState,
    activeRel.characterId,
    evaluateConditions,
    'in_person'
  );
  const outings = getAvailableOutingsForCharacter(gameState, activeRel.characterId);
  const deviceAccess = evaluateDeviceAccess(gameState);

  const sharedMemories = gameState.inventory.ownedMemoryIds
    .map((id) => MEMORIES_BY_ID[id])
    .filter((m) => m && m.character === activeRel.characterId);

  const completedScenes = Object.keys(gameState.completedScenes)
    .map((sid) => SCENES_BY_ID[sid])
    .filter((sc) => sc && sc.character === activeRel.characterId);

  const birthdayText = activeRel.birthdayDisclosed
    ? (BIRTHDAYS_CONFIG.characters as Record<string, string>)[activeRel.characterId] ?? null
    : null;

  const handleOpenMessage = () => {
    const threadId = `dm_${activeRel.characterId}`;
    setSelectedThreadId(threadId);
    if (onMessageCharacter) {
      onMessageCharacter(activeRel.characterId);
      return;
    }
    if (deviceAccess.phone.allowed) {
      openModal('phone', { phoneApp: 'messages' });
    } else if (deviceAccess.computer.allowed) {
      openModal('computer', { computerApp: 'messages' });
    }
  };

  const renderRoster = () => (
    <div className="s3-contact-roster s3-scroll-thin" role="listbox" aria-label="人物聯絡人清單">
      {rels.map((r) => {
        const met = isCharMet(r.characterId);
        const isSel = met && r.characterId === activeRel.characterId;
        const cAccent = CHAR_ACCENT[r.characterId] ?? 'var(--brand-sakura)';
        const thread = gameState.messages.threads[`dm_${r.characterId}`];
        return (
          <button
            key={r.characterId}
            type="button"
            role="option"
            aria-selected={isSel}
            data-testid={`contact-item-${r.characterId}`}
            data-feature-locked={!met ? 'true' : undefined}
            className={`s3-contact-item ${isSel && variant === 'desktop' ? 'is-selected' : ''} ${!met ? 'is-feature-locked' : ''}`}
            style={{ '--char-accent': cAccent } as React.CSSProperties}
            onClick={() => {
              if (!met) {
                notifyLockedFeature('social', '在劇情中正式結識後，即可解鎖這位角色的檔案。');
                return;
              }
              setSelectedChar(r.characterId);
              setShowInviteDrawer(false);
              if (variant === 'phone') setPhoneStep('profile');
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <div className="s3-contact-thumb" style={!met ? { display: 'grid', placeItems: 'center' } : undefined}>
                {met ? (
                  <AssetImage
                    logicalKey={`characters/${r.characterId}/vn/neutral.png`}
                    alt={CHARACTER_BY_ID[r.characterId].displayName}
                    style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: '50% 100%' }}
                  />
                ) : (
                  <Lock size={16} opacity={0.6} />
                )}
              </div>
              <div style={{ minWidth: 0 }}>
                <strong style={{ fontSize: 13.5, display: 'block' }}>
                  {met ? CHARACTER_BY_ID[r.characterId].displayName : '???'}
                  {met && getCharacterStoryStatus(gameState, r.characterId, evaluateConditions, 'in_person').hasNewStory && (
                    <span style={{ marginLeft: 5, color: '#E5A9BD', fontSize: 11 }} title="有新劇情可推進">★</span>
                  )}
                </strong>
                <div style={{ fontSize: 11, color: 'var(--text-light-muted)' }}>
                  {met ? (
                    <>
                      {STAGE_LABEL_ZH[r.stage] ?? r.stage}
                      {thread && thread.unreadCount > 0 ? ` · ${thread.unreadCount} 則未讀` : ''}
                    </>
                  ) : (
                    '尚未結識'
                  )}
                </div>
              </div>
            </div>
            {met ? (
              <ChevronRight size={15} style={{ opacity: 0.65, flexShrink: 0 }} />
            ) : (
              <Lock size={13} style={{ opacity: 0.55, flexShrink: 0 }} />
            )}
          </button>
        );
      })}
    </div>
  );

  const renderProfile = () => (
    <div
      className="s3-profile-showcase"
      data-testid={`character-profile-${activeRel.characterId}`}
      style={{ '--char-accent': accent } as React.CSSProperties}
    >
      {/* Full-height transparent VN character portrait */}
      <div className="s3-profile-art-stage">
        {variant === 'phone' && (
          <button
            type="button"
            className="btn btn-sm"
            data-testid="contacts-back-list-btn"
            style={{ position: 'absolute', top: 10, right: 10, zIndex: 2 }}
            onClick={() => setPhoneStep('list')}
          >
            <ChevronLeft size={13} /> 名單
          </button>
        )}
        <span className="s3-profile-stage-tag">
          {STAGE_LABEL_ZH[activeRel.stage] ?? activeRel.stage}
        </span>
        <AssetImage
          logicalKey={`characters/${activeRel.characterId}/vn/smile.png`}
          alt={charDef.displayName}
          className="s3-profile-art-img"
        />
      </div>

      {/* Info, Grounded Discovery, Memories & Actions */}
      <div className="s3-profile-info-col s3-scroll-thin">
        <div className="s3-profile-header-block">
          <h3 className="s3-profile-name">{charDef.displayName}</h3>
          <div className="s3-profile-role">
            {CHAR_ROLE_SUBTITLE[activeRel.characterId] ?? '同學與夥伴'}
          </div>
        </div>

        <div className="k-bond-row" data-testid="profile-heart-gauge">
          <HeartGauge value={HEARTS_BY_STAGE[activeRel.stage] ?? 1} label={`關係：${STAGE_LABEL_ZH[activeRel.stage] ?? activeRel.stage}`} />
          <span className="k-sticker is-pink">{STAGE_LABEL_ZH[activeRel.stage] ?? activeRel.stage}</span>
        </div>

        <div className="s3-profile-bond-desc">
          {describeBondQualitatively(
            activeRel.stage,
            activeRel.trust,
            activeRel.familiarity,
            activeRel.awkwardness
          )}
        </div>

        {activeStoryStatus.hint && (
          <div
            style={{
              fontSize: 12,
              padding: '6px 10px',
              borderRadius: 8,
              background: activeStoryStatus.hasNewStory
                ? 'rgba(229, 169, 189, 0.22)'
                : 'rgba(255, 247, 236, 0.08)',
              color: activeStoryStatus.hasNewStory ? '#F7C9D7' : 'var(--text-light-muted)',
              fontWeight: activeStoryStatus.hasNewStory ? 600 : 400
            }}
          >
            {activeStoryStatus.hasNewStory ? '★ ' : '提示：'}{activeStoryStatus.hint}
          </div>
        )}

        <div className="s3-profile-meta-chips">
          <span className="s3-profile-chip">
            <Clock size={11} color="#9DBCD8" />
            {sched?.knownAvailabilityWindow ?? '校園與手機時段'}
          </span>
          {sched?.mapId && (
            <span className="s3-profile-chip">
              <MapPin size={11} color="#E5A9BD" />
              目前：{localizeMapName(sched.mapId)}
            </span>
          )}
          <span className="s3-profile-chip">
            <BookHeart size={11} color="#E5A9BD" />
            互動回憶 {completedScenes.length} 段
          </span>
          <span className="s3-profile-chip">
            <Sparkles size={11} color="#E8C65B" />
            紀念品 {sharedMemories.length} 件
          </span>
          {birthdayText && (
            <span className="s3-profile-chip">🎂 生日 {birthdayText}</span>
          )}
          {activeRel.outcome && (
            <span className="s3-profile-chip">★ 已達成路線結局</span>
          )}
        </div>

        <div className="s3-profile-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            data-testid="profile-message-btn"
            onClick={handleOpenMessage}
          >
            <MessageCircle size={13} />
            {deviceAccess.phone.allowed ? '傳送訊息' : '改用筆電傳訊'}
          </button>
          <button
            type="button"
            className={`btn btn-sky btn-sm ${!outingsUnlocked ? 'is-feature-locked' : ''}`}
            data-testid="profile-invite-toggle-btn"
            onClick={() => {
              if (!outingsUnlocked) {
                notifyLockedFeature('outings');
                return;
              }
              triggerFirstUseGuideIfNeeded('outings');
              setShowInviteDrawer((v) => !v);
            }}
          >
            {outingsUnlocked ? <CalendarPlus size={13} /> : <Lock size={12} />}{' '}
            {showInviteDrawer ? '收起邀約地點' : '約定外出'}
          </button>
          {sched?.availableForTalk ? (
            <button
              type="button"
              className={`btn btn-sm ${activeStoryStatus.hasNewStory ? 'btn-primary' : ''}`}
              onClick={() => {
                closeModal();
                talkToNpc(activeRel.characterId, activeStoryStatus.actionKind, 'in_person');
              }}
            >
              {activeStoryStatus.hasNewStory ? activeStoryStatus.buttonLabel : '當面交談'}
            </button>
          ) : sched?.mapId ? (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                closeModal();
                moveToMap(sched.mapId!, [6, 6]);
              }}
            >
              <MapPin size={12} /> 前往找她
            </button>
          ) : activeStoryStatus.hasNewStory &&
            activeStoryStatus.nextSceneId &&
            SCENES_BY_ID[activeStoryStatus.nextSceneId]?.mode === 'phone' ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                closeModal();
                talkToNpc(activeRel.characterId, activeStoryStatus.actionKind, 'phone');
              }}
            >
              {activeStoryStatus.buttonLabel}
            </button>
          ) : null}
          {activeRel.pendingGiftStage && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => talkToNpc(activeRel.characterId, 'claim_gift')}
            >
              <Gift size={13} /> 收下紀念品
            </button>
          )}
        </div>

        {showInviteDrawer && (
          <div className="s3-profile-section" data-testid="profile-outing-list">
            <div className="s3-profile-section-title">
              <span>可預約同行地點（{canBookToday ? '可約今日或明日' : '預約明日'}）</span>
            </div>
            {outings.map((o) => {
              const minimum = o.sceneId === 'big_j.route.07' ? 900 : 0;
              const todayTime = Math.max(slot(day), minimum), tomorrowTime = Math.max(slot(day+1), minimum);
              const available = (date:number, t:number) => o.eligible && (o.sceneId !== 'qvb.route.06' || (date%7===6 && t<=1020)) &&
                (o.sceneId !== 'big_j.route.07' || t<=1080);
              return (
              <div key={o.sceneId} className="s3-outing-row">
                <div>
                  <strong>{o.sceneId.includes('.route.') ? '★ 主線 · ' + o.title : localizeMapName(o.location)}</strong>
                  <div style={{ fontSize: 10.5, color: 'var(--text-light-muted)' }}>
                    {o.sceneId === 'qvb.route.06' && '星期六下午 · '}
                    {o.sceneId === 'big_j.route.07' && '日本傍晚 · '}
                    {o.minutes}m · {o.costTwd > 0 ? `NT$${o.costTwd}` : '免費'}
                    {!o.eligible && o.blockedReason ? ` · ${o.blockedReason}` : ''}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                  {canBookToday && (
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      disabled={!available(day,todayTime)}
                      onClick={() =>
                        bookOuting({
                          character: activeRel.characterId,
                          sceneId: o.sceneId,
                          day,
                          minuteOfDay: todayTime
                        })
                      }
                    >
                      今日 {displayTime(todayTime)}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={!available(day+1,tomorrowTime)}
                    onClick={() =>
                      bookOuting({
                        character: activeRel.characterId,
                        sceneId: o.sceneId,
                        day: day + 1,
                        minuteOfDay: tomorrowTime
                      })
                    }
                  >
                    {o.attended ? '再約明日' : '預約明日'} {displayTime(tomorrowTime)}
                  </button>
                </div>
              </div>
            ); })}
          </div>
        )}

        <div className="s3-profile-section">
          <div className="s3-profile-section-title">
            <span>共同記憶與紀念品</span>
          </div>
          {sharedMemories.length === 0 && completedScenes.length === 0 ? (
            <div style={{ fontSize: 11.5, color: 'var(--text-light-muted)' }}>
              尚未解鎖專屬紀念物或故事回憶。透過日常對話與約定同行，點滴紀錄會收錄在此。
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {sharedMemories.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {sharedMemories.map((m) => (
                    <span key={m.id} className="s3-profile-chip" title={m.description}>
                      <AssetImage
                        logicalKey={`memory.${m.id}`}
                        alt={m.name}
                        style={{ width: 18, height: 18, objectFit: 'contain' }}
                      />
                      {m.name}
                    </span>
                  ))}
                </div>
              )}
              {completedScenes.slice(0, 4).map((sc) => (
                <div key={sc.id} className="s3-outing-row">
                  <span>{localizeSceneTitle(sc.title)}</span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ padding: '3px 8px', fontSize: 11 }}
                    onClick={() => replaySceneReadOnly(sc.id)}
                  >
                    <Play size={11} /> 回顧
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Qualitative Bond Notes (numeric romance meters hidden from ordinary players) */}
        <div className="s3-profile-section" style={{ padding: '7px 11px' }}>
          <button
            type="button"
            className="bond-stats-toggle"
            style={{ background: 'transparent', color: 'var(--brand-ivory)', padding: 0 }}
            data-testid="bond-stats-toggle"
            onClick={() => setShowBondDetails((v) => !v)}
          >
            <span style={{ fontSize: 12 }}>相處印象與目前狀態</span>
            {showBondDetails ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          {showBondDetails && (
            <div style={{ fontSize: 11.5, color: 'var(--text-light-muted)', lineHeight: 1.55, marginTop: 4 }}>
              <div>目前所在：{sched?.activityLabel ?? '日常行程中'}</div>
              <div>
                默契評估：
                {activeRel.trust >= 40
                  ? '深厚互信'
                  : activeRel.trust >= 20
                  ? '逐步建立信任'
                  : '初識熟悉中'}
              </div>
              {developerMode && (
                <div style={{ marginTop: 4, fontFamily: 'var(--font-mono)', fontSize: 10.5, opacity: 0.78 }}>
                  [DEV] fam={activeRel.familiarity} trust={activeRel.trust} aff={activeRel.affection} awk={activeRel.awkwardness} cp={activeRel.cp}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (variant === 'phone') {
    return (
      <div className="s3-contacts-root is-phone" data-testid="contacts-profile-hub">
        {phoneStep === 'list' ? renderRoster() : renderProfile()}
      </div>
    );
  }

  return (
    <div className="s3-contacts-root is-desktop" data-testid="contacts-profile-hub">
      {renderRoster()}
      {renderProfile()}
    </div>
  );
}
