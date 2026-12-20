import { useEffect } from 'react';
import { CHARACTER_BY_ID } from '@hsiabo/content';
import { MessageCircleHeart, Sparkles, UserPlus } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { AssetImage } from './AssetImage';
import './character-intro-card.css';

const CHARACTER_ROLE_TAGLINES: Record<string, { role: string; tagline: string; accent: string }> = {
  qvb: {
    role: '同班同學 · 校園焦點',
    tagline: '直率又自帶氣場，總是能一眼看穿你在想什麼。',
    accent: '#E57A9E'
  },
  big_c: {
    role: '同班同學 · 幹練溫柔',
    tagline: '條理分明、總在關鍵時刻拉你一把的可靠夥伴。',
    accent: '#9A84C8'
  },
  big_a: {
    role: '同班同學 · 活力直球',
    tagline: '笑點低又超講義氣，有她在的地方絕不會冷場。',
    accent: '#E69F5C'
  },
  gia: {
    role: '跨校 VEX 夥伴 · 細膩觀察家',
    tagline: '安靜卻敏銳，總能注意到別人忽略的小細節。',
    accent: '#78A9C8'
  },
  jj: {
    role: '模聯搭檔 · 理性思辨',
    tagline: '邏輯滿點的 MUN 戰友，認真起來比誰都可靠。',
    accent: '#68B29A'
  },
  big_j: {
    role: '日本交換生 · 跨海吐槽役',
    tagline: '隔著螢幕也能精準吐槽你的遠距毒舌好朋友。',
    accent: '#D882A8'
  },
  melody: {
    role: '日本崩鐵夥伴 · 深夜連線',
    tagline: '陪你刷星瓊、聊心事的跨海同好。',
    accent: '#8C9EE8'
  }
};

export function CharacterIntroCard() {
  const pendingId = useGameStore((s) => s.pendingIntroCharacterId);
  const dismissIntroCard = useGameStore((s) => s.dismissIntroCard);

  useEffect(() => {
    if (!pendingId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dismissIntroCard();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingId, dismissIntroCard]);

  if (!pendingId) return null;

  const char = CHARACTER_BY_ID[pendingId];
  if (!char) return null;

  const meta = CHARACTER_ROLE_TAGLINES[pendingId] ?? {
    role: '主要角色',
    tagline: '一段新的校園日常交會就此展開。',
    accent: '#E5A9BD'
  };

  const portraitKey = `characters/${pendingId}/vn/neutral.png`;

  return (
    <div
      className="char-intro-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`初次遇見 ${char.displayName}`}
      data-testid="character-intro-card"
      onClick={dismissIntroCard}
    >
      <div
        className="char-intro-card"
        style={{ '--intro-accent': meta.accent } as React.CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="char-intro-portrait-col">
          <div className="char-intro-portrait-glow" aria-hidden="true" />
          <AssetImage
            logicalKey={portraitKey}
            alt={char.displayName}
            className="char-intro-portrait-img"
          />
        </div>

        <div className="char-intro-info-col">
          <div className="char-intro-eyebrow">
            <Sparkles size={13} />
            <span>NEW ENCOUNTER · 初次相遇</span>
          </div>

          <h2 className="char-intro-name">{char.displayName}</h2>
          <div className="char-intro-role">{meta.role}</div>
          <p className="char-intro-tagline">{meta.tagline}</p>

          <div className="char-intro-unlock-badges">
            <span className="char-intro-badge">
              <UserPlus size={13} /> 已加入聯絡人
            </span>
            <span className="char-intro-badge is-dm">
              <MessageCircleHeart size={13} /> 私訊解鎖
            </span>
          </div>

          <button
            type="button"
            className="btn btn-primary char-intro-cta"
            data-testid="character-intro-dismiss"
            onClick={dismissIntroCard}
          >
            繼續劇情
          </button>
        </div>
      </div>
    </div>
  );
}
