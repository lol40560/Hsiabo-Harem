import { useEffect, useMemo, useState } from 'react';
import { CHARACTER_BY_ID, type CharacterId } from '@hsiabo/content';
import {
  formatTimeHHMM,
  getAllRelationshipSummaries,
  getAvailableCoPresentCampusScenes,
  getDayIndex,
  getMinuteOfDay,
  getNpcSchedules,
  resolveFlag
} from '@hsiabo/game-core';
import { HeartHandshake, MapPin, MessageSquareHeart, Sparkles, UserRound, Users, X } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';
import { localizeMapName } from '../hudLocalization';
import { HeartGauge } from '../kawaii/Kawaii';
import { resolveMapBackgroundKey } from '../modals/saveThumbnail';
import './character-select.css';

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
  acquaintances: '日常點頭之交',
  friends: '熟悉同學',
  close_friends: '摯友並肩',
  mutual_interest: '互有好感',
  dating: '約會互動中',
  relationship: '特別羈絆',
  route_closed: '保持距離'
};

const CHAR_BIO_ZH: Record<string, string> = {
  qvb: '同班同學，總是用簡短字句與細微神情傳達心意。',
  big_c: '嘴上總是不饒人，卻在關鍵時刻最挺朋友的同班夥伴。',
  big_a: '習慣用「欸你」開啟話題，細心又懂得傾聽的同班同學。',
  gia: '跨校交流夥伴，總是帶著 VEX 機械討論的熱情與自然生活感。',
  jj: '跨校好友與模擬聯合國（MUN）雙人代表搭檔，冷靜可靠。',
  big_j: '遠在日本的舊識好友，無厘頭發言裡藏著老友的默契。',
  melody: '日本舊識好友，擅長崩鐵攻略分享與生活上的溫柔體貼。'
};

