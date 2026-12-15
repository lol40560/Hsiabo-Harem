import { useCallback, useEffect, useRef, useState } from 'react';
import { GAMEPLAY_CONFIG, type CharacterId } from '@hsiabo/content';
import { getDayIndex } from '@hsiabo/game-core';
import { useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';

type CuePhase = 'idle' | 'holding_safe' | 'warning' | 'turning' | 'turned' | 'paused';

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
  const [feedback, setFeedback] = useState('按住 [Space] 或下方按鈕開始盯梢觀察！');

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

  // Pause on window blur / visibilitychange
  useEffect(() => {
    const onBlur = () => {
      if (started && !finished) {
        holdingRef.current = false;
        setPaused(true);
        setFeedback('視窗失去焦點，Rizz 回合已安全暫停並重設按住狀態');
      }
    };
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) onBlur();
    });
    return () => window.removeEventListener('blur', onBlur);
  }, [started, finished]);

  // Monotonic game loop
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
          setTimeout(() => endRound('時間到！回合順利完成', score, misses, false), 0);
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
          setFeedback('⚠ 肩膀動了！準備放開！');
        }
      } else if (phase === 'warning') {
        if (cueTimerRef.current >= warningDurationRef.current) {
          cueTimerRef.current = 0;
          if (isFakeTurnRef.current) {
            setPhase('holding_safe');
            setFrameIdx(1);
            cycleSafeAwardedRef.current = false;
            setFeedback('假動作回頭！安全過關，繼續觀察');
          } else {
            setPhase('turning');
            setFrameIdx(3);
            setFeedback('❗ 正在轉頭！快鬆手！');
          }
        }
      } else if (phase === 'turning') {
        if (cueTimerRef.current >= 420 * reactionMult) {
          cueTimerRef.current = 0;
          setPhase('turned');
          setFrameIdx(5);
          if (holdingRef.current) {
            holdingRef.current = false;
            setCombo(0);
            setMisses((m) => {
              const nm = m + 1;
              setFeedback(`💥 被抓包對視！失誤 ${nm}/3`);
              if (nm >= GAMEPLAY_CONFIG.rizz.maxMisses) {
                setTimeout(() => endRound('被發現三次，回合提前結束！', score, nm, false), 0);
              }
              return nm;
            });
          } else {
            setFeedback('安全躲過！可再次按住繼續觀察');
          }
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
      setFeedback('現在對方正回頭看著你，先別動作！');
      return;
    }
    holdingRef.current = true;
    if (phase === 'idle') {
      cueTimerRef.current = 0;
      setPhase('holding_safe');
      setFrameIdx(1);
      setFeedback('👀 鎖定視線觀察中...');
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
      setFeedback(`🌟 Perfect 完美時機！+${pts} 分 (Combo ${nextCombo})`);
    } else if (phase === 'warning') {
      const nextCombo = combo + 1;
      const pts = GAMEPLAY_CONFIG.rizz.points.great;
      setCombo(nextCombo);
      setScore((s) => s + pts);
      setFrameIdx(0);
      setPhase('idle');
      setFeedback(`✨ Great 提早收手！+${pts} 分`);
    } else if (phase === 'holding_safe' && !cycleSafeAwardedRef.current) {
      cycleSafeAwardedRef.current = true;
      setScore((s) => s + GAMEPLAY_CONFIG.rizz.points.good);
      setFrameIdx(0);
      setPhase('idle');
      setFeedback(`👍 安全觀察 +${GAMEPLAY_CONFIG.rizz.points.good} 分`);
    }
  }, [started, finished, paused, phase, combo]);

  // Keyboard Space hold/release (prevent page scroll)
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="rizz-minigame">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {(['qvb', 'big_c', 'big_a'] as const).map((c) => (
            <button
              key={c}
              type="button"
              disabled={started}
              className={`btn btn-sm ${targetChar === c ? 'btn-primary' : ''}`}
              onClick={() => setTargetChar(c)}
            >
              對象：{c.toUpperCase()}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <span className="badge">⏱ {(timeLeftMs / 1000).toFixed(1)}s</span>
          <span className="badge">分數 {score}</span>
          <span className="badge">Combo {combo}</span>
          <span className="badge badge-warn">失誤 {misses}/3</span>
        </div>
      </div>

      {/* First-Person POV Stage */}
      <div
        className="card"
        style={{
          position: 'relative',
          height: 270,
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 0
        }}
      >
        <AssetImage
          logicalKey={holdingRef.current ? 'backgrounds/pov/classroom_target.webp' : 'backgrounds/pov/classroom_forward.webp'}
          alt="Classroom POV"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
        />
        <AssetImage
          logicalKey={frameKey}
          alt={`Rizz cue frame ${frameIdx}`}
          style={{ position: 'relative', zIndex: 2, height: 220, objectFit: 'contain' }}
        />
        <span className="badge" style={{ position: 'absolute', bottom: 8, left: 10, zIndex: 3 }}>
          Cue 幀 #{frameIdx} ({phase})
        </span>
      </div>

      <div className="card" style={{ padding: 10, textAlign: 'center', fontSize: 13 }}>
        {feedback}
      </div>

      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
        {!started && !finished && (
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
              開始 30 秒觀察挑戰
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => endRound('已使用模擬模式結算（不計入排行榜）', 80, 0, true)}
            >
              模擬跳過（標記非正式挑戰）
            </button>
          </>
        )}

        {started && (
          <>
            <button
              type="button"
              className="btn btn-primary"
              style={{ minWidth: 210, padding: '14px 20px' }}
              onMouseDown={handleHoldStart}
              onMouseUp={handleHoldRelease}
              onMouseLeave={handleHoldRelease}
              onTouchStart={handleHoldStart}
              onTouchEnd={handleHoldRelease}
              onTouchCancel={handleHoldRelease}
            >
              按住觀察 / 放開閃避 (Space)
            </button>
            <button type="button" className="btn btn-sm" onClick={() => setPaused((p) => !p)}>
              {paused ? '繼續' : '暫停'}
            </button>
          </>
        )}

        {finished && (
          <button type="button" className="btn btn-primary" onClick={closeModal}>
            完成並關閉
          </button>
        )}
      </div>
    </div>
  );
}
