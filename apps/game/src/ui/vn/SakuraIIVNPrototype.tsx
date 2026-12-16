import { useEffect, useState } from 'react';
import type { AuthoredScene, SceneNode } from '@hsiabo/content';
import type { ActiveSceneState, getVisibleChoices } from '@hsiabo/game-core';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  FastForward,
  FolderOpen,
  Play,
  Save,
  Settings,
  X,
  Zap
} from 'lucide-react';
import { AssetImage } from '../components/AssetImage';
import './sakura-ii-vn.css';

export interface StagePortraitItem {
  id: string;
  displayName: string;
  portraitKey: string;
  isActive: boolean;
  expression: string | null;
  anchorLeft: string;
  accent: string;
}

export interface SakuraIIVNPrototypeProps {
  treatment: 'aokana' | 'senren';
  vnTone: 'light' | 'dark';
  timeTheme: 'morning' | 'afternoon' | 'dusk' | 'night';
  scene: AuthoredScene;
  active: ActiveSceneState;
  node: SceneNode;
  fullText: string;
  typedLen: number;
  isTypingDone: boolean;
  isNarration: boolean;
  lineSpeakerId: string;
  lineSpeakerName: string;
  lineSpeakerPortraitKey: string | null;
  stagePortraits: StagePortraitItem[];
  totalCastCount?: number;
  visibleChoices: ReturnType<typeof getVisibleChoices>;
  hasSeenBefore: boolean;
  showCg: boolean;
  cgKey: string;
  hideUi: boolean;
  autoPlay: boolean;
  skipSeen: boolean;
  onToggleHideUi: (next: boolean) => void;
  onToggleShowLog: () => void;
  onToggleAutoPlay: () => void;
  onToggleSkipSeen: () => void;
  onAdvanceOrFinishType: () => void;
  onAdvanceSceneNode: () => void;
  onChooseOption: (originalIndex: number) => void;
  onSaveCheckpoint: () => void;
  onQuickSave?: () => void;
  onQuickLoad?: () => void;
  onExitReplay: () => void;
  onOpenMenu: () => void;
}

const CHAR_NAMEPLATE_THEME: Record<string, { bg: string; tip: string }> = {
  hsiabo: { bg: 'linear-gradient(135deg, #b88412, #d49d27)', tip: '#c9931d' },
  qvb: { bg: 'linear-gradient(135deg, #be5d82, #d67a9d)', tip: '#cc6e91' },
  big_c: { bg: 'linear-gradient(135deg, #3c79b0, #5794cc)', tip: '#4a87be' },
  big_a: { bg: 'linear-gradient(135deg, #2d8052, #469d6d)', tip: '#3a8f60' },
  gia: { bg: 'linear-gradient(135deg, #be6b2a, #d88442)', tip: '#cc7836' },
  jj: { bg: 'linear-gradient(135deg, #6d579d, #8973ba)', tip: '#7b65ac' },
  big_j: { bg: 'linear-gradient(135deg, #b44a49, #ce6463)', tip: '#c25756' },
  melody: { bg: 'linear-gradient(135deg, #7d50a8, #996bc4)', tip: '#8b5eb7' }
};

function resolvePrototypeAnchorLeft(totalCount: number, index: number): string {
  if (totalCount <= 1) return '50%';
  if (totalCount === 2) return index === 0 ? '27%' : '73%';
  if (index === 0) return '19%';
  if (index === 1) return '50%';
  return '81%';
}

