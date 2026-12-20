import { GuidanceText } from './GuidanceText';
import { useEffect, useRef, useState } from 'react';
import type { AuthoredScene, SceneNode } from '@hsiabo/content';
import type { ActiveSceneState, getVisibleChoices } from '@hsiabo/game-core';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  FastForward,
  Menu,
  Play,
  Save,
  X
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

const HSIABO_OPENING_BLACK_NODE_IDS = new Set([
  's01',
  's01b',
  's01b2',
  's01c',
  's01d'
]);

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
  const [eyeOpenPlaying, setEyeOpenPlaying] = useState(false);
  const prevWasOpeningBlackRef = useRef(false);

  const isOpeningBlackIntro =
    scene.id === 'common.01' &&
    node.type === 'line' &&
    HSIABO_OPENING_BLACK_NODE_IDS.has(node.id);

  useEffect(() => {
    if (prevWasOpeningBlackRef.current && !isOpeningBlackIntro && scene.id === 'common.01') {
      setEyeOpenPlaying(true);
      const timer = window.setTimeout(() => setEyeOpenPlaying(false), 1850);
      prevWasOpeningBlackRef.current = false;
      return () => window.clearTimeout(timer);
    }
    prevWasOpeningBlackRef.current = isOpeningBlackIntro;
  }, [isOpeningBlackIntro, scene.id]);

  const npTheme = CHAR_NAMEPLATE_THEME[lineSpeakerId] ?? {
    bg: 'linear-gradient(135deg, #be5d82, #d67a9d)',
    tip: '#cc6e91'
  };

  useEffect(() => {
    setSenrenMenuOpen(false);
    setEyeOpenPlaying(false);
  }, [active.sceneId]);

  const cgSpotlightPortrait =
    !isOpeningBlackIntro &&
    showCg &&
    isNarration &&
    node.type === 'line' &&
    node.portrait &&
    stagePortraits.length === 1 &&
    stagePortraits[0].id !== 'hsiabo'
      ? stagePortraits[0]
      : null;

  const stop = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <div
      className={`s2-vn-root vn-tone-${vnTone} ${isOpeningBlackIntro ? 'is-opening-black' : ''} ${
        eyeOpenPlaying ? 'is-eye-opening' : ''
      } ${cgSpotlightPortrait ? 'has-cg-spotlight' : ''}`}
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

        {!isOpeningBlackIntro && showCg && (
          <div className="s2-cg-stage" data-testid="vn-cg-layer">
            <div className="s2-cg-frame">
              <AssetImage logicalKey={cgKey} alt={scene.title} className="s2-cg-image" />
            </div>
          </div>
        )}

        {cgSpotlightPortrait && (
          <div
            key={`${node.id}-${cgSpotlightPortrait.id}`}
            className="s2-cg-spotlight-layer"
            data-testid={`vn-cg-spotlight-${cgSpotlightPortrait.id}`}
          >
            <div className="s2-cg-spotlight-flash" aria-hidden="true" />
            <AssetImage
              logicalKey={cgSpotlightPortrait.portraitKey}
              alt={cgSpotlightPortrait.displayName}
              className="s2-cg-spotlight-img"
            />
          </div>
        )}

        {!isOpeningBlackIntro && !showCg && (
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
                  key={`${p.id}-${p.expression ?? 'neutral'}`}
                  logicalKey={p.portraitKey}
                  alt={p.displayName}
                  className="s2-portrait-img s2-expr-pop"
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

        {/* Top-Right Floating Translucent Glass Controls (SKIP / AUTO / MENU) */}
        {!hideUi && treatment === 'aokana' && (
          <div className="s2-galge-top-controls" role="toolbar" aria-label="劇情播放控制" onClick={stop}>
            <button
              type="button"
              className={`s2-galge-top-btn ${skipSeen ? 'is-active' : ''}`}
              data-testid="vn-skip-btn"
              disabled={!hasSeenBefore}
              title={hasSeenBefore ? '快轉已讀' : '首次閱讀不可快轉'}
              aria-label="快轉已讀"
              onClick={onToggleSkipSeen}
            >
              <FastForward size={20} strokeWidth={2.2} />
              <span>SKIP</span>
            </button>
            <button
              type="button"
              className={`s2-galge-top-btn ${autoPlay ? 'is-active' : ''}`}
              data-testid="vn-auto-btn"
              title="自動播放"
              aria-label="自動播放"
              onClick={onToggleAutoPlay}
            >
              <Play size={20} strokeWidth={2.2} fill="currentColor" />
              <span>AUTO</span>
            </button>
            <button
              type="button"
              className="s2-galge-top-btn"
              title="系統選單"
              aria-label="系統選單"
              onClick={onOpenMenu}
            >
              <Menu size={20} strokeWidth={2.2} />
              <span>MENU</span>
            </button>
          </div>
        )}

        {/* Branching Choice Glass Pills */}
        {!hideUi && node.type === 'choice' && (
          <div className="s2-choices-overlay" onClick={stop}>
            {visibleChoices.map(({ choice, originalIndex, available }) => (
              <button
                key={originalIndex}
                type="button"
                className="s2-choice-ribbon"
                disabled={!available}
                data-testid={`vn-choice-${originalIndex}`}
                onClick={() => onChooseOption(originalIndex)}
              >
                <span className="s2-choice-label">{choice.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* ==================== HSIABO STARTER BLACK INTRO ==================== */}
        {isOpeningBlackIntro && node.type === 'line' && (
          <div className="s2-opening-black-screen" data-testid="vn-opening-black-screen">
            <div className="s2-opening-black-inner">
              <p key={node.id} className="s2-opening-black-text">
                <GuidanceText text={fullText.slice(0, typedLen)} />
                {!isTypingDone && <span className="vn-caret" aria-hidden="true">▌</span>}
              </p>
              {node.id === 's01' && <p className="s2-opening-hint">點擊畫面或按空白鍵繼續</p>}
              {isTypingDone && (
                <button
                  type="button"
                  className="s2-opening-black-advance"
                  data-testid="vn-advance-btn"
                  aria-label="繼續閱讀"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAdvanceOrFinishType();
                  }}
                >
                  <ChevronDown size={22} strokeWidth={2.2} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* ==================== WAKE-UP OPEN-EYE TRANSITION ==================== */}
        {eyeOpenPlaying && (
          <div className="s2-eye-open-overlay" aria-hidden="true">
            <div className="s2-eyelid is-top" />
            <div className="s2-eyelid is-bottom" />
          </div>
        )}

        {/* ==================== TREATMENT A: LUMINOUS GALGAME MIST DIALOGUE ==================== */}
        {!hideUi && !isOpeningBlackIntro && treatment === 'aokana' && (() => {
          const lastHistory = active.history.length > 0 ? active.history[active.history.length - 1] : null;
          const displaySpeaker =
            node.type === 'line'
              ? !isNarration
                ? lineSpeakerName
                : null
              : node.type === 'choice' && lastHistory && lastHistory.speaker !== '選擇'
              ? lastHistory.speaker
              : null;

          return (
            <div className="s2-aokana-wrap" onClick={stop}>
              <div
                className={`s2-aokana-box ${isNarration ? 'is-narration' : ''} ${
                  node.type === 'choice' ? 'is-choice-prompt' : ''
                }`}
                onClick={() => {
                  if (node.type === 'line' || node.type === 'end') onAdvanceOrFinishType();
                }}
              >
                <div className="s2-galge-content">
                  {displaySpeaker && (
                    <div className="s2-aokana-nameplate" data-testid="vn-speaker-nameplate">
                      <span className="s2-nameplate-crest" aria-hidden="true">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                          <path
                            d="M15.6 3.8A8.6 8.6 0 1 0 20.2 16.4A6.9 6.9 0 0 1 15.6 3.8Z"
                            fill="#ffffff"
                            stroke="rgba(38, 32, 46, 0.85)"
                            strokeWidth="1.8"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                      <span className="s2-nameplate-label">{displaySpeaker}</span>
                      <span className="s2-nameplate-underline" aria-hidden="true" />
                    </div>
                  )}

                  {node.type === 'line' && (
                    <div className="s2-aokana-scroll">
                      <p className={`s2-aokana-text ${isNarration ? 'is-narration' : ''}`}>
                        <GuidanceText text={fullText.slice(0, typedLen)} />
                        {!isTypingDone && <span className="vn-caret" aria-hidden="true">▌</span>}
                        {isTypingDone && (
                          <button
                            type="button"
                            className="s2-advance-glyph is-ready"
                            data-testid="vn-advance-btn"
                            aria-label="繼續對話"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAdvanceOrFinishType();
                            }}
                          >
                            <svg width="14" height="14" viewBox="0 0 18 18" aria-hidden="true">
                              <polygon points="9,15 16,5 9,8 2,5" fill="currentColor" />
                            </svg>
                          </button>
                        )}
                      </p>
                    </div>
                  )}

                  {node.type === 'choice' && (
                    <div className="s2-aokana-scroll">
                      <p className="s2-aokana-text">
                        {lastHistory ? lastHistory.text : `請選擇回應（數字鍵 1–${visibleChoices.length}）`}
                      </p>
                    </div>
                  )}

                  {node.type === 'end' && (
                    <div className="s2-end-bar">
                      <div>
                        <strong className="s2-end-title">
                          {scene.category === 'endings' ? `★ 結局達成 · ${scene.title}` : `段落完結 · ${scene.title}`}
                        </strong>
                        <div className="s2-end-sub">
                          {active.replayMode
                            ? '唯讀回憶重播完成'
                            : scene.category === 'endings'
                            ? '確認後會將通關紀錄加入圖鑑'
                            : '點擊確認保存進度並返回'}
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
                        {scene.category === 'endings' ? '保存通關紀錄' : '完成'} <ChevronRight size={15} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Bottom-Right Clean Galgame Utility Strip (LOG · Q.S · Q.L · SAVE · HIDE) */}
                <div className="s2-unified-rail" role="toolbar" aria-label="視覺小說捷徑" onClick={stop}>
                  <button
                    type="button"
                    className="s2-rail-btn"
                    data-testid="vn-history-btn"
                    title="對話紀錄 (LOG)"
                    aria-label="對話紀錄"
                    onClick={onToggleShowLog}
                  >
                    LOG
                  </button>
                  {!active.replayMode ? (
                    <>
                      {onQuickSave && (
                        <button
                          type="button"
                          className="s2-rail-btn"
                          data-testid="vn-qsave-btn"
                          title="快速儲存 (Q.Save)"
                          aria-label="快速儲存"
                          onClick={onQuickSave}
                        >
                          Q.S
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
                          Q.L
                        </button>
                      )}
                      <button
                        type="button"
                        className="s2-rail-btn is-icon"
                        data-testid="vn-save-btn"
                        title="建立存檔點"
                        aria-label="建立存檔點"
                        onClick={onSaveCheckpoint}
                      >
                        <Save size={18} strokeWidth={2.2} />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="s2-rail-btn is-exit"
                      title="退出重播"
                      aria-label="退出重播"
                      onClick={onExitReplay}
                    >
                      <X size={16} strokeWidth={2.4} /> EXIT
                    </button>
                  )}
                  <button
                    type="button"
                    className="s2-rail-btn is-icon"
                    data-testid="vn-hide-btn"
                    title="隱藏介面"
                    aria-label="隱藏介面"
                    onClick={() => onToggleHideUi(true)}
                  >
                    <EyeOff size={18} strokeWidth={2.2} />
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ==================== TREATMENT B: SENREN BANKA SILK WASH ==================== */}
        {!hideUi && !isOpeningBlackIntro && treatment === 'senren' && (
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
                        <GuidanceText text={fullText.slice(0, typedLen)} />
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
                          {scene.category === 'endings' ? `★ 結局達成 · ${scene.title}` : `段落完結 · ${scene.title}`}
                        </strong>
                        {scene.category === 'endings' && !active.replayMode && (
                          <div style={{ fontSize: 12, opacity: 0.85, marginTop: 2 }}>
                            確認後會將通關紀錄加入圖鑑
                          </div>
                        )}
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
                        {scene.category === 'endings' ? '保存通關紀錄' : '完成'} <ChevronRight size={15} />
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
