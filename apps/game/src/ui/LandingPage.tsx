import { CHARACTER_BY_ID, CORE_ROMANCE_CANDIDATES } from '@hsiabo/content';
import { useGameStore } from '../store/useGameStore';
import { AssetImage } from './components/AssetImage';

const CAST_TAGS: Record<string, { tagline: string; role: string }> = {
  qvb: { tagline: 'The Meaning of 🙂', role: '同班同學 · 簡短文字與微妙表情' },
  big_c: { tagline: 'More Than a Punchline', role: '同班同學 · 嘴硬笑鬧與日常反差' },
  big_a: { tagline: 'Someone Who Listens', role: '同班同學 · 「欸你」開場與細膩傾聽' },
  gia: { tagline: 'More Than Robotics', role: '跨校交流 · 日常生活感（虛構同儕設定）' },
  jj: { tagline: 'Never a Boring Day', role: '跨校好友 · MUN 雙人代表搭檔' },
  big_j: { tagline: 'Across the Distance', role: '日本舊識 · 無厘頭問題與跨國通話' },
  melody: { tagline: 'Beyond the Screen', role: '日本舊識 · 星旅攻略與省錢共鳴' }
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
          <span style={{ fontWeight: 800, fontSize: 18, color: 'var(--accent-sakura)' }}>
            Hsiabo&apos;s Harem
          </span>
          <span className="badge badge-preview">LOCAL GREYBOX PREVIEW v3.0</span>
        </div>
        <nav style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <a href="#features" className="btn btn-sm">系統特色</a>
          <a href="#cast" className="btn btn-sm">虛構角色</a>
          <a href="#downloads" className="btn btn-sm">桌面版（未來）</a>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            data-testid="landing-play-btn"
            onClick={handlePlay}
          >
            進入遊戲 / Play ({slots.length} 存檔)
          </button>
        </nav>
      </header>

      <main className="landing-main">
        <section className="hero-grid">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <span className="badge" style={{ alignSelf: 'flex-start' }}>
              Anime School Life RPG × Galgame × Time Management
            </span>
            <h1 style={{ fontSize: 'clamp(28px, 4vw, 44px)', margin: 0, lineHeight: 1.15 }}>
              Born to Rizz.
              <br />
              <span style={{ color: 'var(--accent-sakura)' }}>Forced to Annotate.</span>
              <br />
              <span style={{ color: 'var(--accent-sky)' }}>Destined to Book.</span>
            </h1>
            <p style={{ color: '#d7d0e6', lineHeight: 1.65, margin: 0, fontSize: 15 }}>
              完整可遊玩的單機預覽版：2.5D 等距校園與城市地圖、行動推進式虛擬時鐘、
              307 個原生劇情與支線事件、7 名原創虛構角色路線、32 種結局、
              英文單字測驗、Annotation 文學標註、Rizz 課堂觀察、VEX 機器人競技、
              MUN 模擬聯合國、星旅（虛構）與 5 日日本行程。
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 6 }}>
              <button
                type="button"
                className="btn btn-primary"
                data-testid="hero-play-btn"
                onClick={handlePlay}
              >
                立即開始遊玩 (/play)
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setPlayScreen('invite');
                  navigateTo('play');
                }}
              >
                測試演示邀請碼 (HSIABO-DEMO)
              </button>
            </div>
            <p style={{ fontSize: 12, color: 'var(--accent-sky)', margin: 0 }}>
              ℹ 本預覽版採用本機 IndexedDB 存檔與顯式標記的本地社交／帳號模擬器，不需連網或外部帳號。
            </p>
          </div>

          <div className="card" style={{ padding: 12, textAlign: 'center' }}>
            <AssetImage
              logicalKey="ui/title.webp"
              alt="Hsiabo's Harem Title Preview"
              style={{ width: '100%', height: 'auto', borderRadius: 12, maxHeight: 320, objectFit: 'cover' }}
            />
            <div style={{ marginTop: 8, fontSize: 12, color: '#cfc8de' }}>
              Greybox Placeholder Art · 支援透過 Asset Registry 無縫替換正式美術
            </div>
          </div>
        </section>

        <section id="features" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 14 }}>
          <div className="card">
            <h3 style={{ margin: '0 0 6px', color: 'var(--accent-sakura)' }}>⏳ 行動推進時間軸</h3>
            <p style={{ margin: 0, fontSize: 13, color: '#d5cfe3', lineHeight: 1.55 }}>
              Year 1 三月一日週一起始，上課、Annotation 截稿、VEX 社團與行前預覽皆精準結算，關閉視窗或發呆閱讀不扣時。
            </p>
          </div>
          <div className="card">
            <h3 style={{ margin: '0 0 6px', color: 'var(--accent-sky)' }}>📱 完整手機系統 &amp; VN</h3>
            <p style={{ margin: 0, fontSize: 13, color: '#d5cfe3', lineHeight: 1.55 }}>
              內建私訊、9人男生群組（含雙次群聊事件與退出重返機制）、行事曆、待辦、錢包與 307 場全語境文字冒險。
            </p>
          </div>
          <div className="card">
            <h3 style={{ margin: '0 0 6px', color: 'var(--accent-lavender)' }}>🤖 五大校園與競技小遊戲</h3>
            <p style={{ margin: 0, fontSize: 13, color: '#d5cfe3', lineHeight: 1.55 }}>
              Rizz 六幀回頭觀察、189 合格單字隨堂考、Annotation 閱讀證據標註、VEX 即時操作競技場、MUN 雙代外交會議。
            </p>
          </div>
          <div className="card">
            <h3 style={{ margin: '0 0 6px', color: '#ffe5bc' }}>💾 10 個時間線與圖鑑 NG+</h3>
            <p style={{ margin: 0, fontSize: 13, color: '#d5cfe3', lineHeight: 1.55 }}>
              支援 10 槽位獨立存檔、檢查點、匯出匯入與裝置 A/B 衝突分支；70 項記憶紀念品自動陳列臥室展示架。
            </p>
          </div>
        </section>

        <section id="cast">
          <h2 style={{ margin: '0 0 12px', fontSize: 20 }}>原創虛構角色陣容（Non-Identifying Placeholder Cast）</h2>
          <div className="cast-grid">
            {CORE_ROMANCE_CANDIDATES.map((charId) => {
              const c = CHARACTER_BY_ID[charId];
              const info = CAST_TAGS[charId];
              return (
                <div key={charId} className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 6 }}>
                  <AssetImage
                    logicalKey={`characters/${charId}/vn/neutral.png`}
                    alt={c.displayName}
                    style={{ width: 100, height: 150, objectFit: 'contain' }}
                  />
                  <strong>{c.displayName}</strong>
                  <span className="badge">{info.tagline}</span>
                  <span style={{ fontSize: 12, color: '#cfc8de' }}>{info.role}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section id="downloads" className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <h3 style={{ margin: '0 0 4px' }}>桌面原生版本（macOS / Windows · Future Release）</h3>
            <p style={{ margin: 0, fontSize: 13, color: '#cfc8de' }}>
              本網頁預覽與未來 Tauri 桌面版共用完全相同的 `@hsiabo/game-core` 與存檔結構。目前尚無打包安裝檔提供下載。
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn" disabled>macOS Installer (Future)</button>
            <button type="button" className="btn" disabled>Windows Installer (Future)</button>
          </div>
        </section>
      </main>
    </div>
  );
}
