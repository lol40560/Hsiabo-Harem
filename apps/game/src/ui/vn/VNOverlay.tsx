import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ASSET_REGISTRY, CHARACTER_BY_ID, SCENES_BY_ID } from '@hsiabo/content';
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
import { useViewportProfile } from '../hooks/useViewportProfile';
import { resolvePresentationTheme } from '../theme/themeResolver';
import { SakuraIIVNPrototype } from './SakuraIIVNPrototype';

const CHAR_ACCENT_VAR: Record<string, string> = {
  hsiabo: 'var(--char-hsiabo)',
  qvb: 'var(--char-qvb)',
  big_c: 'var(--char-big_c)',
  big_a: 'var(--char-big_a)',
  gia: 'var(--char-gia)',
  jj: 'var(--char-jj)',
  big_j: 'var(--char-big_j)',
  melody: 'var(--char-melody)'
};

export function getVnPortraitAnchorLeft(totalCount: number, index: number): string {
  if (totalCount <= 1) return '50%';
  if (totalCount === 2) return index === 0 ? '32%' : '68%';
  if (index === 0) return '20%';
  if (index === 1) return '50%';
  return '80%';
}

export function VNOverlay() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const developerMode = useGameStore((s) => s.developerMode);
  const vnProtoMode = useGameStore((s) => s.vnProtoMode);
  const setVnProtoMode = useGameStore((s) => s.setVnProtoMode);
  const advanceSceneNode = useGameStore((s) => s.advanceSceneNode);
  const chooseSceneOption = useGameStore((s) => s.chooseSceneOption);
  const cancelCurrentScene = useGameStore((s) => s.cancelCurrentScene);
  const createManualCheckpoint = useGameStore((s) => s.createManualCheckpoint);
  const quickSaveCurrent = useGameStore((s) => s.quickSaveCurrent);
  const quickLoadCurrent = useGameStore((s) => s.quickLoadCurrent);
  const openModal = useGameStore((s) => s.openModal);

  const viewport = useViewportProfile();
  const [showLog, setShowLog] = useState(false);
  const [hideUi, setHideUi] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [skipSeen, setSkipSeen] = useState(false);
  const [typedLen, setTypedLen] = useState(0);
  const lastAdvanceTsRef = useRef(0);

  const active = gameState?.activeScene ?? null;
  const scene = active ? SCENES_BY_ID[active.sceneId] : null;
  const node = getActiveNode(active);
  const hasSeenBefore = Boolean(active && gameState?.completedScenes[active.sceneId]);
  const resolveAsset = useGameStore((s) => s.resolveAsset);

  // B12: Always close backlog & transient UI state when entering a new scene (e.g. dreams)
  useEffect(() => {
    setShowLog(false);
    setHideUi(false);
    setAutoPlay(false);
    setSkipSeen(false);
  }, [active?.sceneId]);

  useEffect(() => {
    if (!scene || !active || typeof Image === 'undefined') return;
    const tier = viewport.isMobile ? 'mobile' : 'desktop';
    const keysToPreload = new Set<string>([scene.background]);
    const idx = scene.nodes.findIndex((n) => n.id === active.nodeId);
    if (idx >= 0) {
      for (let i = idx + 1; i <= Math.min(scene.nodes.length - 1, idx + 2); i += 1) {
        const upcoming = scene.nodes[i];
        if (upcoming?.type === 'line' && CHARACTER_BY_ID[upcoming.speaker]?.hasPortrait) {
          const pk = upcoming.portrait ?? `characters/${upcoming.speaker}/vn/${upcoming.expression || 'neutral'}.png`;
          keysToPreload.add(pk);
        }
      }
    }
    for (const key of keysToPreload) {
      const resolved = resolveAsset(key, tier);
      if (resolved.isApproved) {
        const img = new Image();
        img.decoding = 'async';
        img.src = resolved.url;
      }
    }
  }, [scene, active?.nodeId, viewport.isMobile, resolveAsset]);

  const fullText = useMemo(() => {
    if (!gameState || !node || node.type !== 'line') return '';
    return interpolateText(gameState, node.text);
  }, [gameState, node]);

  const isTypingDone = node?.type !== 'line' || typedLen >= fullText.length;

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
  }, [
    active?.sceneId,
    active?.nodeId,
    fullText,
    accountMeta.settings.textSpeed,
    accountMeta.settings.reducedMotion,
    skipSeen,
    hasSeenBefore
  ]);

  const handleAdvanceOrFinishType = useCallback(() => {
    if (!active || !node) return;
    const now = performance.now();
    if (now - lastAdvanceTsRef.current < 110) return;
    lastAdvanceTsRef.current = now;

    if (node.type === 'line' && !isTypingDone) {
      setTypedLen(fullText.length);
      return;
    }
    advanceSceneNode();
  }, [active, node, isTypingDone, fullText.length, advanceSceneNode]);

  useEffect(() => {
    if (!active || !node || node.type !== 'line') {
      if (node?.type === 'choice') {
        setAutoPlay(false);
        setSkipSeen(false);
      }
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

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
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
      if (showLog) return;
      if (e.altKey && (e.key === 'v' || e.key === 'V') && vnProtoMode !== 'classic') {
        e.preventDefault();
        setVnProtoMode(vnProtoMode === 'aokana' ? 'senren' : 'aokana');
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
          handleAdvanceOrFinishType();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, node, hideUi, showLog, vnProtoMode, setVnProtoMode, handleAdvanceOrFinishType, cancelCurrentScene, openModal, chooseSceneOption]);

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

  // B12: Ensure opening line 0 is never missing from backlog even on legacy saves (kept above early return)
  const backlogHistory = useMemo(() => {
    if (!active) return [];
    if (active.history.length > 0) return active.history;
    if (scene && node?.type === 'line') {
      const sp = CHARACTER_BY_ID[node.speaker]?.displayName ?? node.speaker;
      return [{ speaker: sp, text: fullText }];
    }
    return [];
  }, [active, scene, node, fullText]);

  if (!gameState || !active || !scene || !node) return null;

  const presentationThemeMode = accountMeta.settings.presentationThemeMode ?? 'follow_time';
  const theme = resolvePresentationTheme(gameState.virtualMinute, gameState.inJapan, presentationThemeMode);
  const vnTone = theme.colorMode;

  const isPhoneMode = scene.mode === 'phone';
  const visibleChoices = node.type === 'choice' ? getVisibleChoices(gameState, active) : [];
  const lineSpeakerId = node.type === 'line' ? node.speaker : '';
  const lineSpeakerDef = node.type === 'line' ? CHARACTER_BY_ID[lineSpeakerId] : undefined;
  const isNarration =
    node.type === 'line' &&
    ['narrator', 'system', 'dream_gamer', 'dream_trickster', 'teacher', 'mom', 'chair', 'delegate'].includes(
      lineSpeakerId
    );
  const speakerAccent = CHAR_ACCENT_VAR[lineSpeakerId] ?? 'var(--brand-sakura)';

  const activeSpeakerId = !isNarration ? lineSpeakerId : null;
  const visibleStageCast = (() => {
    if (stageCastAll.length <= 3) return stageCastAll;
    const ranked = [...stageCastAll].sort((a, b) => {
      if (a.id === activeSpeakerId) return -1;
      if (b.id === activeSpeakerId) return 1;
      return b.order - a.order;
    });
    const picked = ranked.slice(0, 3);
    return picked.sort((a, b) => a.id.localeCompare(b.id));
  })();

  const stagePortraits = visibleStageCast.map((member, index) => {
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
      expression: expr,
      anchorLeft: getVnPortraitAnchorLeft(visibleStageCast.length, index),
      accent: CHAR_ACCENT_VAR[member.id] ?? 'var(--brand-sakura)'
    };
  });

  const cgKey = `cg/${scene.id}.webp`;
  const cgAsset = useGameStore.getState().resolveAsset(cgKey);
  const showCg = scene.category === 'endings' && Boolean(cgAsset.isApproved || (developerMode && ASSET_REGISTRY.entries[cgKey]));

  // ==================== PHONE-MODE CONVERSATION OVERLAY ====================
  if (isPhoneMode) {
    return (
      <div
        className="vn-overlay vn-phone-backdrop"
        data-testid="vn-phone-overlay"
        data-theme-family="visual-novel"
        data-vn-tone={vnTone}
      >
        <div
          className={`modal-panel phone-frame ${viewport.isMobile ? 'mobile-phone-fullscreen' : ''}`}
          style={{ maxHeight: viewport.isMobile ? '100dvh' : '90dvh' }}
        >
          <div className="modal-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {scene.character && CHARACTER_BY_ID[scene.character]?.hasPortrait && (
                <AssetImage
                  logicalKey={`characters/${scene.character}/vn/neutral.png`}
                  alt={scene.title}
                  style={{ width: 32, height: 32, borderRadius: 99, objectFit: 'cover', objectPosition: '50% 14%', background: 'rgba(255,247,236,0.1)' }}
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
                  aria-label="建立劇情檢查點"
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
              const speakerDef = Object.values(CHARACTER_BY_ID).find(
                (c) => c.displayName === h.speaker || c.id === h.speaker
              );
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
                          width: 28,
                          height: 28,
                          borderRadius: 99,
                          objectFit: 'cover',
                          objectPosition: '50% 14%',
                          background: 'rgba(255,247,236,0.14)',
                          flexShrink: 0
                        }}
                      />
                    ) : (
                      <span className="vn-phone-avatar-fallback">{h.speaker.slice(0, 2)}</span>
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
                    <div className={`vn-phone-bubble ${isSelf ? 'is-self' : 'is-other'}`}>{h.text}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="vn-phone-footer">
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

  // ==================== PROJECT SAKURA II PROTOTYPE PRESENTATION ====================
  const activeSpeakerPortraitKey =
    node.type === 'line' && !isNarration && CHARACTER_BY_ID[lineSpeakerId]?.hasPortrait
      ? (node.portrait ?? `characters/${lineSpeakerId}/vn/${node.expression || 'neutral'}.png`)
      : null;

  if (vnProtoMode !== 'classic') {
    return (
      <>
        <SakuraIIVNPrototype
          treatment={vnProtoMode}
          vnTone={vnTone}
          timeTheme={theme.timeTheme}
          scene={scene}
          active={active}
          node={node}
          fullText={fullText}
          typedLen={typedLen}
          isTypingDone={isTypingDone}
          isNarration={isNarration}
          lineSpeakerId={lineSpeakerId}
          lineSpeakerName={lineSpeakerDef?.displayName ?? lineSpeakerId}
          lineSpeakerPortraitKey={activeSpeakerPortraitKey}
          stagePortraits={stagePortraits}
          totalCastCount={stageCastAll.length}
          visibleChoices={visibleChoices}
          hasSeenBefore={hasSeenBefore}
          showCg={showCg}
          cgKey={cgKey}
          hideUi={hideUi}
          autoPlay={autoPlay}
          skipSeen={skipSeen}
          onToggleHideUi={setHideUi}
          onToggleShowLog={() => setShowLog((v) => !v)}
          onToggleAutoPlay={() => setAutoPlay((v) => !v)}
          onToggleSkipSeen={() => setSkipSeen((v) => !v)}
          onAdvanceOrFinishType={handleAdvanceOrFinishType}
          onAdvanceSceneNode={advanceSceneNode}
          onChooseOption={chooseSceneOption}
          onSaveCheckpoint={() => void createManualCheckpoint(`劇情中斷 · ${scene.title}`)}
          onQuickSave={() => void quickSaveCurrent()}
          onQuickLoad={() => void quickLoadCurrent()}
          onExitReplay={cancelCurrentScene}
          onOpenMenu={() => openModal('menu')}
        />
        {showLog && (
          <div
            className="modal-backdrop s2-history-backdrop"
            style={{ right: 0, zIndex: 75 }}
            data-testid="vn-history-modal"
            onClick={() => setShowLog(false)}
          >
            <div
              className="s2-history-panel"
              data-theme-family="visual-novel"
              data-vn-tone={vnTone}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="s2-history-header">
                <div className="s2-history-title-group">
                  <span className="s2-four-dot s2-history-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                  </span>
                  <strong>對話紀錄 · {scene.title}</strong>
                  <span className="s2-history-count num-tabular">{backlogHistory.length} 句</span>
                </div>
                <button type="button" className="s2-history-close" onClick={() => setShowLog(false)}>
                  關閉 (Esc)
                </button>
              </div>
              <div className="s2-history-body">
                {backlogHistory.length === 0 ? (
                  <div className="s2-history-empty">尚未有已閱讀的對話紀錄</div>
                ) : (
                  backlogHistory.map((item, i) => (
                    <div key={i} className="s2-history-entry">
                      <div className="s2-history-speaker">{item.speaker}</div>
                      <div className="s2-history-line">{item.text}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // ==================== FULL-SCREEN GALGAME VN PRESENTATION (CLASSIC v3.6B) ====================
  return (
    <div
      className={`vn-overlay vn-tone-${vnTone}`}
      data-testid="vn-overlay"
      data-theme-family="visual-novel"
      data-vn-tone={vnTone}
    >
      <div
        className="vn-stage"
        onClick={() => {
          if (hideUi) setHideUi(false);
          else if (node.type === 'line' || node.type === 'end') handleAdvanceOrFinishType();
        }}
      >
        <AssetImage logicalKey={scene.background} alt={scene.title} className="vn-bg" />

        {/* Coordinated Daytime/Nighttime Atmospheric Vignette */}
        <div className={`vn-stage-scrim vn-scrim-${theme.timeTheme}`} />

        {/* Full-screen or Framed CG Presentation */}
        {showCg && (
          <div className="vn-cg-stage" data-testid="vn-cg-layer">
            <div className="vn-cg-frame">
              <AssetImage logicalKey={cgKey} alt={scene.title} className="vn-cg-image" />
              <div className="vn-cg-caption">{scene.title}</div>
            </div>
          </div>
        )}

        {/* Top Control Strip */}
        {!hideUi ? (
          <div className="vn-top-controls" onClick={(e) => e.stopPropagation()}>
            <div className="vn-scene-pill">
              <strong className="vn-scene-title">{scene.title}</strong>
              {stageCastAll.length > 3 && (
                <span className="vn-chip-accent" data-testid="vn-multicast-pill">
                  同場 {stageCastAll.length} 人輪替
                </span>
              )}
              {developerMode && <span className="vn-chip-muted">{scene.id}</span>}
              {active.replayMode && <span className="vn-chip-warn">唯讀回憶重播</span>}
            </div>

            <div className="vn-control-strip" role="toolbar" aria-label="劇情閱讀控制">
              <button
                type="button"
                className="vn-ctrl-btn"
                data-testid="vn-history-btn"
                onClick={() => setShowLog((v) => !v)}
              >
                <BookOpen size={14} /> <span>紀錄</span>
              </button>
              <button
                type="button"
                className={`vn-ctrl-btn ${autoPlay ? 'is-active' : ''}`}
                data-testid="vn-auto-btn"
                onClick={() => setAutoPlay((v) => !v)}
              >
                <Play size={14} /> <span>{autoPlay ? '自動中' : '自動'}</span>
              </button>
              <button
                type="button"
                className={`vn-ctrl-btn ${skipSeen ? 'is-active' : ''}`}
                data-testid="vn-skip-btn"
                disabled={!hasSeenBefore}
                title={hasSeenBefore ? '快轉已讀對話' : '首次閱讀場景不可快轉'}
                onClick={() => setSkipSeen((v) => !v)}
              >
                <FastForward size={14} /> <span>快轉</span>
              </button>
              <button
                type="button"
                className="vn-ctrl-btn"
                data-testid="vn-hide-btn"
                onClick={() => setHideUi(true)}
              >
                <EyeOff size={14} /> <span>隱藏</span>
              </button>
              {!active.replayMode ? (
                <button
                  type="button"
                  className="vn-ctrl-btn"
                  data-testid="vn-save-btn"
                  onClick={() => void createManualCheckpoint(`劇情中斷 · ${scene.title}`)}
                >
                  <Save size={14} /> <span>存檔</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="vn-ctrl-btn is-danger"
                  onClick={cancelCurrentScene}
                >
                  <X size={14} /> <span>退出</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="vn-restore-chip"
            onClick={(e) => {
              e.stopPropagation();
              setHideUi(false);
            }}
          >
            點擊畫面恢復對話框 (Esc)
          </button>
        )}

        {/* Anchored Multi-Character Stage (1:50%, 2:32%/68%, 3:20%/50%/80%) */}
        {!showCg && (
          <div className="vn-portraits" data-cast-count={stagePortraits.length}>
            {stagePortraits.map((p) => (
              <div
                key={p.id}
                className={`vn-portrait-card ${p.isActive ? 'active-speaker' : 'dimmed'}`}
                style={{ left: p.anchorLeft }}
                data-testid={`vn-portrait-${p.id}`}
                data-portrait-anchor={p.anchorLeft}
                data-portrait-key={p.portraitKey}
              >
                <AssetImage
                  logicalKey={p.portraitKey}
                  alt={p.displayName}
                  className="vn-portrait-img"
                />
                {developerMode && p.isActive && p.expression && (
                  <span className="vn-dev-expr-tag">
                    {p.displayName} · {p.expression}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Dialogue Box / Branching Choices */}
      {!hideUi && (
        <div className="vn-textbox-wrap">
          {node.type === 'choice' && (
            <div className="vn-choices-stack">
              {visibleChoices.map(({ choice, originalIndex, available }, idx) => (
                <button
                  key={originalIndex}
                  type="button"
                  className={`vn-choice-card ${available ? 'is-available' : 'is-locked'}`}
                  disabled={!available}
                  data-testid={`vn-choice-${originalIndex}`}
                  onClick={() => chooseSceneOption(originalIndex)}
                >
                  <span className="vn-choice-index num-tabular">{idx + 1}</span>
                  <span className="vn-choice-label">{choice.label}</span>
                  {!available && <span className="vn-choice-lock-tag">條件未滿足</span>}
                </button>
              ))}
            </div>
          )}

          <div
            className={`vn-textbox ${isNarration ? 'narrator-mode' : ''}`}
            style={!isNarration && node.type === 'line' ? ({ '--vn-speaker-accent': speakerAccent } as React.CSSProperties) : undefined}
          >
            {node.type === 'line' && (
              <>
                {!isNarration && (
                  <div className="vn-nameplate" data-testid="vn-speaker-nameplate">
                    <span className="vn-nameplate-dot" aria-hidden="true" />
                    <span>{lineSpeakerDef?.displayName ?? lineSpeakerId}</span>
                  </div>
                )}
                <div className="vn-dialogue-scroll">
                  <p className={`vn-dialogue-text ${isNarration ? 'is-narration' : ''}`}>
                    {fullText.slice(0, typedLen)}
                    {!isTypingDone && <span className="vn-caret" aria-hidden="true">▌</span>}
                  </p>
                </div>
                <div className="vn-textbox-footer">
                  <span className="vn-hint-text">
                    點擊或按 Space {isTypingDone ? '繼續' : '顯示全文'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm vn-next-btn"
                    data-testid="vn-advance-btn"
                    onClick={handleAdvanceOrFinishType}
                  >
                    {isTypingDone ? '繼續' : '跳至句末'} <ChevronRight size={14} />
                  </button>
                </div>
              </>
            )}

            {node.type === 'choice' && (
              <div className="vn-choice-prompt">
                請選擇上方的行動或回應（支援鍵盤數字鍵 1–{visibleChoices.length}）
              </div>
            )}

            {node.type === 'end' && (
              <div className="vn-end-card">
                <div>
                  <strong className="vn-end-title">段落完結 · {scene.title}</strong>
                  <div className="vn-end-sub">
                    {active.replayMode
                      ? '唯讀回憶重播完成（不會改動正式存檔）'
                      : '點擊確認將紀錄保存至時間線'}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary vn-next-btn"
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
        <div
          className="modal-backdrop"
          style={{ right: 0, zIndex: 75 }}
          data-testid="vn-history-modal"
          onClick={() => setShowLog(false)}
        >
          <div
            className="modal-panel"
            data-theme-family="memories"
            style={{ maxWidth: 660 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <strong>對話紀錄 ({backlogHistory.length})</strong>
              <button type="button" className="btn btn-sm" onClick={() => setShowLog(false)}>
                關閉 (Esc)
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {backlogHistory.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 24, opacity: 0.7 }}>尚未有已閱讀的對話紀錄</div>
              ) : (
                backlogHistory.map((item, i) => (
                  <div key={i} className="vn-history-entry">
                    <div className="vn-history-speaker">{item.speaker}</div>
                    <div className="vn-history-line">{item.text}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
