import { CHARACTER_BY_ID, CORE_ROMANCE_CANDIDATES } from '@hsiabo/content';
import { BookOpen, CalendarClock, Gamepad2, Heart, Monitor, Play, Sparkles, Trophy } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { AssetImage } from './components/AssetImage';
import { BrandSlot } from './components/BrandSlot';

const CAST_TAGS: Record<string, { tagline: string; role: string; accent: string }> = {
  qvb: { tagline: 'The Meaning of 🙂', role: '同班同學 · 簡短文字與微妙表情', accent: 'var(--accent-sky)' },
  big_c: { tagline: 'More Than a Punchline', role: '同班同學 · 嘴硬笑鬧與日常反差', accent: 'var(--accent-sakura)' },
  big_a: { tagline: 'Someone Who Listens', role: '同班同學 · 「欸你」開場與細膩傾聽', accent: 'var(--accent-lavender)' },
  gia: { tagline: 'More Than Robotics', role: '跨校交流 · 日常生活感（虛構同儕）', accent: 'var(--accent-gold)' },
  jj: { tagline: 'Never a Boring Day', role: '跨校好友 · MUN 雙人代表搭檔', accent: 'var(--accent-sky)' },
  big_j: { tagline: 'Across the Distance', role: '日本舊識 · 無厘頭問題與跨國通話', accent: 'var(--accent-sakura)' },
  melody: { tagline: 'Beyond the Screen', role: '日本舊識 · 星旅攻略與省錢共鳴', accent: 'var(--accent-lavender)' }
};

