import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { CHARACTER_BY_ID, CORE_ROMANCE_CANDIDATES } from '@hsiabo/content';
import { BookOpen, CalendarClock, Gamepad2, Play, Trophy } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { AssetImage } from './components/AssetImage';
import { BrandSlot } from './components/BrandSlot';
import './landing-galge.css';

const CAST_TAGS: Record<string, { tagline: string; role: string; accent: string }> = {
  qvb: { tagline: 'The Meaning of 🙂', role: '同班同學 · 簡短文字與微妙表情', accent: 'var(--char-qvb)' },
  big_c: { tagline: 'More Than a Punchline', role: '同班同學 · 嘴硬笑鬧與日常反差', accent: 'var(--char-big_c)' },
  big_a: { tagline: 'Someone Who Listens', role: '同班同學 · 「欸你」開場與細膩傾聽', accent: 'var(--char-big_a)' },
  gia: { tagline: 'More Than Robotics', role: '跨校交流 · 日常生活感（虛構同儕）', accent: 'var(--char-gia)' },
  jj: { tagline: 'Never a Boring Day', role: '跨校好友 · MUN 雙人代表搭檔', accent: 'var(--char-jj)' },
  big_j: { tagline: 'Across the Distance', role: '日本舊識 · 無厘頭問題與跨國通話', accent: 'var(--char-big_j)' },
  melody: { tagline: 'Beyond the Screen', role: '日本舊識 · 崩鐵攻略與省錢共鳴', accent: 'var(--char-melody)' }
};

/** Hero line-up (left → right). Center is the protagonist. */
const HERO_LINEUP: { id: string; depth: 'far' | 'mid' | 'front' }[] = [
  { id: 'qvb', depth: 'mid' },
  { id: 'hsiabo', depth: 'front' },
  { id: 'big_a', depth: 'mid' },
  { id: 'jj', depth: 'far' }
];

const OPENING_LINES = [
  '鬧鐘已經響第二輪了。窗外天早就亮透，開學早上的空氣涼得讓人完全不想離開棉被。',
  '——但今天，是高一春季的第一天。'
];

const FEATURES = [
  { icon: CalendarClock, title: '行動推進式日常', text: '時間只在移動、上課與重要抉擇時推進，每條行程都有後果。' },
  { icon: BookOpen, title: 'Galgame 多重演出', text: '手機訊息、群組社交與全螢幕對話演出，立繪與 CG 完整呈現。' },
  { icon: Gamepad2, title: '五款校園小遊戲', text: 'Rizz 回頭觀察、單字、文學 Annotation、VEX 與 MUN。' },
  { icon: Trophy, title: '32 種結局與記憶架', text: '70 件紀念物、21 項成就、New Game+，十條時間線。' }
];

function usePetals(count: number) {
  return useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const r = (n: number) => {
          const x = Math.sin((i + 1) * 9301 + n * 49297) * 233280;
          return x - Math.floor(x);
        };
        return {
          key: i,
          style: {
            '--x': `${(r(1) * 100).toFixed(1)}%`,
            '--s': `${(8 + r(2) * 12).toFixed(1)}px`,
            '--d': `${(9 + r(3) * 9).toFixed(1)}s`,
            '--delay': `${(-r(4) * 18).toFixed(1)}s`,
            '--drift': `${(-60 + r(5) * 160).toFixed(0)}px`,
            '--rot': `${(r(6) * 360).toFixed(0)}deg`
          } as CSSProperties
        };
      }),
    [count]
  );
}

function useTypewriter(lines: string[], speedMs = 55) {
  const [lineIdx, setLineIdx] = useState(0);
  const [chars, setChars] = useState(0);
  const reduced =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (reduced) {
      setChars(lines[lineIdx].length);
      return;
    }
    if (chars < lines[lineIdx].length) {
      const t = window.setTimeout(() => setChars((c) => c + 1), speedMs);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      setLineIdx((i) => (i + 1) % lines.length);
      setChars(0);
    }, 2600);
    return () => window.clearTimeout(t);
  }, [chars, lineIdx, lines, speedMs, reduced]);

  return { text: lines[lineIdx].slice(0, chars), done: chars >= lines[lineIdx].length };
}

