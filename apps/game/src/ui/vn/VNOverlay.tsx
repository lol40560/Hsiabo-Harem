import { useEffect, useState } from 'react';
import { CHARACTER_BY_ID, SCENES_BY_ID } from '@hsiabo/content';
import {
  getActiveNode,
  getVisibleChoices,
  interpolateText
} from '@hsiabo/game-core';
import { useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';

export function VNOverlay() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const advanceSceneNode = useGameStore((s) => s.advanceSceneNode);
  const chooseSceneOption = useGameStore((s) => s.chooseSceneOption);
  const cancelCurrentScene = useGameStore((s) => s.cancelCurrentScene);
  const createManualCheckpoint = useGameStore((s) => s.createManualCheckpoint);
  const openModal = useGameStore((s) => s.openModal);

  const [showLog, setShowLog] = useState(false);
  const [hideUi, setHideUi] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [skipSeen, setSkipSeen] = useState(false);

  const active = gameState?.activeScene ?? null;
  const scene = active ? SCENES_BY_ID[active.sceneId] : null;
  const node = getActiveNode(active);

  const hasSeenBefore = Boolean(active && gameState?.completedScenes[active.sceneId]);

  // Auto-advance & Skip-seen timers (strictly stops at choices or end)
  useEffect(() => {
    if (!active || !node || node.type !== 'line') {
      if (node?.type === 'choice') setAutoPlay(false);
      return;
    }
    if (skipSeen && hasSeenBefore) {
      const t = setTimeout(() => advanceSceneNode(), 75);
      return () => clearTimeout(t);
    }
    if (autoPlay) {
      const speedMs =
        accountMeta.settings.textSpeed === 'fast'
          ? 1200
          : accountMeta.settings.textSpeed === 'slow'
          ? 3200
          : 2100;
      const t = setTimeout(() => advanceSceneNode(), speedMs);
      return () => clearTimeout(t);
    }
  }, [active, node, autoPlay, skipSeen, hasSeenBefore, accountMeta.settings.textSpeed, advanceSceneNode]);

  // Keyboard navigation (Space/Enter advance; Escape opens menu/pause)
  useEffect(() => {
    if (!active) return;
    let locked = false;
    const onKey = (e: KeyboardEvent) => {
      if (locked) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (hideUi) {
          setHideUi(false);
        } else if (active.replayMode) {
          cancelCurrentScene();
        } else {
          openModal('menu');
        }
        return;
      }
      if (e.key === ' ' || e.key === 'Enter') {
        if (node?.type === 'line' || node?.type === 'end') {
          e.preventDefault();
          locked = true;
          advanceSceneNode();
          setTimeout(() => {
            locked = false;
          }, 120);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, node, hideUi, advanceSceneNode, cancelCurrentScene, openModal]);

  if (!gameState || !active || !scene || !node) return null;

  const isPhoneMode = scene.mode === 'phone';
  const visibleChoices = node.type === 'choice' ? getVisibleChoices(gameState, active) : [];
  const lineSpeakerDef =
    node.type === 'line' ? CHARACTER_BY_ID[node.speaker] : undefined;
  const isNarration =
    node.type === 'line' &&
    ['narrator', 'system', 'dream_gamer', 'dream_trickster', 'teacher', 'mom', 'chair', 'delegate'].includes(
      node.speaker
    );

  const portraitKey =
    node.type === 'line' && !isNarration
      ? node.portrait ?? (lineSpeakerDef?.hasPortrait ? `characters/${node.speaker}/vn/neutral.png` : null)
      : null;

  const cgKey = `cg/${scene.id}.webp`;
  const hasCg = Boolean(useGameStore.getState().resolveAsset(cgKey)) && !useGameStore.getState().resolveAsset(cgKey).isFallback;

  if (isPhoneMode) {
    return (
      <div className="vn-overlay" data-testid="vn-phone-overlay" style={{ background: 'rgba(18, 15, 28, 0.94)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <div className="modal-panel phone-frame" style={{ maxHeight: '90vh' }}>
          <div className="modal-header">
            <div>
              <strong>{scene.title}</strong>
              <div style={{ fontSize: 11, color: '#cfc8de' }}>
                手機對話模式 {active.replayMode ? '· READ-ONLY REPLAY' : ''}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {active.replayMode && (
                <button type="button" className="btn btn-sm" onClick={cancelCurrentScene}>
                  結束重播
                </button>
              )}
              {!active.replayMode && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => void createManualCheckpoint(`場景中斷: ${scene.id}`)}
                >
                  存檔
                </button>
              )}
            </div>
          </div>

          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {active.history.map((h, i) => {
              const isSelf = h.speaker === 'Hsiabo' || h.speaker === '選擇';
              return (
                <div
                  key={i}
                  style={{
                    alignSelf: isSelf ? 'flex-end' : 'flex-start',
                    maxWidth: '84%',
                    background: isSelf ? 'var(--accent-sakura)' : 'rgba(255,247,236,0.1)',
                    color: isSelf ? 'var(--bg-midnight)' : 'var(--text-light)',
                    padding: '8px 12px',
                    borderRadius: 12,
                    fontSize: 13
                  }}
                >
                  <div style={{ fontSize: 10, opacity: 0.78, marginBottom: 2 }}>{h.speaker}</div>
                  <div>{h.text}</div>
                </div>
              );
            })}
          </div>

          <div style={{ padding: 14, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {node.type === 'choice' ? (
              visibleChoices.map(({ choice, originalIndex, available }) => (
                <button
                  key={originalIndex}
                  type="button"
                  className="btn btn-primary"
                  disabled={!available}
                  onClick={() => chooseSceneOption(originalIndex)}
                >
                  {choice.label} {!available ? '(條件未達)' : ''}
                </button>
              ))
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                data-testid="vn-advance-btn"
                onClick={advanceSceneNode}
              >
                {node.type === 'end' ? '結束對話並結算' : '下一則訊息 (Space)'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="vn-overlay" data-testid="vn-overlay">
      <div
        className="vn-stage"
        onClick={() => {
          if (hideUi) {
            setHideUi(false);
          } else if (node.type === 'line' || node.type === 'end') {
            advanceSceneNode();
          }
        }}
      >
        <AssetImage
          logicalKey={scene.background}
          alt={scene.title}
          className="vn-bg"
        />

        {hasCg && scene.category === 'endings' && (
          <div style={{ position: 'absolute', top: 18, right: 18, zIndex: 3, maxWidth: 240 }} className="card">
            <AssetImage logicalKey={cgKey} alt={scene.title} style={{ width: '100%', borderRadius: 8 }} />
            <div style={{ fontSize: 11, marginTop: 4, textAlign: 'center' }}>CG Placeholder: {scene.id}</div>
          </div>
        )}

        {/* Top Scene Header */}
        {!hideUi && (
          <div
            style={{
              position: 'absolute',
              top: 12,
              left: 16,
              right: 16,
              zIndex: 5,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hud-pill">
              <strong>{scene.title}</strong>
              <span className="badge">{scene.id}</span>
              {active.replayMode && <span className="badge badge-warn">READ-ONLY REPLAY</span>}
            </div>
            <div className="hud-pill" style={{ gap: 6 }}>
              <button type="button" className="btn btn-sm" onClick={() => setShowLog((v) => !v)}>
                對話紀錄
              </button>
              <button
                type="button"
                className={`btn btn-sm ${autoPlay ? 'btn-primary' : ''}`}
                onClick={() => setAutoPlay((v) => !v)}
              >
                {autoPlay ? 'Auto 中' : 'Auto'}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${skipSeen ? 'btn-sky' : ''}`}
                disabled={!hasSeenBefore}
                title={hasSeenBefore ? '快轉已讀對話' : '僅能跳過已讀過之場景'}
                onClick={() => setSkipSeen((v) => !v)}
              >
                Skip 已讀
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setHideUi(true)}>
                隱藏介面
              </button>
              {!active.replayMode ? (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => void createManualCheckpoint(`VN 中斷 (${scene.id})`)}
                >
                  存檔
                </button>
              ) : (
                <button type="button" className="btn btn-danger btn-sm" onClick={cancelCurrentScene}>
                  退出重播
                </button>
              )}
              {!active.externalTransaction && !active.replayMode && (
                <button type="button" className="btn btn-sm" onClick={cancelCurrentScene}>
                  返回
                </button>
              )}
            </div>
          </div>
        )}

        {/* Portrait Layer */}
        <div className="vn-portraits">
          {scene.character &&
            scene.character !== (node.type === 'line' ? node.speaker : '') &&
            CHARACTER_BY_ID[scene.character]?.hasPortrait && (
              <div className="vn-portrait-card dimmed">
                <AssetImage
                  logicalKey={`characters/${scene.character}/vn/neutral.png`}
                  alt={scene.character}
                  style={{ height: '48vh', maxHeight: 420, objectFit: 'contain' }}
                />
              </div>
            )}

          {portraitKey && (
            <div className="vn-portrait-card">
              <AssetImage
                logicalKey={portraitKey}
                alt={lineSpeakerDef?.displayName ?? ''}
                style={{ height: '54vh', maxHeight: 460, objectFit: 'contain' }}
              />
              {node.type === 'line' && node.expression && (
                <span className="badge" style={{ marginTop: 4 }}>
                  表情：{node.expression}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Textbox */}
      {!hideUi && (
        <div className="vn-textbox-wrap">
          <div className="vn-textbox">
            {node.type === 'line' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="badge" style={{ background: 'var(--accent-sakura)', color: 'var(--bg-midnight)', fontSize: 13 }}>
                    {lineSpeakerDef?.displayName ?? node.speaker}
                  </span>
                  <span style={{ fontSize: 11, color: '#cfc8de' }}>點擊對話框或按 Space 繼續</span>
                </div>
                <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7, minHeight: 54 }}>
                  {interpolateText(gameState, node.text)}
                </p>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    data-testid="vn-advance-btn"
                    onClick={advanceSceneNode}
                  >
                    繼續 ▶
                  </button>
                </div>
              </>
            )}

            {node.type === 'choice' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 13, color: 'var(--accent-sakura)', fontWeight: 700 }}>
                  請選擇行動或回答：
                </div>
                {visibleChoices.map(({ choice, originalIndex, available }) => (
                  <button
                    key={originalIndex}
                    type="button"
                    className={`btn ${available ? 'btn-primary' : ''}`}
                    style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '10px 14px' }}
                    disabled={!available}
                    data-testid={`vn-choice-${originalIndex}`}
                    onClick={() => chooseSceneOption(originalIndex)}
                  >
                    <span>{choice.label}</span>
                    {!available && (
                      <span className="badge badge-warn" style={{ marginLeft: 'auto' }}>
                        條件未達成
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {node.type === 'end' && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div>
                  <strong style={{ color: 'var(--accent-sakura)' }}>場景完結 · {scene.title}</strong>
                  <div style={{ fontSize: 12, color: '#cfc8de' }}>
                    {active.replayMode
                      ? '唯讀回放完成（不會改動正式進度與資源）'
                      : '點擊完成以寫入紀錄並繼續遊戲'}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-testid="vn-advance-btn"
                  onClick={advanceSceneNode}
                >
                  完成並返回
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Backlog Drawer */}
      {showLog && (
        <div
          className="modal-backdrop"
          style={{ right: 0, zIndex: 75 }}
          onClick={() => setShowLog(false)}
        >
          <div className="modal-panel" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <strong>對話紀錄 Backlog ({active.history.length})</strong>
              <button type="button" className="btn btn-sm" onClick={() => setShowLog(false)}>關閉</button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {active.history.map((item, i) => (
                <div key={i} className="card" style={{ padding: 10 }}>
                  <div style={{ fontSize: 11, color: 'var(--accent-sakura)', fontWeight: 700 }}>{item.speaker}</div>
                  <div style={{ fontSize: 14, marginTop: 2 }}>{item.text}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