export function SakuraIIVNPrototype({
  treatment,
  vnTone,
  timeTheme,
  scene,
  active,
  node,
  fullText,
  typedLen,
  isTypingDone,
  isNarration,
  lineSpeakerId,
  lineSpeakerName,
  lineSpeakerPortraitKey,
  stagePortraits,
  totalCastCount = 0,
  visibleChoices,
  hasSeenBefore,
  showCg,
  cgKey,
  hideUi,
  autoPlay,
  skipSeen,
  onToggleHideUi,
  onToggleShowLog,
  onToggleAutoPlay,
  onToggleSkipSeen,
  onAdvanceOrFinishType,
  onAdvanceSceneNode,
  onChooseOption,
  onSaveCheckpoint,
  onQuickSave,
  onQuickLoad,
  onExitReplay,
  onOpenMenu
}: SakuraIIVNPrototypeProps) {
  const [senrenMenuOpen, setSenrenMenuOpen] = useState(false);

  const npTheme = CHAR_NAMEPLATE_THEME[lineSpeakerId] ?? {
    bg: 'linear-gradient(135deg, #be5d82, #d67a9d)',
    tip: '#cc6e91'
  };

  useEffect(() => {
    setSenrenMenuOpen(false);
  }, [active.sceneId]);

  const stop = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <div
      className={`s2-vn-root vn-tone-${vnTone}`}
      data-testid="vn-overlay"
      data-theme-family="visual-novel"
      data-vn-tone={vnTone}
      data-vn-treatment={treatment}
      style={
        {
          '--s2-nameplate-bg': npTheme.bg,
          '--s2-nameplate-tip': npTheme.tip
        } as React.CSSProperties
      }
    >
      <div
        className="s2-vn-stage"
        onClick={() => {
          if (hideUi) onToggleHideUi(false);
          else if (node.type === 'line' || node.type === 'end') onAdvanceOrFinishType();
        }}
      >
        <AssetImage logicalKey={scene.background} alt={scene.title} className="s2-vn-bg" />
        <div className={`s2-vn-scrim is-${timeTheme}`} />

        {showCg && (
          <div className="s2-cg-stage" data-testid="vn-cg-layer">
            <div className="s2-cg-frame">
              <AssetImage logicalKey={cgKey} alt={scene.title} className="s2-cg-image" />
            </div>
          </div>
        )}

        {!showCg && (
          <div className="s2-portraits-layer" data-cast-count={stagePortraits.length}>
            {stagePortraits.map((p, idx) => (
              <div
                key={p.id}
                className={`s2-portrait-slot ${p.isActive ? 'is-active' : 'is-inactive'}`}
                style={{ left: resolvePrototypeAnchorLeft(stagePortraits.length, idx) }}
                data-testid={`vn-portrait-${p.id}`}
                data-portrait-key={p.portraitKey}
              >
                <AssetImage
                  logicalKey={p.portraitKey}
                  alt={p.displayName}
                  className="s2-portrait-img"
                />
              </div>
            ))}
          </div>
        )}

        {!hideUi && totalCastCount > 3 && (
          <div className="s2-multicast-chip" data-testid="vn-multicast-pill">
            同場 {totalCastCount} 人輪替
          </div>
        )}

        {hideUi && (
          <button
            type="button"
            className="s2-restore-chip"
            onClick={(e) => {
              e.stopPropagation();
              onToggleHideUi(false);
            }}
          >
            點擊畫面恢復對話框 (Esc)
          </button>
        )}

        {/* Branching Choice Ribbons */}
        {!hideUi && node.type === 'choice' && (
          <div className="s2-choices-overlay" onClick={stop}>
            {visibleChoices.map(({ choice, originalIndex, available }, idx) => (
              <button
                key={originalIndex}
                type="button"
                className="s2-choice-ribbon"
                disabled={!available}
                data-testid={`vn-choice-${originalIndex}`}
                onClick={() => onChooseOption(originalIndex)}
              >
                <span className="s2-choice-num num-tabular">{idx + 1}</span>
                <span>{choice.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* ==================== TREATMENT A: COMPACT FLOATING SAKURA STATIONERY (Phase 1B) ==================== */}
        {!hideUi && treatment === 'aokana' && (
          <div className="s2-aokana-wrap" onClick={stop}>
            <div
              className={`s2-aokana-box ${isNarration ? 'is-narration' : ''} ${
                node.type === 'choice' ? 'is-choice-prompt' : ''
              }`}
              onClick={() => {
                if (node.type === 'line' || node.type === 'end') onAdvanceOrFinishType();
              }}
            >
              {node.type === 'line' && !isNarration && (
                <div className="s2-aokana-nameplate" data-testid="vn-speaker-nameplate">
                  <span className="s2-four-dot" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                  </span>
                  <span>{lineSpeakerName}</span>
                </div>
              )}

              {/* Cohesive Unified Quick-Control Rail integrated cleanly into top-right frame lip */}
              <div className="s2-unified-rail" role="toolbar" aria-label="視覺小說控制">
                <button
                  type="button"
                  className="s2-rail-btn"
                  data-testid="vn-history-btn"
                  title="對話紀錄"
                  aria-label="對話紀錄"
                  onClick={onToggleShowLog}
                >
                  <BookOpen size={12.5} />
                  <span>紀錄</span>
                </button>
                <button
                  type="button"
                  className={`s2-rail-btn ${autoPlay ? 'is-active' : ''}`}
                  data-testid="vn-auto-btn"
                  title="自動播放"
                  aria-label="自動播放"
                  onClick={onToggleAutoPlay}
                >
                  <Play size={12} />
                  <span>自動</span>
                </button>
                <button
                  type="button"
                  className={`s2-rail-btn ${skipSeen ? 'is-active' : ''}`}
                  data-testid="vn-skip-btn"
                  disabled={!hasSeenBefore}
                  title={hasSeenBefore ? '快轉已讀' : '未讀不可快轉'}
                  aria-label="快轉已讀"
                  onClick={onToggleSkipSeen}
                >
                  <FastForward size={12} />
                  <span>快轉</span>
                </button>
                {!active.replayMode ? (
                  <>
                    <button
                      type="button"
                      className="s2-rail-btn"
                      data-testid="vn-save-btn"
                      title="建立存檔點"
                      aria-label="建立存檔點"
                      onClick={onSaveCheckpoint}
                    >
                      <Save size={12} />
                      <span>存檔</span>
                    </button>
                    {onQuickSave && (
                      <button
                        type="button"
                        className="s2-rail-btn"
                        data-testid="vn-qsave-btn"
                        title="快速儲存 (Q.Save)"
                        aria-label="快速儲存"
                        onClick={onQuickSave}
                      >
                        <Zap size={12} />
                        <span>快存</span>
                      </button>
                    )}
                    {onQuickLoad && (
                      <button
                        type="button"
                        className="s2-rail-btn"
                        data-testid="vn-qload-btn"
                        title="快速讀取 (Q.Load)"
                        aria-label="快速讀取"
                        onClick={onQuickLoad}
                      >
                        <FolderOpen size={12} />
                        <span>快讀</span>
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    className="s2-rail-btn is-exit"
                    title="退出重播"
                    aria-label="退出重播"
                    onClick={onExitReplay}
                  >
                    <X size={12} />
                    <span>退出</span>
                  </button>
                )}
                <button
                  type="button"
                  className="s2-rail-btn"
                  data-testid="vn-hide-btn"
                  title="隱藏介面"
                  aria-label="隱藏介面"
                  onClick={() => onToggleHideUi(true)}
                >
                  <EyeOff size={12} />
                  <span>隱藏</span>
                </button>
                <button
                  type="button"
                  className="s2-rail-btn is-icon-only"
                  title="系統選單"
                  aria-label="系統選單"
                  onClick={onOpenMenu}
                >
                  <Settings size={12} />
                </button>
              </div>

              {node.type === 'line' && (
                <>
                  <div className="s2-aokana-scroll">
                    <p className={`s2-aokana-text ${isNarration ? 'is-narration' : ''}`}>
                      {fullText.slice(0, typedLen)}
                      {!isTypingDone && <span className="vn-caret" aria-hidden="true">▌</span>}
                    </p>
                  </div>
                  <button
                    type="button"
                    className={`s2-advance-glyph ${isTypingDone ? 'is-ready' : ''}`}
                    data-testid="vn-advance-btn"
                    aria-label={isTypingDone ? '繼續對話' : '顯示全文'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAdvanceOrFinishType();
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true">
                      <polygon points="9,16 16,6 9,9 2,6" fill="currentColor" />
                    </svg>
                  </button>
                </>
              )}

              {node.type === 'choice' && (
                <div className="s2-choice-hint">
                  請選擇回應（數字鍵 1–{visibleChoices.length}）
                </div>
              )}

              {node.type === 'end' && (
                <div className="s2-end-bar">
                  <div>
                    <strong style={{ fontSize: 17, fontFamily: 'var(--font-display)' }}>
                      段落完結 · {scene.title}
                    </strong>
                    <div style={{ fontSize: 12.5, opacity: 0.78, marginTop: 2 }}>
                      {active.replayMode ? '唯讀回憶重播完成' : '點擊確認保存進度並返回'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary vn-next-btn"
                    data-testid="vn-advance-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAdvanceSceneNode();
                    }}
                  >
                    完成 <ChevronRight size={15} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TREATMENT B: SENREN BANKA SILK WASH ==================== */}
        {!hideUi && treatment === 'senren' && (
          <>
            <div className="s2-senren-ribbon">
              <span>{scene.title}</span>
            </div>

            <div className="s2-senren-drawer" onClick={stop}>
              <button
                type="button"
                className="s2-senren-drawer-btn"
                aria-label="展開控制"
                onClick={() => setSenrenMenuOpen((v) => !v)}
              >
                <ChevronLeft
                  size={14}
                  style={{
                    transform: senrenMenuOpen ? 'rotate(180deg)' : undefined,
                    transition: 'transform 160ms ease'
                  }}
                />
              </button>
              <button
                type="button"
                className="s2-senren-drawer-btn"
                data-testid="vn-history-btn"
                onClick={onToggleShowLog}
              >
                <BookOpen size={13} /> <span>紀錄</span>
              </button>
              <button
                type="button"
                className={`s2-senren-drawer-btn ${autoPlay ? 'is-active' : ''}`}
                data-testid="vn-auto-btn"
                onClick={onToggleAutoPlay}
              >
                <Play size={13} /> <span>自動</span>
              </button>
              {senrenMenuOpen && (
                <>
                  <button
                    type="button"
                    className={`s2-senren-drawer-btn ${skipSeen ? 'is-active' : ''}`}
                    data-testid="vn-skip-btn"
                    disabled={!hasSeenBefore}
                    onClick={onToggleSkipSeen}
                  >
                    <FastForward size={13} /> <span>快轉</span>
                  </button>
                  <button
                    type="button"
                    className="s2-senren-drawer-btn"
                    data-testid="vn-hide-btn"
                    onClick={() => onToggleHideUi(true)}
                  >
                    <EyeOff size={13} /> <span>隱藏</span>
                  </button>
                  {!active.replayMode ? (
                    <button
                      type="button"
                      className="s2-senren-drawer-btn"
                      data-testid="vn-save-btn"
                      onClick={onSaveCheckpoint}
                    >
                      <Save size={13} /> <span>存檔</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="s2-senren-drawer-btn"
                      onClick={onExitReplay}
                    >
                      <X size={13} /> <span>退出</span>
                    </button>
                  )}
                </>
              )}
              {!senrenMenuOpen && active.replayMode && (
                <button type="button" className="s2-senren-drawer-btn" onClick={onExitReplay}>
                  <X size={13} />
                </button>
              )}
            </div>

            <div
              className="s2-senren-wash"
              onClick={(e) => {
                e.stopPropagation();
                if (node.type === 'line' || node.type === 'end') onAdvanceOrFinishType();
              }}
            >
              <div className="s2-senren-inner">
                {node.type === 'line' && !isNarration && lineSpeakerPortraitKey && (
                  <div className="s2-senren-minibust">
                    <AssetImage
                      logicalKey={lineSpeakerPortraitKey}
                      alt={lineSpeakerName}
                      className="s2-senren-minibust-img"
                    />
                  </div>
                )}

                <div className="s2-senren-copy">
                  {node.type === 'line' && (
                    <>
                      {!isNarration && (
                        <div className="s2-senren-speaker" data-testid="vn-speaker-nameplate">
                          <span className="s2-senren-speaker-bar" aria-hidden="true" />
                          <span>{lineSpeakerName}</span>
                        </div>
                      )}
                      <p className={`s2-senren-text ${isNarration ? 'is-narration' : ''}`}>
                        {fullText.slice(0, typedLen)}
                        {!isTypingDone && <span className="vn-caret" aria-hidden="true">▌</span>}
                      </p>
                    </>
                  )}

                  {node.type === 'choice' && (
                    <div className="s2-choice-hint" style={{ color: '#fff7ec' }}>
                      請選擇回應（數字鍵 1–{visibleChoices.length}）
                    </div>
                  )}

                  {node.type === 'end' && (
                    <div className="s2-end-bar" style={{ color: '#fff7ec' }}>
                      <div>
                        <strong style={{ fontSize: 18, fontFamily: 'var(--font-display)' }}>
                          段落完結 · {scene.title}
                        </strong>
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary vn-next-btn"
                        data-testid="vn-advance-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAdvanceSceneNode();
                        }}
                      >
                        完成 <ChevronRight size={15} />
                      </button>
                    </div>
                  )}
                </div>

                {node.type === 'line' && (
                  <button
                    type="button"
                    className={`s2-advance-glyph ${isTypingDone ? 'is-ready' : ''}`}
                    data-testid="vn-advance-btn"
                    aria-label={isTypingDone ? '繼續對話' : '顯示全文'}
                    onClick={(e) => {
                      e.stopPropagation();
                      onAdvanceOrFinishType();
                    }}
                  >
                    <ChevronDown size={20} strokeWidth={2.5} />
                  </button>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
