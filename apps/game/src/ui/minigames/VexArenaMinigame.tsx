import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, Play, Trophy, Wrench } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

interface RingObj {
  x: number;
  y: number;
  taken: boolean;
}

interface VexDrawState {
  px: number;
  py: number;
  allyX: number;
  allyY: number;
  oppX: number;
  oppY: number;
  carrying: boolean;
  rings: RingObj[];
}

function drawVexArena(ctx: CanvasRenderingContext2D, st: VexDrawState) {
  ctx.fillStyle = '#252233';
  ctx.fillRect(0, 0, 480, 300);

  // VEX field tile grid
  ctx.strokeStyle = 'rgba(157, 188, 216, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 40; x < 480; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 10);
    ctx.lineTo(x, 290);
    ctx.stroke();
  }
  for (let y = 40; y < 300; y += 40) {
    ctx.beginPath();
    ctx.moveTo(10, y);
    ctx.lineTo(470, y);
    ctx.stroke();
  }

  // Autonomous line & border
  ctx.strokeStyle = '#FFF7EC';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(240, 10);
  ctx.lineTo(240, 290);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = '#9DBCD8';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 464, 284);

  // Goal Zone
  ctx.fillStyle = 'rgba(229, 169, 189, 0.28)';
  ctx.fillRect(402, 55, 68, 190);
  ctx.strokeStyle = '#E5A9BD';
  ctx.strokeRect(402, 55, 68, 190);
  ctx.fillStyle = '#FFF7EC';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('得分區', 416, 154);

  // Rings
  for (const r of st.rings) {
    if (r.taken) continue;
    ctx.beginPath();
    ctx.arc(r.x, r.y, 10, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffe5bc';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }

  // Player Robot
  ctx.fillStyle = st.carrying ? '#ffe5bc' : '#E5A9BD';
  ctx.fillRect(st.px - 15, st.py - 15, 30, 30);
  ctx.strokeStyle = '#292638';
  ctx.lineWidth = 2;
  ctx.strokeRect(st.px - 15, st.py - 15, 30, 30);
  ctx.fillStyle = '#292638';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('YOU', st.px - 11, st.py + 4);

  // Ally & Opponent
  ctx.fillStyle = '#9DBCD8';
  ctx.fillRect(st.allyX - 12, st.allyY - 12, 24, 24);
  ctx.fillStyle = '#B5A3D1';
  ctx.fillRect(st.oppX - 13, st.oppY - 13, 26, 26);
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
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawVexArena(ctx, stateRef.current);
  }, []);

  useEffect(() => {
    const onBlur = () => {
      if (running && !ended) setPaused(true);
    };
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  }, [running, ended]);

  const tryPickOrScore = (act: 'pick' | 'score') => {
    const st = stateRef.current;
    if (act === 'pick' && !st.carrying) {
      const near = st.rings.find((r) => !r.taken && Math.hypot(r.x - st.px, r.y - st.py) < 38);
      if (near) {
        near.taken = true;
        st.carrying = true;
        setCarrying(true);
      }
    } else if (act === 'score' && st.carrying && st.px > 390) {
      st.carrying = false;
      st.myScore += 12;
      setCarrying(false);
      setMyScore(st.myScore);
    }
  };

  useEffect(() => {
    if (!running || paused || ended) return;
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'e', ' '].includes(k)) e.preventDefault();
      stateRef.current.keys.add(k);
      if (k === 'e') tryPickOrScore('pick');
      else if (k === ' ') tryPickOrScore('score');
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
      const speed = 160;
      if (st.keys.has('w')) st.py -= speed * dt;
      if (st.keys.has('s')) st.py += speed * dt;
      if (st.keys.has('a')) st.px -= speed * dt;
      if (st.keys.has('d')) st.px += speed * dt;
      st.px = Math.max(24, Math.min(456, st.px));
      st.py = Math.max(24, Math.min(276, st.py));

      st.allyX += Math.sin(now * 0.002) * 55 * dt;
      st.oppX += Math.cos(now * 0.0018) * 72 * dt;
      st.oppY += Math.sin(now * 0.0023) * 62 * dt;
      st.oppX = Math.max(40, Math.min(440, st.oppX));
      st.oppY = Math.max(40, Math.min(260, st.oppY));

      if (st.rings.every((r) => r.taken)) {
        st.rings.forEach((r) => {
          r.taken = false;
        });
      }

      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        drawVexArena(ctx, st);
      }

      if (timerAcc >= 1) {
        timerAcc -= 1;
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

  const holdTouchKey = (k: string, down: boolean) => {
    if (down) stateRef.current.keys.add(k);
    else stateRef.current.keys.delete(k);
  };

  const VEX_PREP_LABELS: Record<'mechanical' | 'autonomous' | 'driver' | 'team' | 'equipment' | 'full_team', string> = {
    mechanical: '機構調校',
    autonomous: '自動程式',
    driver: '操控練習',
    team: '團隊配合',
    equipment: '器材整備',
    full_team: '全隊集訓'
  };

  return (
    <div className="mg-vex-workbench" data-testid="vex-arena">
      {/* VEX Rules & Controls Intro Banner */}
      {!running && !ended && (
        <div
          className="surface-paper"
          style={{
            padding: '10px 14px',
            borderRadius: 14,
            fontSize: 12.5,
            lineHeight: 1.55,
            color: 'var(--text-dark-muted)'
          }}
        >
          <div style={{ fontWeight: 700, color: 'var(--text-dark)', marginBottom: 4 }}>
            VEX 機器人競技場說明
          </div>
          <div>
            <strong>賽前整備：</strong>點選下方工程工作台可進行機構、自動程式、操控與器材調校，提升「準備度」與「士氣」。
          </div>
          <div>
            <strong>對戰操作：</strong>使用 <code>W A S D</code>（或下方方向鍵）移動紅方機器人，靠近金環按 <code>E</code> 拾取，開至右側粉色「得分區」按 <code>Space</code> 投分（每顆 +12 分），60 秒內高於藍方即獲勝。
          </div>
        </div>
      )}

      {/* Engineering Telemetry Scoreboard Header */}
      <div className="mg-vex-telemetry">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 10, color: 'var(--accent-sakura)', fontFamily: 'var(--font-mono)' }}>RED ALLIANCE</div>
            <strong className="num-tabular" style={{ fontSize: 24 }}>{myScore}</strong>
          </div>
          <span style={{ fontSize: 13, opacity: 0.5, fontFamily: 'var(--font-mono)' }}>VS</span>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 10, color: 'var(--accent-lavender)', fontFamily: 'var(--font-mono)' }}>BLUE OPPONENT</div>
            <strong className="num-tabular" style={{ fontSize: 24 }}>{oppScore}</strong>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span className="badge badge-preview num-tabular">⏱ {timeLeft}s</span>
          <span className="badge num-tabular">準備度 {gameState.resources.vex_readiness}</span>
          <span className="badge num-tabular">士氣 {gameState.resources.vex_morale}</span>
          {carrying && <span className="badge badge-sakura">已持得分環！開至右側得分區按 Space</span>}
        </div>
      </div>

      {/* Prep Workbench Controls */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: 'var(--text-light-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Wrench size={13} /> 工程工作台調校：
        </span>
        {(['mechanical', 'autonomous', 'driver', 'team', 'equipment', 'full_team'] as const).map((f) => (
          <button key={f} type="button" className="btn btn-sm" disabled={running} onClick={() => vexPrep(f)}>
            {VEX_PREP_LABELS[f]}
          </button>
        ))}
      </div>

      <canvas
        ref={canvasRef}
        width={480}
        height={300}
        style={{ width: '100%', maxWidth: 520, alignSelf: 'center', borderRadius: 14, border: '1px solid rgba(157,188,216,0.4)' }}
      />

      {/* Touch Controls + Keycap Guide */}
      {running && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 4 }}>
            <button type="button" className="btn btn-sm" onMouseDown={() => holdTouchKey('a', true)} onMouseUp={() => holdTouchKey('a', false)} onTouchStart={() => holdTouchKey('a', true)} onTouchEnd={() => holdTouchKey('a', false)}><ArrowLeft size={14} /></button>
            <button type="button" className="btn btn-sm" onMouseDown={() => holdTouchKey('w', true)} onMouseUp={() => holdTouchKey('w', false)} onTouchStart={() => holdTouchKey('w', true)} onTouchEnd={() => holdTouchKey('w', false)}><ArrowUp size={14} /></button>
            <button type="button" className="btn btn-sm" onMouseDown={() => holdTouchKey('s', true)} onMouseUp={() => holdTouchKey('s', false)} onTouchStart={() => holdTouchKey('s', true)} onTouchEnd={() => holdTouchKey('s', false)}><ArrowDown size={14} /></button>
            <button type="button" className="btn btn-sm" onMouseDown={() => holdTouchKey('d', true)} onMouseUp={() => holdTouchKey('d', false)} onTouchStart={() => holdTouchKey('d', true)} onTouchEnd={() => holdTouchKey('d', false)}><ArrowRight size={14} /></button>
          </div>
          <button type="button" className="btn btn-sky btn-sm" onClick={() => tryPickOrScore('pick')}>拾取 [E]</button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => tryPickOrScore('score')}>投分 [Space]</button>
        </div>
      )}

      {ended ? (
        <div className="surface-paper" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <strong><Trophy size={16} /> {myScore > oppScore ? '競技場勝利！' : '比賽結束'}</strong>
            <div style={{ fontSize: 12, color: 'var(--text-dark-muted)' }}>我方 {myScore} 分 vs 對手 {oppScore} 分</div>
          </div>
          <button type="button" className="btn btn-primary" onClick={closeModal}>
            記錄戰績並返回
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          {!running ? (
            <>
              <button type="button" className="btn btn-primary" data-testid="vex-start-btn" onClick={() => { setRunning(true); setTimeLeft(60); }}>
                <Play size={14} /> 開始 60 秒競技對戰
              </button>
              <button type="button" className="btn" onClick={handleSimulateMatch}>
                依準備度快速模擬（非排名）
              </button>
            </>
          ) : (
            <button type="button" className="btn" onClick={() => setPaused((p) => !p)}>
              <Pause size={14} /> {paused ? '恢復對戰' : '暫停'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
