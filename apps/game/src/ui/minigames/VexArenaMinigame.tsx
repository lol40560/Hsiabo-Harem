import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';

interface RingObj {
  x: number;
  y: number;
  taken: boolean;
}

export function VexArenaMinigame() {
  const gameState = useGameStore((s) => s.gameState);
  const vexPrep = useGameStore((s) => s.vexPrep);
  const commitVexMatch = useGameStore((s) => s.commitVexMatch);
  const closeModal = useGameStore((s) => s.closeModal);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [ended, setEnded] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [myScore, setMyScore] = useState(0);
  const [oppScore, setOppScore] = useState(0);
  const [carrying, setCarrying] = useState(false);

  const stateRef = useRef({
    px: 90,
    py: 180,
    allyX: 110,
    allyY: 90,
    oppX: 390,
    oppY: 160,
    carrying: false,
    myScore: 0,
    oppScore: 0,
    keys: new Set<string>(),
    rings: [
      { x: 240, y: 70, taken: false },
      { x: 240, y: 150, taken: false },
      { x: 240, y: 230, taken: false },
      { x: 180, y: 110, taken: false },
      { x: 300, y: 190, taken: false }
    ] as RingObj[]
  });

  useEffect(() => {
    const onBlur = () => {
      if (running && !ended) setPaused(true);
    };
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  }, [running, ended]);

  useEffect(() => {
    if (!running || paused || ended) return;
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'e', ' '].includes(k)) e.preventDefault();
      stateRef.current.keys.add(k);
      if (k === 'e') {
        const st = stateRef.current;
        if (!st.carrying) {
          const near = st.rings.find((r) => !r.taken && Math.hypot(r.x - st.px, r.y - st.py) < 34);
          if (near) {
            near.taken = true;
            st.carrying = true;
            setCarrying(true);
          }
        }
      } else if (k === ' ') {
        const st = stateRef.current;
        if (st.carrying && st.px > 395) {
          st.carrying = false;
          st.myScore += 12;
          setCarrying(false);
          setMyScore(st.myScore);
        }
      }
    };
    const onUp = (e: KeyboardEvent) => stateRef.current.keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);

    let last = performance.now();
    let timerAcc = 0;
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      timerAcc += dt;

      const st = stateRef.current;
      const speed = 155;
      if (st.keys.has('w')) st.py -= speed * dt;
      if (st.keys.has('s')) st.py += speed * dt;
      if (st.keys.has('a')) st.px -= speed * dt;
      if (st.keys.has('d')) st.px += speed * dt;
      st.px = Math.max(22, Math.min(458, st.px));
      st.py = Math.max(22, Math.min(278, st.py));

      // Rule-based AI ally & opponent
      st.allyX += Math.sin(now * 0.002) * 60 * dt;
      st.oppX += Math.cos(now * 0.0018) * 75 * dt;
      st.oppY += Math.sin(now * 0.0023) * 65 * dt;
      st.oppX = Math.max(40, Math.min(440, st.oppX));
      st.oppY = Math.max(40, Math.min(260, st.oppY));

      // Respawn rings when all taken
      if (st.rings.every((r) => r.taken)) {
        st.rings.forEach((r) => {
          r.taken = false;
        });
      }

      // Draw Arena
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#292638';
        ctx.fillRect(0, 0, 480, 300);
        ctx.strokeStyle = '#9DBCD8';
        ctx.lineWidth = 2;
        ctx.strokeRect(8, 8, 464, 284);

        // Goal zone on right
        ctx.fillStyle = 'rgba(229, 169, 189, 0.25)';
        ctx.fillRect(405, 65, 65, 170);
        ctx.fillStyle = '#FFF7EC';
        ctx.font = '11px sans-serif';
        ctx.fillText('得分區', 418, 154);

        // Rings
        for (const r of st.rings) {
          if (r.taken) continue;
          ctx.beginPath();
          ctx.arc(r.x, r.y, 9, 0, Math.PI * 2);
          ctx.strokeStyle = '#ffe5bc';
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Player robot
        ctx.fillStyle = st.carrying ? '#ffe5bc' : '#E5A9BD';
        ctx.fillRect(st.px - 14, st.py - 14, 28, 28);
        ctx.fillStyle = '#292638';
        ctx.fillText('YOU', st.px - 11, st.py + 4);

        // Ally
        ctx.fillStyle = '#9DBCD8';
        ctx.fillRect(st.allyX - 12, st.allyY - 12, 24, 24);

        // Opponent
        ctx.fillStyle = '#B5A3D1';
        ctx.fillRect(st.oppX - 13, st.oppY - 13, 26, 26);
      }

      if (timerAcc >= 1) {
        timerAcc -= 1;
        // Opponent periodic scoring based on game difficulty
        if (Math.random() < 0.16) {
          st.oppScore += 6;
          setOppScore(st.oppScore);
        }
        setTimeLeft((t) => {
          if (t <= 1) {
            setEnded(true);
            setRunning(false);
            commitVexMatch({ score: st.myScore, opponentScore: st.oppScore, simulated: false });
            return 0;
          }
          return t - 1;
        });
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [running, paused, ended, commitVexMatch]);

  if (!gameState) return null;

  const handleSimulateMatch = () => {
    const score = Math.round(24 + gameState.resources.vex_readiness * 0.45);
    const opp = 38;
    commitVexMatch({ score, opponentScore: opp, simulated: true });
    setMyScore(score);
    setOppScore(opp);
    setEnded(true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="vex-arena">
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <strong>VEX 競技場 · 準備度 {gameState.resources.vex_readiness} · 士氣 {gameState.resources.vex_morale}</strong>
        <div style={{ display: 'flex', gap: 6 }}>
          <span className="badge">⏱ {timeLeft}s</span>
          <span className="badge">我方 {myScore}</span>
          <span className="badge badge-warn">對手 {oppScore}</span>
          {carrying && <span className="badge">🟡 已持環（前往右側得分區按 Space）</span>}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {(['mechanical', 'autonomous', 'driver', 'team', 'equipment', 'full_team'] as const).map((f) => (
          <button key={f} type="button" className="btn btn-sm" disabled={running} onClick={() => vexPrep(f)}>
            訓練：{f}
          </button>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={480}
        height={300}
        style={{ width: '100%', maxWidth: 520, alignSelf: 'center', borderRadius: 12, border: '1px solid var(--border-subtle)' }}
      />

      <div style={{ fontSize: 12, textAlign: 'center', color: '#cfc8de' }}>
        操作：WASD 駕駛、靠近黃環按 [E] 拾取、開至右側粉紅得分區按 [Space] 投分！
      </div>

      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
        {!running && !ended && (
          <>
            <button
              type="button"
              className="btn btn-primary"
              data-testid="vex-start-btn"
              onClick={() => {
                setRunning(true);
                setTimeLeft(60);
              }}
            >
              開始 60 秒即時對戰
            </button>
            <button type="button" className="btn" onClick={handleSimulateMatch}>
              依準備度模擬結算（非排名）
            </button>
          </>
        )}
        {running && (
          <button type="button" className="btn" onClick={() => setPaused((p) => !p)}>
            {paused ? '恢復比賽' : '暫停比賽'}
          </button>
        )}
        {ended && (
          <button type="button" className="btn btn-primary" onClick={closeModal}>
            賽果已記錄，關閉視窗
          </button>
        )}
      </div>
    </div>
  );
}
