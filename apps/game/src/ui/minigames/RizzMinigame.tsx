import { useCallback, useEffect, useRef, useState } from 'react';
import { CHARACTER_BY_ID, GAMEPLAY_CONFIG, type CharacterId } from '@hsiabo/content';
import { getDayIndex } from '@hsiabo/game-core';
import { Award, Eye, EyeOff, Pause, Play, Sparkles, Timer } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';

type CuePhase = 'idle' | 'holding_safe' | 'warning' | 'turning' | 'turned' | 'paused';

export function resolveTurningFrameIdx(elapsedMs: number, turningDurationMs: number): 3 | 4 {
  return elapsedMs >= turningDurationMs * 0.5 ? 4 : 3;
}

export function RizzMinigame() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const commitRizz = useGameStore((s) => s.commitRizz);
  const closeModal = useGameStore((s) => s.closeModal);

  const [targetChar, setTargetChar] = useState<'qvb' | 'big_c' | 'big_a'>('qvb');
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [paused, setPaused] = useState(false);
  const [phase, setPhase] = useState<CuePhase>('idle');
  const [frameIdx, setFrameIdx] = useState<number>(0);
  const [timeLeftMs, setTimeLeftMs] = useState(GAMEPLAY_CONFIG.rizz.roundSeconds * 1000);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [misses, setMisses] = useState(0);
  const [feedback, setFeedback] = useState('按住 [Space] 或長按觀察鈕鎖定視線！');

  const holdingRef = useRef(false);
  const cycleSafeAwardedRef = useRef(false);
  const cueTimerRef = useRef(0);
  const warningDurationRef = useRef(650);
  const isFakeTurnRef = useRef(false);
  const lastTickRef = useRef<number>(performance.now());

  const profile = GAMEPLAY_CONFIG.rizz.profiles[targetChar];
  const reactionMult =
    GAMEPLAY_CONFIG.difficulty[gameState?.difficulty ?? 'normal'].reactionWindow *
    (accountMeta.settings.accessibleRizz ? 1.35 : 1);

  const endRound = useCallback(
    (reason: string, finalScore: number, finalMisses: number, simulated = false) => {
      setFinished(true);
      setStarted(false);
      holdingRef.current = false;
      setFeedback(reason);
      if (!gameState) return;
      const day = getDayIndex(gameState.virtualMinute);
      commitRizz({
        classEventId: `rizz_d${day}_${Math.floor(gameState.virtualMinute / 60)}`,
        targetCharacter: targetChar as CharacterId,
        score: finalScore,
        misses: finalMisses,
        simulated
      });
    },
    [commitRizz, gameState, targetChar]
  );

  useEffect(() => {
    const onBlur = () => {
      if (started && !finished) {
        holdingRef.current = false;
        setPaused(true);
        setFeedback('視窗離開焦點，已安全暫停觀察');
      }
    };
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  }, [started, finished]);

  useEffect(() => {
    if (!started || finished || paused) return;
    lastTickRef.current = performance.now();
    let rafId = 0;

    const loop = (now: number) => {
      const dt = Math.min(100, now - lastTickRef.current);
      lastTickRef.current = now;

      setTimeLeftMs((prev) => {
        const next = prev - dt;
        if (next <= 0) {
          setTimeout(() => endRound('下課鐘響！回合順利完成', score, misses, false), 0);
          return 0;
        }
        return next;
      });

      cueTimerRef.current += dt;
      if (phase === 'holding_safe') {
        const safeLimit = profile.meanSafeMs * (0.65 + (Math.sin(now * 0.003) + 1) * 0.3);
        if (cueTimerRef.current >= safeLimit) {
          cueTimerRef.current = 0;
          warningDurationRef.current = Math.round(profile.warningMs * reactionMult);
          isFakeTurnRef.current = Math.random() < profile.fakeProbability;
          setPhase('warning');
          setFrameIdx(2);
          setFeedback('警戒！肩膀移動了，準備鬆手！');
        }
      } else if (phase === 'warning') {
        if (cueTimerRef.current >= warningDurationRef.current) {
          cueTimerRef.current = 0;
          if (isFakeTurnRef.current) {
            setPhase('holding_safe');
            setFrameIdx(1);
            cycleSafeAwardedRef.current = false;
            setFeedback('假動作虛驚一場！繼續鎖定');
          } else {
            setPhase('turning');
            setFrameIdx(3);
            setFeedback('正在轉頭！快放開按鍵！');
          }
        }
      } else if (phase === 'turning') {
        const turningDurationMs = 420 * reactionMult;
        if (cueTimerRef.current >= turningDurationMs) {
          cueTimerRef.current = 0;
          setPhase('turned');
          setFrameIdx(5);
          if (holdingRef.current) {
            holdingRef.current = false;
            setCombo(0);
            setMisses((m) => {
              const nm = m + 1;
              setFeedback(`對到眼了！被察覺 ${nm}/3 次`);
              if (nm >= GAMEPLAY_CONFIG.rizz.maxMisses) {
                setTimeout(() => endRound('被察覺三次，悄悄移回視線！', score, nm, false), 0);
              }
              return nm;
            });
          } else {
            setFeedback('完美假裝低頭看筆記！');
          }
        } else {
          const nextFrame = resolveTurningFrameIdx(cueTimerRef.current, turningDurationMs);
          setFrameIdx((prev) => (prev === nextFrame ? prev : nextFrame));
        }
      } else if (phase === 'turned') {
        if (cueTimerRef.current >= profile.turnedMs) {
          cueTimerRef.current = 0;
          setPhase('idle');
          setFrameIdx(0);
          cycleSafeAwardedRef.current = false;
        }
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [started, finished, paused, phase, profile, reactionMult, endRound, score, misses]);

  const handleHoldStart = useCallback(() => {
    if (!started || finished || paused) return;
    if (phase === 'turned' || phase === 'turning') {
      setFeedback('對方正轉過頭，稍等一下再看！');
      return;
    }
    holdingRef.current = true;
    if (phase === 'idle') {
      cueTimerRef.current = 0;
      setPhase('holding_safe');
      setFrameIdx(1);
      setFeedback('視線鎖定觀察中...');
    }
  }, [started, finished, paused, phase]);

  const handleHoldRelease = useCallback(() => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    if (!started || finished || paused) return;

    if (phase === 'turning' || (phase === 'warning' && cueTimerRef.current >= warningDurationRef.current * 0.6)) {
      const nextCombo = combo + 1;
      const bonus = nextCombo % 5 === 0 ? GAMEPLAY_CONFIG.rizz.points.combo5 : 0;
      const pts = GAMEPLAY_CONFIG.rizz.points.perfect + bonus;
      setCombo(nextCombo);
      setScore((s) => s + pts);
      setFrameIdx(0);
      setPhase('idle');
      setFeedback(`PERFECT！完美收手 +${pts} 分`);
    } else if (phase === 'warning') {
      const nextCombo = combo + 1;
      const pts = GAMEPLAY_CONFIG.rizz.points.great;
      setCombo(nextCombo);
      setScore((s) => s + pts);
      setFrameIdx(0);
      setPhase('idle');
      setFeedback(`GREAT！提前閃避 +${pts} 分`);
    } else if (phase === 'holding_safe' && !cycleSafeAwardedRef.current) {
      cycleSafeAwardedRef.current = true;
      setScore((s) => s + GAMEPLAY_CONFIG.rizz.points.good);
      setFrameIdx(0);
      setPhase('idle');
      setFeedback(`SAFE +${GAMEPLAY_CONFIG.rizz.points.good} 分`);
    }
  }, [started, finished, paused, phase, combo]);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        if (!e.repeat) handleHoldStart();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleHoldRelease();
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [handleHoldStart, handleHoldRelease]);

  const frameKey = `characters/${targetChar}/rizz/turn_0${frameIdx}.png`;
  const isDanger = phase === 'warning' || phase === 'turning';
  const grade = score >= 140 ? 'S' : score >= 90 ? 'A' : score >= 45 ? 'B' : 'C';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="rizz-minigame">
      {/* HUD Strip */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div className="seg-tabs" style={{ padding: 3 }}>
          {(['qvb', 'big_c', 'big_a'] as const).map((c) => (
            <button
              key={c}
              type="button"
              disabled={started}
              className={`seg-tab ${targetChar === c ? 'active' : ''}`}
              onClick={() => setTargetChar(c)}
            >
              {CHARACTER_BY_ID[c]?.displayName ?? c}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="badge badge-preview">
            <Timer size={12} /> {(timeLeftMs / 1000).toFixed(1)}s
          </span>
          <span className="badge badge-sakura">
            <Sparkles size={12} /> {score} pts · x{combo}
          </span>
          <div style={{ display: 'inline-flex', gap: 3 }} title="失誤次數">
            {[0, 1, 2].map((i) =>
              i < misses ? <Eye key={i} size={16} color="#e58b88" /> : <EyeOff key={i} size={16} color="#9DBCD8" opacity={0.45} />
            )}
          </div>
        </div>
      </div>

      {/* Dramatic Classroom POV Stage */}
      <div
        className={`mg-rizz-stage ${isDanger ? 'is-danger' : ''}`}
        data-rizz-phase={phase}
        data-rizz-frame={frameIdx}
      >
        <AssetImage
          logicalKey={holdingRef.current ? 'backgrounds/pov/classroom_target.webp' : 'backgrounds/pov/classroom_forward.webp'}
          alt="Classroom POV"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
        />
        <AssetImage
          logicalKey={frameKey}
          alt={`Cue ${frameIdx}`}
          style={{ position: 'relative', zIndex: 2, height: 230, objectFit: 'contain' }}
        />
        {isDanger && (
          <div
            style={{
              position: 'absolute',
              top: 12,
              right: 12,
              zIndex: 4,
              background: '#e58b88',
              color: '#1b1828',
              fontWeight: 800,
              fontSize: 12,
              padding: '4px 10px',
              borderRadius: 99
            }}
          >
            ⚠ 快收起視線！
          </div>
        )}
      </div>

      {!finished ? (
        <>
          <div className="surface-glass" style={{ padding: 10, textAlign: 'center', fontSize: 13.5, fontWeight: 600 }}>
            {feedback}
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {!started ? (
              <>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-testid="rizz-start-btn"
                  onClick={() => {
                    setStarted(true);
                    setTimeLeftMs(GAMEPLAY_CONFIG.rizz.roundSeconds * 1000);
                    setScore(0);
                    setCombo(0);
                    setMisses(0);
                    setPhase('idle');
                    setFrameIdx(0);
                  }}
                >
                  <Play size={15} /> 開始 30 秒觀察挑戰
                </button>
                <button type="button" className="btn" onClick={() => endRound('已透過模擬模式結算（不計入排行）', 80, 0, true)}>
                  快速模擬（非排名）
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ minWidth: 240, padding: '15px 22px', fontSize: 15 }}
                  onMouseDown={handleHoldStart}
                  onMouseUp={handleHoldRelease}
                  onMouseLeave={handleHoldRelease}
                  onTouchStart={handleHoldStart}
                  onTouchEnd={handleHoldRelease}
                  onTouchCancel={handleHoldRelease}
                >
                  長按觀察 / 放開閃避 (Space)
                </button>
                <button type="button" className="btn btn-sm" onClick={() => setPaused((p) => !p)}>
                  <Pause size={14} /> {paused ? '繼續' : '暫停'}
                </button>
              </>
            )}
          </div>
        </>
      ) : (
        <div className="surface-paper" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-dark-muted)' }}>回合結算成績</div>
            <strong style={{ fontSize: 18 }}>{feedback}</strong>
            <div style={{ fontSize: 13, marginTop: 4 }}>得分：{score} · 最高連擊 {combo} · 失誤 {misses}/3</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ fontSize: 34, fontWeight: 900, color: '#c47490' }}>
              <Award size={24} style={{ verticalAlign: 'middle' }} /> {grade}
            </div>
            <button type="button" className="btn btn-primary" onClick={closeModal}>
              完成並關閉
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
