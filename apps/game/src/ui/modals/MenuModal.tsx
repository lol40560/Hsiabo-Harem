import { canStartNgPlus as hasNgPlusAccess } from '@hsiabo/game-core';
import { useRef, useState } from 'react';
import { ALL_SCENES, MEMORIES_CATALOG } from '@hsiabo/content';
import {
  formatTimeHHMM,
  getDayIndex,
  getMinuteOfDay,
  type AutopilotFreeTimeMode,
  type AutopilotPriority,
  type Difficulty,
  type PresentationThemeMode
} from '@hsiabo/game-core';
import { SLOT_IDS } from '@hsiabo/cloud-client';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FolderOpen,
  Image,
  Lock,
  MapPin,
  Pencil,
  Play,
  RotateCcw,
  Save,
  Settings,
  Sparkles,
  Terminal,
  Trash2,
  Unlock,
  Upload,
  Wrench
} from 'lucide-react';
import { useGameStore, type VnProtoMode } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';
import { resolveSaveSlotVisual } from './saveThumbnail';

export function MenuModal() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const activeSlotId = useGameStore((s) => s.activeSlotId);
  const ngPlusSourceSlotId = useGameStore((s) => s.menuNgPlusSourceSlotId);
  const initialView = useGameStore((s) => s.menuInitialView);
  const savedEnding = useGameStore((s) => s.savedEnding);
  const startingNgPlus = useGameStore((s) => s.startingNgPlus);
  const slots = useGameStore((s) => s.slots);
  const checkpoints = useGameStore((s) => s.checkpoints);
  const corruptBackups = useGameStore((s) => s.corruptBackups);
  const developerMode = useGameStore((s) => s.developerMode);
  const showWorldDebug = useGameStore((s) => s.showWorldDebug);
  const vnProtoMode = useGameStore((s) => s.vnProtoMode);

  const saveToSlot = useGameStore((s) => s.saveToSlot);
  const saveReplayableBookmark = useGameStore((s) => s.saveReplayableBookmark);
  const toggleSlotReplayable = useGameStore((s) => s.toggleSlotReplayable);
  const replayFromSlot = useGameStore((s) => s.replayFromSlot);
  const loadFromSlot = useGameStore((s) => s.loadFromSlot);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const renameSaveSlot = useGameStore((s) => s.renameSaveSlot);
  const deleteSaveSlot = useGameStore((s) => s.deleteSaveSlot);
  const deleteAllSaveSlots = useGameStore((s) => s.deleteAllSaveSlots);
  const createManualCheckpoint = useGameStore((s) => s.createManualCheckpoint);
  const restoreCheckpoint = useGameStore((s) => s.restoreCheckpoint);
  const exportCurrentSave = useGameStore((s) => s.exportCurrentSave);
  const importSaveFromText = useGameStore((s) => s.importSaveFromText);
  const pushToast = useGameStore((s) => s.pushToast);
  const updateSettings = useGameStore((s) => s.updateSettings);
  const changeDifficulty = useGameStore((s) => s.changeDifficulty);
  const configureAutopilot = useGameStore((s) => s.configureAutopilot);
  const replaySceneReadOnly = useGameStore((s) => s.replaySceneReadOnly);
  const startNgPlus = useGameStore((s) => s.startNgPlus);
  const setDeveloperMode = useGameStore((s) => s.setDeveloperMode);
  const setShowWorldDebug = useGameStore((s) => s.setShowWorldDebug);
  const setVnProtoMode = useGameStore((s) => s.setVnProtoMode);
  const openModal = useGameStore((s) => s.openModal);
  const openConfirmDialog = useGameStore((s) => s.openConfirmDialog);
  const setPlayScreen = useGameStore((s) => s.setPlayScreen);
  const navigateTo = useGameStore((s) => s.navigateTo);
  const closeModal = useGameStore((s) => s.closeModal);
  const notifyLockedFeature = useGameStore((s) => s.notifyLockedFeature);
  const triggerFirstUseGuideIfNeeded = useGameStore((s) => s.triggerFirstUseGuideIfNeeded);

  const [tab, setTab] = useState<'slots' | 'gallery' | 'settings'>(initialView === 'slots' ? 'slots' : 'gallery');
  const [showNgPlusSlots, setShowNgPlusSlots] = useState(initialView === 'ng_plus');
  const [selectedNgPlusSlot, setSelectedNgPlusSlot] = useState('');
  const [showJsonTools, setShowJsonTools] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [importSlot, setImportSlot] = useState('slot_2');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [exportedText, setExportedText] = useState<string | null>(null);
  const [renamingSlotId, setRenamingSlotId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDownloadSaveFile = () => {
    const raw = exportCurrentSave();
    if (!raw || !gameState) return;
    const day = getDayIndex(gameState.virtualMinute);
    const blob = new Blob([raw], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hsiabo-save-day${day}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    pushToast(`已下載存檔檔 hsiabo-save-day${day}.json（未來更新後也可隨時匯入續玩）`, 'success');
  };

  const handleUploadSaveFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const freeSlot = SLOT_IDS.find((id) => !slots.some((s) => s.slotId === id)) ?? importSlot;
    const res = await importSaveFromText(freeSlot, text);
    pushToast(res.message, res.ok ? 'success' : 'warning');
  };

  const endingDefs = ALL_SCENES.filter((s) => s.category === 'endings').sort((a, b) => {
    const rank = (id: string) => id === savedEnding?.sceneId ? 0 : accountMeta.unlockedEndings.includes(id) ? 1 : 2;
    return rank(a.id) - rank(b.id);
  });
  const sourceSlotId = ngPlusSourceSlotId ?? activeSlotId;
  const ngPlusSlotIds = SLOT_IDS.filter((id) => id !== sourceSlotId);
  const ngPlusSlotId = selectedNgPlusSlot || ngPlusSlotIds.find((id) => !slots.some((slot) => slot.slotId === id)) || '';
  const canStartNgPlus = Boolean(gameState || ngPlusSourceSlotId) &&
    hasNgPlusAccess(accountMeta);

  const requestNgPlus = () => {
    const destination = slots.find((slot) => slot.slotId === ngPlusSlotId);
    if (!destination) {
      void startNgPlus(ngPlusSlotId, null, ngPlusSourceSlotId ?? undefined);
      return;
    }
    openConfirmDialog({
      title: '確認覆寫存檔',
      message: `New Game+ 將覆寫「${destination.name}」（第 ${destination.dayIndex} 天，${formatTimeHHMM(getMinuteOfDay(destination.virtualMinute))}）。`,
      confirmLabel: '覆寫並開始',
      tone: 'danger',
      onConfirm: () => void startNgPlus(ngPlusSlotId, destination, ngPlusSourceSlotId ?? undefined)
    });
  };

  const requestSaveOverwrite = (slotId: string, existingName?: string, dayIndex?: number, isLocked?: boolean) => {
    if (!isLocked && (slotId === activeSlotId || !existingName)) {
      void saveToSlot(slotId);
      return;
    }
    openConfirmDialog({
      title: isLocked ? '確認覆寫已鎖定的可重播存檔' : '確認覆寫時間線存檔',
      message: isLocked
        ? `槽位「${existingName ?? slotId}」（Day ${dayIndex ?? 1}）已鎖定為「🔒 可重播存檔」。確定要用目前進度覆蓋它嗎？`
        : `要以目前的進度覆寫槽位「${existingName}」（Day ${dayIndex ?? 1}）嗎？原槽位紀錄將會被替換。`,
      confirmLabel: '確認覆寫',
      cancelLabel: '取消',
      tone: 'danger',
      onConfirm: () => {
        void saveToSlot(slotId);
      }
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="menu-modal">
      {/* Clean Top Player System Bar */}
      <div className="sys-menu-topbar">
        <div className="seg-tabs">
          <button type="button" className={`seg-tab ${tab === 'slots' ? 'active' : ''}`} onClick={() => setTab('slots')}>
            <Save size={12} style={{ marginRight: 4 }} /> 存檔與讀取
          </button>
          <button type="button" className={`seg-tab ${tab === 'gallery' ? 'active' : ''}`} onClick={() => setTab('gallery')}>
            <Image size={12} style={{ marginRight: 4 }} /> 回憶圖鑑 &amp; NG+
          </button>
          <button type="button" className={`seg-tab ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
            <Settings size={12} style={{ marginRight: 4 }} /> 遊戲設定
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {developerMode && (
            <button type="button" className="btn btn-sky btn-sm" data-testid="open-dev-qa-btn" onClick={() => openModal('dev_qa')}>
              <Terminal size={13} /> QA / 資源替換工具
            </button>
          )}
          {gameState && !ngPlusSourceSlotId && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              data-testid="menu-resume-btn"
              onClick={closeModal}
            >
              <Play size={12} /> 繼續遊戲
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              closeModal();
              setPlayScreen('menu');
            }}
          >
            回標題畫面
          </button>
          <button type="button" className="btn btn-sm" onClick={() => navigateTo('landing')}>
            官網
          </button>
        </div>
      </div>

      {/* ==================== VISUAL GALGAME SAVE / LOAD GALLERY ==================== */}
      {tab === 'slots' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {(gameState || slots.length > 0) && (
            <div className="sys-save-quickbar">
              {gameState && (
                <>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      const cur = slots.find((s) => s.slotId === activeSlotId);
                      requestSaveOverwrite(activeSlotId, cur?.name, cur?.dayIndex, Boolean(cur?.state.replayableBookmark));
                    }}
                  >
                    <Save size={13} /> 手動存檔 ({activeSlotId.replace('slot_', '#')})
                  </button>
                  <button
                    type="button"
                    className="btn btn-sky btn-sm"
                    data-testid="menu-save-replayable-btn"
                    title="另存為鎖定的可重播存檔，不會被自動存檔覆寫，通關或未來更新結局後劇情都能隨時從這時間點開始"
                    onClick={() => void saveReplayableBookmark()}
                  >
                    <Lock size={13} /> 建立可重播手動存檔
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      void createManualCheckpoint(`手動檢查點 Day ${Math.floor(gameState.virtualMinute / 1440) + 1}`)
                    }
                  >
                    <Bookmark size={13} /> 即時檢查點 ({checkpoints.length}/3)
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    data-testid="menu-download-save-btn"
                    onClick={handleDownloadSaveFile}
                  >
                    <Download size={13} /> 下載備份 (.json)
                  </button>
                  {slots.some((s) => s.slotId === activeSlotId) && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      data-testid="menu-delete-current-slot-btn"
                      onClick={() => {
                        const cur = slots.find((s) => s.slotId === activeSlotId);
                        openConfirmDialog({
                          title: '確認刪除目前存檔',
                          message: `確定要刪除目前遊玩的存檔「${cur?.name ?? activeSlotId}」（Day ${cur?.dayIndex ?? getDayIndex(gameState.virtualMinute)}）嗎？刪除後無法復原。`,
                          confirmLabel: '確認刪除',
                          cancelLabel: '保留存檔',
                          tone: 'danger',
                          onConfirm: () => {
                            void deleteSaveSlot(activeSlotId);
                          }
                        });
                      }}
                    >
                      <Trash2 size={13} /> 刪除目前存檔
                    </button>
                  )}
                </>
              )}
              <button
                type="button"
                className="btn btn-sm"
                data-testid="menu-upload-save-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={13} /> 匯入備份 (.json)
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={(e) => void handleUploadSaveFile(e)}
              />
              {slots.length > 0 && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  data-testid="menu-delete-all-slots-btn"
                  onClick={() =>
                    openConfirmDialog({
                      title: '確認清除全部存檔',
                      message: `確定要刪除全部 ${slots.length} 筆時間線存檔嗎？刪除後無法復原，但成就與結局圖鑑會保留。`,
                      confirmLabel: '全部刪除',
                      cancelLabel: '取消',
                      tone: 'danger',
                      onConfirm: () => {
                        void deleteAllSaveSlots();
                      }
                    })
                  }
                >
                  <Trash2 size={13} /> 清除全部存檔 ({slots.length})
                </button>
              )}
            </div>
          )}

          {checkpoints.length > 0 && (
            <div className="surface-glass sys-checkpoints-strip">
              <strong>回溯檢查點</strong>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                {checkpoints.map((cp) => {
                  const destination = slots.find((slot) => slot.slotId === cp.slotId) ?? null;
                  const time = `第 ${getDayIndex(cp.virtualMinute)} 天 ${formatTimeHHMM(getMinuteOfDay(cp.virtualMinute))}`;
                  const slotLabel = `槽位 ${cp.slotId.replace('slot_', '')}`;
                  return (
                    <button
                      key={cp.checkpointId}
                      type="button"
                      className="btn btn-sm"
                      onClick={() => openConfirmDialog({
                        title: '回溯至檢查點？',
                        message: `「${cp.label}」（${time}）將寫入${slotLabel}${destination ? `「${destination.name}」，取代第 ${destination.dayIndex} 天的存檔` : ''}。請先儲存要保留的進度。`,
                        confirmLabel: '確認回溯',
                        tone: 'danger',
                        onConfirm: () => void restoreCheckpoint(cp, destination)
                      })}
                    >
                      <Bookmark size={13} /> {cp.label} · {slotLabel} · {time}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="save-slots-gallery">
            {SLOT_IDS.map((slotId) => {
              const rec = slots.find((s) => s.slotId === slotId);
              const isCurrent = activeSlotId === slotId && Boolean(gameState);
              const slotNum = slotId.replace('slot_', '#');

              if (!rec) {
                return (
                  <div
                    key={slotId}
                    className="save-gallery-card is-empty"
                    data-testid={`save-slot-card-${slotId}`}
                  >
                    <div className="save-thumb-empty">
                      <span className="save-slot-num num-tabular">{slotNum}</span>
                      <span style={{ fontSize: 12, opacity: 0.72 }}>空白記憶槽位</span>
                    </div>
                    <div className="save-card-body">
                      <div className="save-card-title-row">
                        <strong>空槽位 {slotNum}</strong>
                        <span style={{ fontSize: 11, opacity: 0.6 }}>尚未紀錄</span>
                      </div>
                      <div className="save-card-actions">
                        {gameState && (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => void saveToSlot(slotId)}>
                            <Save size={12} /> 存到此槽
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => void startNewGame({ slotId, name: `時間線 ${slotNum}` })}
                        >
                          <Sparkles size={12} /> 開啟新時間線
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              const visual = resolveSaveSlotVisual(rec);

              return (
                <div
                  key={slotId}
                  className={`save-gallery-card ${isCurrent ? 'is-active' : ''}`}
                  data-testid={`save-slot-card-${slotId}`}
                >
                  <div className="save-thumb-frame">
                    <AssetImage
                      logicalKey={visual.bgKey}
                      alt={visual.locationTitle}
                      className="save-thumb-bg"
                    />
                    <div className="save-thumb-scrim" />
                    {visual.portraitKey && (
                      <AssetImage
                        logicalKey={visual.portraitKey}
                        alt={visual.characterName ?? ''}
                        className="save-thumb-portrait"
                      />
                    )}
                    <div className="save-thumb-top-tags">
                      <span className="save-slot-pill num-tabular">
                        {slotNum}
                        {isCurrent ? ' · 目前' : ''}
                        {visual.isReplayableBookmark ? ' · 🔒 可重播' : ''}
                        {visual.isEnded ? ' · ★ 已通關' : ''}
                      </span>
                      <span className="save-day-pill num-tabular">
                        Day {visual.dayIndex} · {visual.timeText}
                      </span>
                    </div>
                    <div className="save-thumb-loc-chip">
                      <MapPin size={11} />
                      <span>
                        {visual.locationTitle}
                        {visual.sceneTitle ? ` · ${visual.sceneTitle}` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="save-card-body">
                    <div className="save-card-title-row">
                      <strong className="save-card-name">{rec.name}</strong>
                      <span className="save-diff-chip">{visual.difficultyLabel}</span>
                    </div>

                    <div className="save-card-timestamp num-tabular">
                      <Clock size={11} /> {visual.savedAtLabel}
                      {visual.isLegacyFallback && (
                        <span className="save-legacy-note"> · 舊版相容相簿</span>
                      )}
                    </div>

                    {renamingSlotId === slotId ? (
                      <div style={{ display: 'flex', gap: 5, marginTop: 2 }}>
                        <input
                          className="input"
                          style={{ padding: '4px 8px', fontSize: 12 }}
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          aria-label="新的時間線名稱"
                        />
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            if (renameDraft.trim()) void renameSaveSlot(slotId, renameDraft.trim());
                            setRenamingSlotId(null);
                          }}
                        >
                          儲存
                        </button>
                        <button type="button" className="btn btn-sm" onClick={() => setRenamingSlotId(null)}>
                          取消
                        </button>
                      </div>
                    ) : (
                      <div className="save-card-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => void loadFromSlot(slotId)}
                        >
                          <FolderOpen size={12} /> 讀取
                        </button>
                        <button
                          type="button"
                          className="btn btn-sky btn-sm"
                          data-testid={`menu-replay-slot-${slotId}`}
                          title="保留原存檔不動，從此時間點開啟可續玩的新分支（通關存檔也會自動解除結局鎖定）"
                          onClick={() => void replayFromSlot(slotId)}
                        >
                          <RotateCcw size={12} /> 從此重玩
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          data-testid={`menu-lock-slot-${slotId}`}
                          title={visual.isReplayableBookmark ? '解除重播鎖定' : '鎖定為可重播存檔（防自動存檔覆寫）'}
                          onClick={() => void toggleSlotReplayable(slotId)}
                        >
                          {visual.isReplayableBookmark ? <Unlock size={11} /> : <Lock size={11} />}
                          {visual.isReplayableBookmark ? '解鎖' : '鎖定'}
                        </button>
                        {gameState && (
                          <button
                            type="button"
                            className="btn btn-sm"
                            data-testid={`menu-overwrite-slot-${slotId}`}
                            onClick={() => requestSaveOverwrite(slotId, rec.name, visual.dayIndex, visual.isReplayableBookmark)}
                          >
                            覆蓋
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm"
                          aria-label={`重新命名 ${slotId}`}
                          onClick={() => {
                            setRenamingSlotId(slotId);
                            setRenameDraft(rec.name);
                          }}
                        >
                          <Pencil size={11} /> 改名
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          data-testid={`menu-delete-slot-${slotId}`}
                          aria-label={`刪除槽位 ${slotId}`}
                          onClick={() =>
                            openConfirmDialog({
                              title: '確認刪除時間線存檔',
                              message: `確定要刪除「${rec.name}」（Day ${visual.dayIndex}）嗎？刪除後無法復原，但不影響其他槽位與成就圖鑑。`,
                              confirmLabel: '確認刪除',
                              cancelLabel: '保留存檔',
                              tone: 'danger',
                              onConfirm: () => {
                                void deleteSaveSlot(slotId);
                              }
                            })
                          }
                        >
                          <Trash2 size={12} /> 刪除
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      )}

      {/* ==================== GALLERY & NEW GAME+ ==================== */}
      {tab === 'gallery' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="surface-paper" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <strong><Sparkles size={14} /> New Game+ 模式</strong>
              <div style={{ fontSize: 12, color: 'var(--text-dark-muted)' }}>
                保留圖鑑、成就與結局收藏，並以全新校園時間線與專屬 NG+ 開場重啟旅程。
              </div>
            </div>
            {!showNgPlusSlots && (
              <button
                type="button"
                className={`btn btn-primary btn-sm ${!canStartNgPlus && !developerMode ? 'is-feature-locked' : ''}`}
                onClick={() => {
                  if (!canStartNgPlus && !developerMode) {
                    notifyLockedFeature('ng_plus');
                    return;
                  }
                  triggerFirstUseGuideIfNeeded('ng_plus');
                  setShowNgPlusSlots(true);
                }}
              >
                {!canStartNgPlus && !developerMode && <Lock size={12} style={{ marginRight: 4 }} />}
                選擇 New Game+ 槽位
              </button>
            )}
            {showNgPlusSlots && (
              <div className="sys-ng-plus-actions">
                <label htmlFor="ng-plus-slot">儲存到</label>
                <select
                  id="ng-plus-slot"
                  className="input"
                  value={ngPlusSlotId}
                  disabled={startingNgPlus}
                  onChange={(e) => setSelectedNgPlusSlot(e.target.value)}
                >
                  <option value="" disabled>選擇要使用的槽位</option>
                  {ngPlusSlotIds.map((id) => {
                    const slot = slots.find((item) => item.slotId === id);
                    return (
                      <option key={id} value={id}>
                        槽位 {id.replace('slot_', '')} · {slot ? `${slot.name}（第 ${slot.dayIndex} 天）` : '空槽'}
                      </option>
                    );
                  })}
                </select>
                <button type="button" className="btn btn-primary"
                  disabled={!canStartNgPlus || !ngPlusSlotId || startingNgPlus} onClick={requestNgPlus}>
                  {startingNgPlus ? '正在儲存…' : '開始 New Game+'}
                </button>
              </div>
            )}
          </div>

          <div className="surface-glass">
            <strong>32 結局收藏圖鑑 ({accountMeta.unlockedEndings.length}/32)</strong>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 8, marginTop: 8 }}>
              {endingDefs.map((end) => {
                const unlocked = accountMeta.unlockedEndings.includes(end.id);
                return (
                  <div key={end.id} className="surface-glass" style={{ padding: 8, opacity: unlocked ? 1 : 0.48 }}>
                    <AssetImage
                      logicalKey={`cg/${end.id}.webp`}
                      alt={end.title}
                      style={{ width: '100%', height: 74, objectFit: 'cover', borderRadius: 8 }}
                    />
                    <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>
                      {unlocked ? end.title : '未解鎖結局'}
                    </div>
                    {unlocked && (
                      <button type="button" className="btn btn-sm" style={{ marginTop: 6, width: '100%' }} onClick={() => replaySceneReadOnly(end.id)}>
                        唯讀重播
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="surface-glass">
            <strong>記憶紀念品圖鑑 ({accountMeta.unlockedMemoryIds.length}/{MEMORIES_CATALOG.length})</strong>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              {MEMORIES_CATALOG.slice(0, 21).map((m) => {
                const has = accountMeta.unlockedMemoryIds.includes(m.id);
                return (
                  <span key={m.id} className="badge" style={{ opacity: has ? 1 : 0.4 }}>
                    {has ? '★ ' : ''}{m.name}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== CLEAN PLAYER SETTINGS + SEPARATED TECHNICAL TOOLS ==================== */}
      {tab === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <strong style={{ fontSize: 13.5, color: 'var(--accent-sakura)' }}>演出與閱讀體驗</strong>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
              <span>畫面時段光影主題</span>
              <select
                className="input"
                data-testid="theme-mode-select"
                style={{ maxWidth: 185 }}
                value={accountMeta.settings.presentationThemeMode ?? 'follow_time'}
                onChange={(e) =>
                  void updateSettings({
                    presentationThemeMode: e.target.value as PresentationThemeMode
                  })
                }
              >
                <option value="follow_time">跟隨遊戲時間（預設）</option>
                <option value="light">固定淺色（校園日光）</option>
                <option value="dark">固定深色（夜色靜謐）</option>
              </select>
            </label>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
              <span>對話風格切換</span>
              <select
                className="input"
                data-testid="player-select-vn-mode"
                value={vnProtoMode}
                onChange={(e) => setVnProtoMode(e.target.value as VnProtoMode)}
                style={{ maxWidth: 185 }}
              >
                <option value="aokana">Sakura II 輕透視窗（預設）</option>
                <option value="senren">Sakura II 絲絨水彩</option>
                <option value="classic">Classic 傳統版面</option>
              </select>
            </label>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>對話打字機速度</span>
              <select
                className="input"
                style={{ maxWidth: 165 }}
                value={accountMeta.settings.textSpeed}
                onChange={(e) => void updateSettings({ textSpeed: e.target.value as 'slow' | 'normal' | 'fast' })}
              >
                <option value="slow">慢速</option>
                <option value="normal">標準</option>
                <option value="fast">快速</option>
              </select>
            </label>
          </div>

          <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <strong style={{ fontSize: 13.5, color: 'var(--accent-sky)' }}>音樂、音效與語音</strong>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
              <span>背景音樂音量 ({Math.round((accountMeta.settings.bgmVolume ?? 0.55) * 100)}%)</span>
              <input
                type="range"
                data-testid="bgm-volume-slider"
                min={0}
                max={1}
                step={0.05}
                value={accountMeta.settings.bgmVolume ?? 0.55}
                onChange={(e) => void updateSettings({ bgmVolume: parseFloat(e.target.value) })}
              />
            </label>
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
              <span>主音量與介面音效 ({Math.round(accountMeta.settings.audioVolume * 100)}%)</span>
              <input
                type="range"
                data-testid="sfx-volume-slider"
                min={0}
                max={1}
                step={0.05}
                value={accountMeta.settings.audioVolume}
                onChange={(e) => void updateSettings({ audioVolume: parseFloat(e.target.value) })}
              />
            </label>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>全部靜音</span>
              <input type="checkbox" checked={accountMeta.settings.muted} onChange={(e) => void updateSettings({ muted: e.target.checked })} />
            </label>
            <div
              data-testid="settings-voice-unavailable"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
                padding: '7px 10px',
                borderRadius: 10,
                background: 'rgba(157, 188, 216, 0.12)',
                border: '1px solid rgba(157, 188, 216, 0.28)',
                fontSize: 12.5
              }}
            >
              <span>語音系統：將於配音資源完成後開放</span>
              <span className="badge">尚未實裝</span>
            </div>
          </div>

          {gameState && (
            <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <strong style={{ fontSize: 13.5, color: 'var(--accent-gold, #E8C65B)' }}>難度與自動託管</strong>
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                <span>遊戲難度</span>
                <select
                  className="input"
                  style={{ maxWidth: 165 }}
                  value={gameState.difficulty}
                  onChange={(e) => changeDifficulty(e.target.value as Difficulty)}
                >
                  <option value="easy">Easy（輕鬆體驗）</option>
                  <option value="normal">Normal（標準）</option>
                  <option value="hard">Hard（挑戰）</option>
                </select>
              </label>
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                <span>自動託管優先重心</span>
                <select
                  className="input"
                  style={{ maxWidth: 165 }}
                  value={gameState.autopilot.priority ?? 'balanced'}
                  onChange={(e) => configureAutopilot({ priority: e.target.value as AutopilotPriority })}
                >
                  <option value="balanced">均衡（預設）</option>
                  <option value="academic">學業專注</option>
                  <option value="social">自由社交</option>
                  <option value="gaming">崩鐵每日優先</option>
                  <option value="vex_mun">VEX / MUN 備賽</option>
                </select>
              </label>
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                <span>每日保留自由時間</span>
                <select
                  className="input"
                  style={{ maxWidth: 165 }}
                  value={gameState.autopilot.reserveFreeMinutes ?? 120}
                  onChange={(e) => configureAutopilot({ reserveFreeMinutes: parseInt(e.target.value, 10) })}
                >
                  <option value={60}>60 分鐘</option>
                  <option value={120}>120 分鐘（建議）</option>
                  <option value={180}>180 分鐘</option>
                  <option value={0}>不保留 (0 分鐘)</option>
                </select>
              </label>
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                <span>自由時間計算方式</span>
                <select
                  className="input"
                  style={{ maxWidth: 165 }}
                  value={gameState.autopilot.freeTimeMode ?? 'continuous'}
                  onChange={(e) => configureAutopilot({ freeTimeMode: e.target.value as AutopilotFreeTimeMode })}
                >
                  <option value="continuous">連續完整空檔（建議）</option>
                  <option value="total">當日累計總和</option>
                </select>
              </label>
            </div>
          )}

          <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <strong style={{ fontSize: 13.5 }}>無障礙設定</strong>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>減少動態效果</span>
              <input type="checkbox" checked={accountMeta.settings.reducedMotion} onChange={(e) => void updateSettings({ reducedMotion: e.target.checked })} />
            </label>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>無障礙：英文單字無限時</span>
              <input type="checkbox" checked={accountMeta.settings.untimedVocab} onChange={(e) => void updateSettings({ untimedVocab: e.target.checked })} />
            </label>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>無障礙：Rizz 寬鬆反應時間</span>
              <input type="checkbox" checked={accountMeta.settings.accessibleRizz} onChange={(e) => void updateSettings({ accessibleRizz: e.target.checked })} />
            </label>
          </div>

          {/* Strictly Separated Advanced Data & Developer Section */}
          <div className="sys-advanced-zone" data-testid="advanced-dev-section">
            <div className="sys-advanced-head">
              <strong style={{ fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--accent-sky)' }}>
                <Wrench size={13} /> 進階資料備份與開發者工具
              </strong>
              <button
                type="button"
                className="btn btn-sm"
                data-testid="toggle-json-backup-btn"
                onClick={() => setShowJsonTools((v) => !v)}
              >
                {showJsonTools ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                <span>JSON 備份匯入/匯出</span>
              </button>
            </div>

            {showJsonTools && (
              <div className="sys-json-backup-panel" data-testid="json-backup-panel">
                {gameState && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <button type="button" className="btn btn-sm" onClick={() => setExportedText(exportCurrentSave())}>
                      <Download size={12} /> 產生匯出存檔 JSON
                    </button>
                  </div>
                )}
                {exportedText && (
                  <div style={{ marginTop: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <strong style={{ fontSize: 11.5 }}>匯出的存檔 JSON（含校驗和）</strong>
                      <button type="button" className="btn btn-sm" onClick={() => setExportedText(null)}>收起</button>
                    </div>
                    <textarea className="input" rows={4} readOnly value={exportedText} />
                  </div>
                )}
                <div style={{ marginTop: 6 }}>
                  <strong style={{ fontSize: 11.5 }}><Upload size={11} /> 驗證並匯入 JSON 備份</strong>
                  <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                    <select className="input" style={{ maxWidth: 120 }} value={importSlot} onChange={(e) => setImportSlot(e.target.value)}>
                      {SLOT_IDS.map((id) => <option key={id} value={id}>{id}</option>)}
                    </select>
                    <button
                      type="button"
                      className="btn btn-sky btn-sm"
                      onClick={async () => {
                        const res = await importSaveFromText(importSlot, importJson);
                        setImportStatus(res.message);
                      }}
                    >
                      驗證並匯入
                    </button>
                  </div>
                  <textarea
                    className="input"
                    rows={2}
                    style={{ marginTop: 6 }}
                    placeholder="貼上存檔 JSON..."
                    value={importJson}
                    onChange={(e) => setImportJson(e.target.value)}
                  />
                  {importStatus && <div style={{ fontSize: 11.5, marginTop: 4 }}>{importStatus}</div>}
                  {corruptBackups.length > 0 && (
                    <div style={{ fontSize: 11, color: '#ffe5bc', marginTop: 4 }}>
                      已自動隔離損壞存檔備份：{corruptBackups.length} 筆
                    </div>
                  )}
                </div>
              </div>
            )}

            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span>啟用開發者模式（解鎖 QA 場景瀏覽器與 Asset Swap 面板）</span>
              <input
                type="checkbox"
                data-testid="toggle-developer-mode"
                checked={developerMode}
                onChange={(e) => setDeveloperMode(e.target.checked)}
              />
            </label>

            {developerMode && (
              <div className="sys-dev-subcontrols">
                <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                  <span>顯示 2.5D 世界除錯網格、座標與物件內部 ID</span>
                  <input
                    type="checkbox"
                    data-testid="toggle-world-debug"
                    checked={showWorldDebug}
                    onChange={(e) => setShowWorldDebug(e.target.checked)}
                  />
                </label>
                <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                  <span>強制保留原始灰盒 Placeholder 圖片</span>
                  <input
                    type="checkbox"
                    data-testid="toggle-prefer-greybox"
                    checked={accountMeta.settings.preferGreybox}
                    onChange={(e) =>
                      void updateSettings({
                        preferGreybox: e.target.checked,
                        preferGreyboxExplicit: true
                      })
                    }
                  />
                </label>
                <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5, gap: 10 }}>
                  <span>VN 介面呈現模式 (Developer Override)</span>
                  <select
                    className="select"
                    data-testid="select-vn-proto-mode"
                    value={vnProtoMode}
                    onChange={(e) => setVnProtoMode(e.target.value as VnProtoMode)}
                    style={{ width: 'auto', minWidth: 210 }}
                  >
                    <option value="aokana">Sakura II Compact Floating（預設）</option>
                    <option value="senren">Sakura II — Senren 絲絨水彩</option>
                    <option value="classic">Classic v3.6B（傳統版面）</option>
                  </select>
                </label>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