export function LandingPage() {
  const navigateTo = useGameStore((s) => s.navigateTo);
  const setPlayScreen = useGameStore((s) => s.setPlayScreen);
  const user = useGameStore((s) => s.user);
  const slots = useGameStore((s) => s.slots);
  const heroRef = useRef<HTMLElement>(null);
  const petals = usePetals(22);
  const { text, done } = useTypewriter(OPENING_LINES);

  const handlePlay = () => {
    setPlayScreen(user?.inviteRedeemed ? 'menu' : 'invite');
    navigateTo('play');
  };

  // Gentle mouse parallax (disabled automatically by CSS under reduced motion).
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', (((e.clientX - rect.left) / rect.width) * 2 - 1).toFixed(3));
    el.style.setProperty('--my', (((e.clientY - rect.top) / rect.height) * 2 - 1).toFixed(3));
  };

  return (
    <div className="landing-shell lg-shell">
      <header className="lg-nav">
        <nav className="lg-nav-links">
          <a href="#features">特色</a>
          <a href="#cast">角色</a>
          <a href="#downloads">桌面版</a>
        </nav>
      </header>

      <section className="lg-hero" ref={heroRef} onPointerMove={onMove} aria-label="Hsiabo's Harem title screen">
        <div className="lg-bg" aria-hidden="true">
          <AssetImage logicalKey="backgrounds/vn/school_entrance_day.webp" alt="" className="lg-bg-img" />
        </div>
        <div className="lg-grade" aria-hidden="true" />
        <div className="lg-rays" aria-hidden="true" />
        <div className="lg-petals" aria-hidden="true">
          {petals.map((p) => (
            <i key={p.key} style={p.style} />
          ))}
        </div>

        <div className="lg-cast" aria-hidden="true">
          {HERO_LINEUP.map((c, i) => (
            <div key={c.id} className={`lg-cast-slot lg-${c.depth}`} style={{ '--i': i } as CSSProperties}>
              <AssetImage logicalKey={`characters/${c.id}/vn/neutral.png`} alt="" className="lg-portrait" />
            </div>
          ))}
        </div>

        <div className="lg-title">
          <h1 className="lg-logo">
            <BrandSlot
              logicalId="ui/brand/logo_primary.png"
              alt="Hsiabo's Harem"
              className="lg-logo-img"
              fallback={<span className="lg-logo-text">Hsiabo&apos;s Harem</span>}
            />
          </h1>
        </div>

        <div className="lg-lower-stack">
          <div className="lg-cta-row">
            <button type="button" className="lg-start" data-testid="landing-play-btn" onClick={handlePlay}>
              <Play size={17} /> START{slots.length > 0 ? ` · 進入遊戲 (${slots.length})` : ' · 進入遊戲'}
            </button>
          </div>

          <div className="lg-dialogue" role="presentation">
            <span className="lg-dialogue-name">Hsiabo</span>
            <p>
              {text}
              <span className="lg-caret" aria-hidden="true" style={{ opacity: done ? 1 : 0.0 }}>
                ▾
              </span>
            </p>
          </div>
        </div>

        <a href="#cast" className="lg-scroll" aria-label="下滑或點擊查看登場角色">
          <span className="lg-scroll-label">Scroll · 角色</span>
          <svg
            className="lg-scroll-curly"
            viewBox="0 0 32 52"
            width="24"
            height="38"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M16 3 C24 7, 24 16, 15 19 C8 21, 9 12, 16 13 C23 14, 22 25, 16 32 L16 45"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M10 40 L16 47 L22 40"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </a>
      </section>

      <main className="lg-main">
        <section id="features" className="lg-features lg-reveal">
          {FEATURES.map((f) => (
            <div key={f.title} className="lg-feature">
              <f.icon size={20} />
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </section>

        <section id="cast" className="lg-reveal">
          <header className="lg-section-head">
            <h2>登場虛構角色</h2>
            <span>7 名核心路線與跨海交流角色</span>
          </header>
          <div className="lg-cast-grid">
            {CORE_ROMANCE_CANDIDATES.map((charId, i) => {
              const c = CHARACTER_BY_ID[charId];
              const info = CAST_TAGS[charId];
              return (
                <article
                  key={charId}
                  className="lg-card"
                  style={{ '--accent': info.accent, '--i': i } as CSSProperties}
                >
                  <div className="lg-card-art">
                    <AssetImage logicalKey={`characters/${charId}/vn/neutral.png`} alt={c.displayName} />
                  </div>
                  <strong>{c.displayName}</strong>
                  <span className="lg-card-tag">{info.tagline}</span>
                  <span className="lg-card-role">{info.role}</span>
                </article>
              );
            })}
          </div>
        </section>

        <section id="downloads" className="lg-download lg-reveal">
          <div>
            <h3>桌面原生版（macOS / Windows · 開發中）</h3>
            <p>網頁預覽版存檔可於本機留存；完整桌面版本與高解析最終美術將於後續里程碑登場。</p>
          </div>
          <div className="lg-download-btns">
            <button type="button" className="btn btn-sm" disabled>
              macOS (Coming Soon)
            </button>
            <button type="button" className="btn btn-sm" disabled>
              Windows (Coming Soon)
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
