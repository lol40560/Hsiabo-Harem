import { useCallback, useEffect, useMemo, useState } from 'react';
import { CHARACTER_BY_ID, SCENES_BY_ID } from '@hsiabo/content';
import {
  formatTimeHHMM,
  getActiveNode,
  getMinuteOfDay,
  getVisibleChoices,
  interpolateText
} from '@hsiabo/game-core';
import { BookOpen, ChevronRight, EyeOff, FastForward, Play, Save, X } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';

export function VNOverlay() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const developerMode = useGameStore((s) => s.developerMode);
  const advanceSceneNode = useGameStore((s) => s.advanceSceneNode);
  const chooseSceneOption = useGameStore((s) => s.chooseSceneOption);
  const cancelCurrentScene = useGameStore((s) => s.cancelCurrentScene);
  const createManualCheckpoint = useGameStore((s) => s.createManualCheckpoint);
  const openModal = useGameStore((s) => s.openModal);

  const [showLog, setShowLog] = useState(false);
  const [hideUi, setHideUi] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [skipSeen, setSkipSeen] = useState(false);
  const [typedLen, setTypedLen] = useState(0);

  const active = gameState?.activeScene ?? null;
  const scene = active ? SCENES_BY_ID[active.sceneId] : null;
  const node = getActiveNode(active);
  const hasSeenBefore = Boolean(active && gameState?.completedScenes[active.sceneId]);

  const fullText = useMemo(() => {
    if (!gameState || !node || node.type !== 'line') return '';
    return interpolateText(gameState, node.text);
  }, [gameState, node]);

  const isTypingDone = node?.type !== 'line' || typedLen >= fullText.length;

  // Typewriter text effect
  useEffect(() => {
    if (!active || !node || node.type !== 'line') {
      setTypedLen(0);
      return;
    }
    if (accountMeta.settings.reducedMotion || (skipSeen && hasSeenBefore)) {
      setTypedLen(fullText.length);
      return;
    }
    setTypedLen(0);
    const intervalMs =
      accountMeta.settings.textSpeed === 'fast'
        ? 14
        : accountMeta.settings.textSpeed === 'slow'
        ? 38
        : 22;
    const t = setInterval(() => {
      setTypedLen((prev) => {
        if (prev >= fullText.length) {
          clearInterval(t);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(t);
  }, [active?.sceneId, active?.nodeId, fullText, accountMeta.settings.textSpeed, accountMeta.settings.reducedMotion, skipSeen, hasSeenBefore]);

  const handleAdvanceOrFinishType = useCallback(() => {
    if (!active || !node) return;
    if (node.type === 'line' && !isTypingDone) {
      setTypedLen(fullText.length);
      return;
    }
    advanceSceneNode();
  }, [active, node, isTypingDone, fullText.length, advanceSceneNode]);

  // Auto-advance & Skip-seen timers (strictly stops on choices)
  useEffect(() => {
    if (!active || !node || node.type !== 'line') {
      if (node?.type === 'choice') setAutoPlay(false);
      return;
    }
    if (skipSeen && hasSeenBefore) {
      const t = setTimeout(() => advanceSceneNode(), 75);
      return () => clearTimeout(t);
    }
    if (autoPlay && isTypingDone) {
      const pauseMs =
        accountMeta.settings.textSpeed === 'fast'
          ? 1100
          : accountMeta.settings.textSpeed === 'slow'
          ? 2400
          : 1650;
      const t = setTimeout(() => advanceSceneNode(), pauseMs);
      return () => clearTimeout(t);
    }
  }, [active, node, autoPlay, skipSeen, hasSeenBefore, isTypingDone, accountMeta.settings.textSpeed, advanceSceneNode]);

  // Keyboard support (Space/Enter advance, 1-4 choice shortcuts, Escape menu)
  useEffect(() => {
    if (!active) return;
    let locked = false;
    const onKey = (e: KeyboardEvent) => {
      if (locked) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (hideUi) {
          setHideUi(false);
        } else if (showLog) {
          setShowLog(false);
        } else if (active.replayMode) {
          cancelCurrentScene();
        } else {
          openModal('menu');
        }
        return;
      }
      if (node?.type === 'choice' && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        const visible = getVisibleChoices(useGameStore.getState().gameState!, active);
        const match = visible[idx];
        if (match && match.available) {
          e.preventDefault();
          chooseSceneOption(match.originalIndex);
        }
        return;
      }
      if (e.key === ' ' || e.key === 'Enter') {
        if (node?.type === 'line' || node?.type === 'end') {
          e.preventDefault();
          locked = true;
          handleAdvanceOrFinishType();
          setTimeout(() => {
            locked = false;
          }, 110);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, node, hideUi, showLog, handleAdvanceOrFinishType, cancelCurrentScene, openModal, chooseSceneOption]);

  // Multi-character staging across all portrait speakers in scene (dynamic >3 speaker rotation)
  const stageCastAll = useMemo(() => {
    if (!scene) return [];
    const seen = new Map<string, { id: string; lastExpr: string | null; lastPortrait: string | null; order: number }>();
    const activeIdx = active ? scene.nodes.findIndex((n) => n.id === active.nodeId) : 0;
    const scanUpTo = activeIdx >= 0 ? activeIdx : 0;

    scene.nodes.forEach((n, idx) => {
      if (n.type === 'line' && CHARACTER_BY_ID[n.speaker]?.hasPortrait) {
        const prev = seen.get(n.speaker);
        if (!prev) {
          seen.set(n.speaker, {
            id: n.speaker,
            lastExpr: n.expression,
            lastPortrait: n.portrait,
            order: idx
          });
        } else if (idx <= scanUpTo) {
          prev.lastExpr = n.expression ?? prev.lastExpr;
          prev.lastPortrait = n.portrait ?? prev.lastPortrait;
          prev.order = idx;
        }
      }
    });
    return [...seen.values()];
  }, [scene, active?.nodeId]);

  if (!gameState || !active || !scene || !node) return null;

  const isPhoneMode = scene.mode === 'phone';
  const visibleChoices = node.type === 'choice' ? getVisibleChoices(gameState, active) : [];
  const lineSpeakerId = node.type === 'line' ? node.speaker : '';
  const lineSpeakerDef = node.type === 'line' ? CHARACTER_BY_ID[lineSpeakerId] : undefined;
  const isNarration =
    node.type === 'line' &&
    ['narrator', 'system', 'dream_gamer', 'dream_trickster', 'teacher', 'mom', 'chair', 'delegate'].includes(
      lineSpeakerId
    );

  // Build visible portraits on stage (up to 3; dynamically rotates when >3 speakers appear)
  const activeSpeakerId = !isNarration ? lineSpeakerId : null;
  const visibleStageCast = (() => {
    if (stageCastAll.length <= 3) return stageCastAll;
    // Always keep the active speaker + 2 most recently active speakers
    const ranked = [...stageCastAll].sort((a, b) => {
      if (a.id === activeSpeakerId) return -1;
      if (b.id === activeSpeakerId) return 1;
      return b.order - a.order;
    });
    const picked = ranked.slice(0, 3);
    // Stabilize stage order alphabetically by ID unless rotating new speakers in
    return picked.sort((a, b) => a.id.localeCompare(b.id));
  })();

  const stagePortraits = visibleStageCast.map((member) => {
    const isActive = member.id === activeSpeakerId;
    const expr = isActive && node.type === 'line' ? node.expression : member.lastExpr;
    const portraitKey =
      (isActive && node.type === 'line' ? node.portrait : member.lastPortrait) ??
      `characters/${member.id}/vn/${expr || 'neutral'}.png`;
    return {
      id: member.id,
      displayName: CHARACTER_BY_ID[member.id]?.displayName ?? member.id,
      portraitKey,
      isActive,
      expression: expr
    };
  });

  const cgKey = `cg/${scene.id}.webp`;
  const cgAsset = useGameStore.getState().resolveAsset(cgKey);
  const showCg = scene.category === 'endings' && !cgAsset.isFallback;

  // ==================== PHONE-MODE CONVERSATION OVERLAY ====================
  if (isPhoneMode) {
    return (
      <div
        className="vn-overlay"
        data-testid="vn-phone-overlay"
        data-theme-family="visual-novel"
        style={{ background: 'rgba(16, 13, 26, 0.9)', justifyContent: 'center', alignItems: 'center', padding: 16 }}
      >
        <div className="modal-panel phone-frame" style={{ maxHeight: '90vh' }}>
          <div className="modal-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {scene.character && CHARACTER_BY_ID[scene.character]?.hasPortrait && (
                <AssetImage
                  logicalKey={`characters/${scene.character}/vn/neutral.png`}
                  alt={scene.title}
                  style={{ width: 32, height: 32, borderRadius: 99, objectFit: 'cover', background: 'rgba(255,247,236,0.1)' }}
                />
              )}
              <div>
                <strong style={{ fontSize: 14 }}>{scene.title}</strong>
                <div style={{ fontSize: 11, color: 'var(--text-light-muted)' }}>
                  {formatTimeHHMM(getMinuteOfDay(gameState.virtualMinute))} · 手機訊息
                  {active.replayMode ? ' · 唯讀重播' : ''}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {active.replayMode ? (
                <button type="button" className="btn btn-sm" onClick={cancelCurrentScene}>
                  退出重播
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => void createManualCheckpoint(`對話中斷: ${scene.title}`)}
                >
                  <Save size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="modal-body phone-wallpaper" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {active.history.map((h, i) => {
              const isSelf = h.speaker === 'Hsiabo' || h.speaker === '選擇';
              const speakerDef = Object.values(CHARACTER_BY_ID).find((c) => c.displayName === h.speaker || c.id === h.speaker);
              return (
                <div
                  key={i}
                  style={{
                    alignSelf: isSelf ? 'flex-end' : 'flex-start',
                    maxWidth: '86%',
                    display: 'flex',
                    alignItems: 'flex-end',
                    flexDirection: isSelf ? 'row-reverse' : 'row',
                    gap: 8
                  }}
                >
                  {!isSelf && speakerDef && (
                    speakerDef.hasPortrait ? (
                      <AssetImage
                        logicalKey={`characters/${speakerDef.id}/vn/neutral.png`}
                        alt={speakerDef.displayName}
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 99,
                          objectFit: 'cover',
                          background: 'rgba(255,247,236,0.14)',
                          flexShrink: 0
                        }}
                      />
                    ) : (
                      <span
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 99,
                          background: 'rgba(157, 188, 216, 0.25)',
                          color: 'var(--accent-sky)',
                          fontSize: 10,
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        {h.speaker.slice(0, 2)}
                      </span>
                    )
                  )}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: isSelf ? 'flex-end' : 'flex-start',
                      gap: 2
                    }}
                  >
                    <span style={{ fontSize: 10, color: 'var(--text-light-muted)' }}>{h.speaker}</span>
                    <div
                      style={{
                        background: isSelf ? 'linear-gradient(135deg, #f3bfd0, #e5a9bd)' : 'var(--surface-ivory)',
                        color: 'var(--text-dark)',
                        padding: '9px 13px',
                        borderRadius: isSelf ? '15px 15px 4px 15px' : '15px 15px 15px 4px',
                        fontSize: 13,
                        lineHeight: 1.5,
                        boxShadow: '0 4px 12px rgba(0,0,0,0.22)'
                      }}
                    >
                      {h.text}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ padding: 14, borderTop: '1px solid rgba(255,247,236,0.1)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {node.type === 'choice' ? (
              visibleChoices.map(({ choice, originalIndex, available }) => (
                <button
                  key={originalIndex}
                  type="button"
                  className="btn btn-primary"
                  disabled={!available}
                  data-testid={`vn-choice-${originalIndex}`}
                  onClick={() => chooseSceneOption(originalIndex)}
                >
                  {choice.label} {!available ? '（條件未達）' : ''}
                </button>
              ))
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                data-testid="vn-advance-btn"
                onClick={handleAdvanceOrFinishType}
              >
                {node.type === 'end' ? '結束對話' : '下一則訊息 (Space)'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== FULL-SCREEN GALGAME VN PRESENTATION ====================
  return (
    <div className="vn-overlay" data-testid="vn-overlay" data-theme-family="visual-novel">
      <div
        className="vn-stage"
        onClick={() => {
          if (hideUi) setHideUi(false);
          else if (node.type === 'line' || node.type === 'end') handleAdvanceOrFinishType();
        }}
      >
        <AssetImage logicalKey={scene.background} alt={scene.title} className="vn-bg" />

        {/* Atmospheric gradient scrim */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(20,16,32,0.38) 0%, rgba(20,16,32,0.06) 45%, rgba(20,16,32,0.72) 100%)',
            pointerEvents: 'none'
          }}
        />

        {showCg && (
          <div
            className="surface-glass"
            style={{ position: 'absolute', top: 64, right: 24, zIndex: 3, maxWidth: 260, padding: 8 }}
          >
            <AssetImage logicalKey={cgKey} alt={scene.title} style={{ width: '100%', borderRadius: 10 }} />
            <div style={{ fontSize: 11, marginTop: 4, textAlign: 'center', color: 'var(--accent-sakura)' }}>
              紀念 CG · {scene.title}
            </div>
          </div>
        )}

        {/* Top Bar Controls */}
        {!hideUi ? (
          <div
            style={{
              position: 'absolute',
              top: 14,
              left: 20,
              right: 20,
              zIndex: 5,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hud-pill" style={{ gap: 8 }}>
              <strong>{scene.title}</strong>
              {stageCastAll.length > 3 && (
                <span className="badge badge-lavender" data-testid="vn-multicast-pill">
                  同場 {stageCastAll.length} 人（動態輪替）
                </span>
              )}
              {developerMode && <span className="badge">{scene.id}</span>}
              {active.replayMode && <span className="badge badge-warn">唯讀回憶重播</span>}
            </div>

            <div className="hud-pill" style={{ gap: 6 }}>
              <button type="button" className="btn btn-sm" onClick={() => setShowLog((v) => !v)}>
                <BookOpen size={13} /> 紀錄
              </button>
              <button
                type="button"
                className={`btn btn-sm ${autoPlay ? 'btn-primary' : ''}`}
                onClick={() => setAutoPlay((v) => !v)}
              >
                <Play size={13} /> {autoPlay ? '自動中' : '自動'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${skipSeen ? 'btn-sky' : ''}`}
                disabled={!hasSeenBefore}
                title={hasSeenBefore ? '快轉已讀對話' : '首次閱讀場景不可快轉'}
                onClick={() => setSkipSeen((v) => !v)}
              >
                <FastForward size={13} /> 快轉
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setHideUi(true)}>
                <EyeOff size={13} /> 隱藏
              </button>
              {!active.replayMode ? (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => void createManualCheckpoint(`劇情中斷 · ${scene.title}`)}
                >
                  <Save size={13} /> 存檔
                </button>
              ) : (
                <button type="button" className="btn btn-danger btn-sm" onClick={cancelCurrentScene}>
                  <X size={13} /> 退出
                </button>
              )}
            </div>
          </div>
        ) : (
          <div
            style={{ position: 'absolute', top: 14, right: 20, zIndex: 6, fontSize: 12 }}
            className="badge"
          >
            點擊畫面恢復對話框 (Esc)
          </div>
        )}

        {/* Multi-character Portrait Stage */}
        <div className="vn-portraits">
          {stagePortraits.map((p) => (
            <div
              key={p.id}
              className={`vn-portrait-card ${p.isActive ? 'active-speaker' : 'dimmed'}`}
            >
              <AssetImage
                logicalKey={p.portraitKey}
                alt={p.displayName}
                style={{ height: '54vh', maxHeight: 460, objectFit: 'contain' }}
              />
              {p.isActive && p.expression && (
                <span className="badge badge-sakura" style={{ marginTop: 4 }}>
                  {p.displayName} · {p.expression}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Dialogue Box / Branching Choices */}
      {!hideUi && (
        <div className="vn-textbox-wrap">
          {node.type === 'choice' && (
            <div
              style={{
                maxWidth: 680,
                margin: '0 auto 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              {visibleChoices.map(({ choice, originalIndex, available }, idx) => (
                <button
                  key={originalIndex}
                  type="button"
                  className={`btn ${available ? 'btn-primary' : ''}`}
                  style={{
                    justifyContent: 'space-between',
                    textAlign: 'left',
                    padding: '12px 18px',
                    borderRadius: 14,
                    fontSize: 14
                  }}
                  disabled={!available}
                  data-testid={`vn-choice-${originalIndex}`}
                  onClick={() => chooseSceneOption(originalIndex)}
                >
                  <span>
                    <strong style={{ marginRight: 8 }}>{idx + 1}.</strong>
                    {choice.label}
                  </span>
                  {!available && <span className="badge badge-warn">條件未滿足</span>}
                </button>
              ))}
            </div>
          )}

          <div className={`vn-textbox ${isNarration ? 'narrator-mode' : ''}`}>
            {node.type === 'line' && (
              <>
                {!isNarration && (
                  <div className="vn-nameplate">
                    {lineSpeakerDef?.displayName ?? lineSpeakerId}
                  </div>
                )}
                <p
                  style={{
                    margin: 0,
                    fontSize: isNarration ? 16.5 : 16,
                    lineHeight: 1.75,
                    minHeight: 58,
                    fontStyle: isNarration ? 'italic' : 'normal',
                    color: isNarration ? '#e6eff8' : 'var(--surface-ivory)'
                  }}
                >
                  {fullText.slice(0, typedLen)}
                  {!isTypingDone && <span style={{ opacity: 0.7 }}>▌</span>}
                </p>
                <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', marginTop: 8, gap: 10 }}>
                  <span style={{ fontSize: 11, color: 'var(--text-light-muted)' }}>
                    點擊或按 Space {isTypingDone ? '繼續' : '顯示全文'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    data-testid="vn-advance-btn"
                    onClick={handleAdvanceOrFinishType}
                  >
                    {isTypingDone ? '繼續' : '跳至句末'} <ChevronRight size={14} />
                  </button>
                </div>
              </>
            )}

            {node.type === 'choice' && (
              <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--accent-sakura)' }}>
                請選擇上方的行動或回應（支援鍵盤數字鍵 1–{visibleChoices.length}）
              </div>
            )}

            {node.type === 'end' && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <strong style={{ color: 'var(--accent-sakura)', fontSize: 15 }}>段落完結 · {scene.title}</strong>
                  <div style={{ fontSize: 12, color: 'var(--text-light-muted)', marginTop: 2 }}>
                    {active.replayMode
                      ? '唯讀回憶重播完成（不會改動正式存檔）'
                      : '點擊確認將紀錄保存至時間線'}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-testid="vn-advance-btn"
                  onClick={advanceSceneNode}
                >
                  完成並返回 <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dialogue History Modal */}
      {showLog && (
        <div className="modal-backdrop" style={{ right: 0, zIndex: 75 }} onClick={() => setShowLog(false)}>
          <div className="modal-panel" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <strong>對話紀錄 Backlog ({active.history.length})</strong>
              <button type="button" className="btn btn-sm" onClick={() => setShowLog(false)}>
                關閉
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {active.history.map((item, i) => (
                <div key={i} className="surface-glass" style={{ padding: 10 }}>
                  <div style={{ fontSize: 11, color: 'var(--accent-sakura)', fontWeight: 700 }}>{item.speaker}</div>
                  <div style={{ fontSize: 14, marginTop: 3, lineHeight: 1.5 }}>{item.text}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