export function CharacterSelectOverlay() {
  const gameState = useGameStore((s) => s.gameState);
  const developerMode = useGameStore((s) => s.developerMode);
  const closeModal = useGameStore((s) => s.closeModal);
  const openModal = useGameStore((s) => s.openModal);
  const talkToNpc = useGameStore((s) => s.talkToNpc);
  const startMixedCampusScene = useGameStore((s) => s.startMixedCampusScene);

  const npcsHere = useMemo(() => {
    if (!gameState) return [];
    return getNpcSchedules(gameState).filter((n) => n.mapId === gameState.currentMapId);
  }, [gameState]);

  const [selectedId, setSelectedId] = useState<string>('');

  useEffect(() => {
    if (npcsHere.length === 0) {
      setSelectedId('');
      return;
    }
    if (!npcsHere.some((n) => n.characterId === selectedId)) {
      setSelectedId(npcsHere[0].characterId);
    }
  }, [npcsHere, selectedId]);

  if (!gameState) return null;

  const day = getDayIndex(gameState.virtualMinute);
  const minuteOfDay = getMinuteOfDay(gameState.virtualMinute);
  const bgKey = resolveMapBackgroundKey(gameState.currentMapId, minuteOfDay);
  const locationLabel = localizeMapName(gameState.currentMapId);
  const mixedScenes = getAvailableCoPresentCampusScenes(gameState);

  const selectedNpc = npcsHere.find((n) => n.characterId === selectedId) ?? npcsHere[0] ?? null;
  const charDef = selectedNpc ? CHARACTER_BY_ID[selectedNpc.characterId as CharacterId] : null;
  const summary = selectedNpc
    ? getAllRelationshipSummaries(gameState).find((s) => s.characterId === selectedNpc.characterId) ?? null
    : null;
  const rel = selectedNpc ? gameState.relationships[selectedNpc.characterId as CharacterId] : null;
  const hasPortrait = Boolean(charDef?.hasPortrait);
  const portraitKey = selectedNpc
    ? hasPortrait
      ? `characters/${selectedNpc.characterId}/vn/neutral.png`
      : `characters/${selectedNpc.characterId}/chibi_idle.png`
    : bgKey;

  const qvbStatus = resolveFlag(gameState, 'qvb.stage');
  const stageDesc =
    selectedNpc?.characterId === 'qvb' && qvbStatus
      ? `目前階段：${String(qvbStatus)}`
      : null;

  return (
    <section
      className="s3-char-select-root"
      data-material="galgame-stage"
      data-testid="character-select-overlay"
      aria-label="場內人物交流"
    >
      <AssetImage logicalKey={bgKey} alt={locationLabel} className="s3-char-select-bg" />
      <div className="s3-char-select-scrim" aria-hidden="true" />

      <header className="s3-char-select-header">
        <div className="s3-char-select-loc">
          <MapPin size={15} color="#E5A9BD" />
          <span>{locationLabel}</span>
          <span style={{ opacity: 0.72, fontWeight: 500 }}>
            · Day {day} {formatTimeHHMM(minuteOfDay)}
          </span>
        </div>

        <button
          type="button"
          className="s3-char-select-close"
          data-testid="modal-close-btn"
          onClick={closeModal}
        >
          <X size={15} />
          <span>返回地圖 (Esc)</span>
        </button>
      </header>

      {!selectedNpc ? (
        <div className="s3-char-empty">
          <Users size={34} color="#E5A9BD" />
          <h3 style={{ margin: 0 }}>這個時段場內暫時沒有熟人</h3>
          <p style={{ margin: 0, fontSize: '0.86rem', color: 'rgba(255,247,236,0.82)', lineHeight: 1.55 }}>
            夥伴們正依照課表或社團日程各自行動中。你可以透過日記手帳或地圖查看大家的去向。
          </p>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" className="btn btn-primary" onClick={() => openModal('map')}>
              查看校園地圖
            </button>
            <button type="button" className="btn btn-secondary" onClick={closeModal}>
              返回畫面
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="s3-char-select-stage">
            <div className="s3-char-portrait-wrap">
              <AssetImage
                logicalKey={portraitKey}
                alt={selectedNpc.displayName}
                className="s3-char-portrait-img"
              />
            </div>

            <div className="s3-char-card">
              <div className="s3-char-title-row">
                <h2>{charDef?.displayName ?? selectedNpc.displayName}</h2>
                {summary && rel && (
                  <span className="s3-char-bond-pill">
                    <HeartHandshake size={13} />
                    <span>
                      {STAGE_LABEL_ZH[summary.stage] ?? '日常相處'}
                      {developerMode ? ` (${rel.cp})` : ''}
                    </span>
                  </span>
                )}
              </div>

              {summary && (
                <div className="k-char-hearts-row">
                  <HeartGauge
                    value={HEARTS_BY_STAGE[summary.stage] ?? 1}
                    label={`羈絆：${STAGE_LABEL_ZH[summary.stage] ?? '日常相處'}`}
                  />
                </div>
              )}

              <div className="s3-char-activity">
                <Sparkles size={14} color="#E8C65B" />
                <span>{selectedNpc.activityLabel}</span>
                {stageDesc && <span style={{ opacity: 0.78 }}>· {stageDesc}</span>}
              </div>

              <p className="s3-char-bio">
                {CHAR_BIO_ZH[selectedNpc.characterId] ??
                  `${selectedNpc.displayName} 目前正在 ${locationLabel}，可以上前打個招呼聊聊近況。`}
              </p>

              <div className="s3-char-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  data-testid={`char-select-talk-${selectedNpc.characterId}`}
                  onClick={() => {
                    closeModal();
                    talkToNpc(selectedNpc.characterId, 'stage_chat', 'in_person', 'world');
                  }}
                >
                  <MessageSquareHeart size={16} />
                  <span>上前搭話</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  data-testid="char-select-profile-btn"
                  onClick={() => openModal('social')}
                >
                  <UserRound size={15} />
                  <span>開啟聯絡人檔案</span>
                </button>
                {mixedScenes.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-sky"
                    data-testid="char-select-group-btn"
                    onClick={() => {
                      closeModal();
                      startMixedCampusScene(mixedScenes[0].id);
                    }}
                  >
                    <Users size={15} />
                    <span>群體互動：{mixedScenes[0].title}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="s3-char-dock" role="listbox" aria-label="同場人物切換">
            {npcsHere.map((npc) => {
              const npcDef = CHARACTER_BY_ID[npc.characterId as CharacterId];
              const thumbKey = npcDef?.hasPortrait
                ? `characters/${npc.characterId}/vn/neutral.png`
                : `characters/${npc.characterId}/chibi_idle.png`;
              return (
                <button
                  key={npc.characterId}
                  type="button"
                  role="option"
                  aria-selected={npc.characterId === selectedNpc.characterId}
                  className={`s3-char-chip ${npc.characterId === selectedNpc.characterId ? 'active' : ''}`}
                  data-testid={`char-select-chip-${npc.characterId}`}
                  onClick={() => setSelectedId(npc.characterId)}
                >
                  <AssetImage logicalKey={thumbKey} alt={npc.displayName} className="s3-char-chip-avatar" />
                  <span>{npc.displayName}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