export function LandingPage() {
  const navigateTo = useGameStore((s) => s.navigateTo);
  const setPlayScreen = useGameStore((s) => s.setPlayScreen);
  const user = useGameStore((s) => s.user);
  const slots = useGameStore((s) => s.slots);

  const handlePlay = () => {
    setPlayScreen(user?.inviteRedeemed ? 'menu' : 'invite');
    navigateTo('play');
  };

  return (
    <div className="landing-shell">
      <header className="landing-nav">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BrandSlot
            logicalId="ui/brand/icon_h.png"
            alt="Hsiabo's Harem emblem"
            style={{ width: 30, height: 30, borderRadius: 8, objectFit: 'contain' }}
            fallback={
              <span
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  background: 'linear-gradient(135deg, var(--accent-sakura), var(--accent-lavender))',
                  color: 'var(--bg-midnight)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(229, 169, 189, 0.3)'
                }}
              >
                <Sparkles size={16} />
              </span>
            }
          />
          <BrandSlot
            logicalId="ui/brand/logo_primary.png"
            alt="Hsiabo's Harem"
            style={{ height: 28, width: 'auto', objectFit: 'contain' }}
            fallback={
              <span style={{ fontWeight: 800, fontSize: 18, fontFamily: 'var(--font-display)', color: 'var(--surface-ivory)' }}>
                Hsiabo&apos;s Harem
              </span>
            }
          />
          <span className="badge badge-sakura">Spring Preview</span>
        </div>

        <nav style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <a href="#features" className="btn btn-sm">遊戲特色</a>
          <a href="#cast" className="btn btn-sm">登場角色</a>
          <a href="#downloads" className="btn btn-sm">桌面版預告</a>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            data-testid="landing-play-btn"
            onClick={handlePlay}
          >
            <Play size={14} /> 進入遊戲{slots.length > 0 ? ` (${slots.length})` : ''}
          </button>
        </nav>
      </header>

      <main className="landing-main" style={{ position: 'relative' }}>
        <BrandSlot
          logicalId="ui/brand/splash_school_bg.webp"
          alt=""
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.22,
            pointerEvents: 'none'
          }}
        />
        <section className="hero-showcase" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <span className="badge badge-lavender" style={{ alignSelf: 'flex-start' }}>
              <Heart size={12} /> 校園日常 × Galgame × 2.5D 等距探索
            </span>
            <h1
              style={{
                fontSize: 'clamp(30px, 4.4vw, 48px)',
                margin: 0,
                lineHeight: 1.12,
                fontFamily: 'var(--font-display)',
                letterSpacing: '-0.02em'
              }}
            >
              Born to <span style={{ color: 'var(--accent-sakura)' }}>Rizz.</span>
              <br />
              Forced to <span style={{ color: 'var(--accent-sky)' }}>Annotate.</span>
              <br />
              Destined to <span style={{ color: 'var(--accent-lavender)' }}>Book.</span>
            </h1>
            <p style={{ color: '#ddd5ec', lineHeight: 1.7, margin: 0, fontSize: 15 }}>
              從三月一日的台北晨間臥室出發，穿梭學校教室、VEX 社團與西門町街頭，在課業截稿、
              Rizz 回頭觀察、英文隨堂考與社團競技之間掌握每一分鐘——直到五日日本旅行與 32 種分歧結局的終點。
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
              <button
                type="button"
                className="btn btn-primary"
                data-testid="hero-play-btn"
                onClick={handlePlay}
                style={{ padding: '11px 20px', fontSize: 15 }}
              >
                <Play size={16} /> 立即開始遊玩
              </button>
              <a href="#cast" className="btn" style={{ padding: '11px 18px' }}>
                認識登場角色
              </a>
            </div>
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 12, color: 'var(--text-muted)' }}>
              <span>• 307 場全語境劇情</span>
              <span>• 7 名虛構角色路線</span>
              <span>• 70 項臥室記憶陳列</span>
              <span>• 本機即時自動存檔</span>
            </div>
          </div>

          <div
            style={{
              position: 'relative',
              borderRadius: 22,
              padding: 10,
              background: 'linear-gradient(155deg, rgba(255, 247, 236, 0.14), rgba(229, 169, 189, 0.14))',
              border: '1px solid rgba(255, 247, 236, 0.22)',
              boxShadow: '0 22px 48px rgba(10, 8, 20, 0.45)'
            }}
          >
            <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', background: '#1e1a2e' }}>
              <AssetImage
                logicalKey="ui/title.webp"
                alt="Hsiabo's Harem Key Visual"
                style={{ width: '100%', height: 'auto', display: 'block', aspectRatio: '16 / 10', objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, transparent 55%, rgba(25, 22, 38, 0.88) 100%)'
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: 12,
                  left: 14,
                  right: 14,
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  gap: 10
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: 'var(--accent-sakura)', fontWeight: 700 }}>DAY 1 · MONDAY 07:00</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--surface-ivory)' }}>
                    高一春季學期 · 本機完整可玩預覽
                  </div>
                </div>
                <AssetImage
                  logicalKey="characters/hsiabo/vn/smile.png"
                  alt="Hsiabo"
                  style={{ width: 52, height: 74, objectFit: 'contain', filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.45))' }}
                />
              </div>
            </div>
          </div>
        </section>

        <section id="features" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 22, fontFamily: 'var(--font-display)' }}>四大核心體驗</h2>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>專注節奏感、手機社群與分歧敘事的校園模擬</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 14 }}>
            <div className="surface-paper" style={{ padding: 18, borderRadius: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, color: '#9e2b54', fontWeight: 800 }}>
                <CalendarClock size={18} /> 行動推進式日常
              </div>
              <p style={{ margin: 0, fontSize: 13, color: '#4c465e', lineHeight: 1.65 }}>
                時間只在移動、上課與重要抉擇時推進；無論你細讀對話或規劃行事曆，都能從容掌握每一天。
              </p>
            </div>
            <div className="surface-paper" style={{ padding: 18, borderRadius: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, color: '#2b5e8a', fontWeight: 800 }}>
                <BookOpen size={18} /> Galgame 多重演出
              </div>
              <p style={{ margin: 0, fontSize: 13, color: '#4c465e', lineHeight: 1.65 }}>
                結合手機訊息對話、9 人男生群組交鋒與多立繪同台演出，每一次回覆都會累積細膩的好感與分歧。
              </p>
            </div>
            <div className="surface-paper" style={{ padding: 18, borderRadius: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, color: '#5c4688', fontWeight: 800 }}>
                <Gamepad2 size={18} /> 五款專屬校園小遊戲
              </div>
              <p style={{ margin: 0, fontSize: 13, color: '#4c465e', lineHeight: 1.65 }}>
                從 Rizz 回頭瞬間觀察、單字與文學 Annotation，到 VEX 機器人搶分與 MUN 雙人外交會議。
              </p>
            </div>
            <div className="surface-paper" style={{ padding: 18, borderRadius: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, color: '#8a5d1c', fontWeight: 800 }}>
                <Trophy size={18} /> 十條時間線與記憶架
              </div>
              <p style={{ margin: 0, fontSize: 13, color: '#4c465e', lineHeight: 1.65 }}>
                收集 70 件生活紀念物擺滿臥室展示架，解鎖 21 項成就與 New Game+，探索全部 32 個結局。
              </p>
            </div>
          </div>
        </section>

        <section id="cast" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 22, fontFamily: 'var(--font-display)' }}>登場虛構角色</h2>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Placeholder 立繪皆可透過 Asset Registry 即時替換</span>
          </div>
          <div className="cast-grid">
            {CORE_ROMANCE_CANDIDATES.map((charId) => {
              const c = CHARACTER_BY_ID[charId];
              const info = CAST_TAGS[charId];
              return (
                <div
                  key={charId}
                  className="surface-paper"
                  style={{
                    padding: 14,
                    borderRadius: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: 8,
                    borderTop: `4px solid ${info.accent}`
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      borderRadius: 12,
                      background: 'linear-gradient(180deg, #fffdf9 0%, #f4ebf3 100%)',
                      paddingTop: 8,
                      display: 'flex',
                      justifyContent: 'center'
                    }}
                  >
                    <AssetImage
                      logicalKey={`characters/${charId}/vn/neutral.png`}
                      alt={c.displayName}
                      style={{ width: 98, height: 144, objectFit: 'contain' }}
                    />
                  </div>
                  <strong style={{ fontSize: 15, color: 'var(--bg-midnight)' }}>{c.displayName}</strong>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 999,
                      background: '#efe7f4',
                      color: '#5c4688'
                    }}
                  >
                    {info.tagline}
                  </span>
                  <span style={{ fontSize: 12, color: '#5c546d', lineHeight: 1.45 }}>{info.role}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section
          id="downloads"
          className="surface-glass"
          style={{
            padding: 20,
            borderRadius: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Monitor size={24} color="var(--accent-sky)" />
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>桌面原生版（macOS / Windows · 開發中）</h3>
              <p style={{ margin: 0, fontSize: 13, color: '#cfc8de' }}>
                網頁預覽版存檔可於本機留存；完整桌面版本與高解析最終美術將於後續里程碑登場。
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-sm" disabled>macOS (Coming Soon)</button>
            <button type="button" className="btn btn-sm" disabled>Windows (Coming Soon)</button>
          </div>
        </section>
      </main>
    </div>
  );
}
