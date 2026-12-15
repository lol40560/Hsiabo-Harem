import { useState } from 'react';
import { ALL_SCENES, MEMORIES_CATALOG } from '@hsiabo/content';
import {
  formatTimeHHMM,
  getMinuteOfDay,
  type AutopilotFreeTimeMode,
  type AutopilotPriority,
  type Difficulty,
  type PresentationThemeMode
} from '@hsiabo/game-core';
import { SLOT_IDS } from '@hsiabo/cloud-client';
import { Bookmark, Clock, Download, FolderOpen, Image, MapPin, Save, Settings, Sparkles, Terminal, Trash2, Upload } from 'lucide-react';
import { useGameStore, type VnProtoMode } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';
import { localizeMapName } from '../hudLocalization';

export function MenuModal() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const activeSlotId = useGameStore((s) => s.activeSlotId);
  const slots = useGameStore((s) => s.slots);
  const checkpoints = useGameStore((s) => s.checkpoints);
  const corruptBackups = useGameStore((s) => s.corruptBackups);
  const developerMode = useGameStore((s) => s.developerMode);
  const showWorldDebug = useGameStore((s) => s.showWorldDebug);
  const vnProtoMode = useGameStore((s) => s.vnProtoMode);

  const saveToSlot = useGameStore((s) => s.saveToSlot);
  const loadFromSlot = useGameStore((s) => s.loadFromSlot);
  const startNewGame = useGameStore((s) => s.startNewGame);
  const renameSaveSlot = useGameStore((s) => s.renameSaveSlot);
  const deleteSaveSlot = useGameStore((s) => s.deleteSaveSlot);
  const createManualCheckpoint = useGameStore((s) => s.createManualCheckpoint);
  const restoreCheckpoint = useGameStore((s) => s.restoreCheckpoint);
  const exportCurrentSave = useGameStore((s) => s.exportCurrentSave);
  const importSaveFromText = useGameStore((s) => s.importSaveFromText);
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

  const [tab, setTab] = useState<'slots' | 'gallery' | 'settings'>('slots');
  const [importJson, setImportJson] = useState('');
  const [importSlot, setImportSlot] = useState('slot_2');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [exportedText, setExportedText] = useState<string | null>(null);
  const [renamingSlotId, setRenamingSlotId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const endingDefs = ALL_SCENES.filter((s) => s.category === 'endings');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="menu-modal">
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="seg-tabs">
          <button type="button" className={`seg-tab ${tab === 'slots' ? 'active' : ''}`} onClick={() => setTab('slots')}>
            <Save size={12} style={{ marginRight: 4 }} /> 時間線存檔
          </button>
          <button type="button" className={`seg-tab ${tab === 'gallery' ? 'active' : ''}`} onClick={() => setTab('gallery')}>
            <Image size={12} style={{ marginRight: 4 }} /> 回憶圖鑑 &amp; NG+
          </button>
          <button type="button" className={`seg-tab ${tab === 'settings' ? 'active' : ''}`} onClick={() => setTab('settings')}>
            <Settings size={12} style={{ marginRight: 4 }} /> 遊戲設定
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {developerMode && (
            <button type="button" className="btn btn-sky btn-sm" data-testid="open-dev-qa-btn" onClick={() => openModal('dev_qa')}>
              <Terminal size={13} /> QA / 資源替換工具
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

      {tab === 'slots' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {gameState && (
            <div className="surface-glass" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', padding: 10 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void saveToSlot(activeSlotId)}>
                <Save size={13} /> 覆寫儲存至目前槽位 ({activeSlotId})
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => void createManualCheckpoint(`手動檢查點 Day ${Math.floor(gameState.virtualMinute / 1440) + 1}`)}
              >
                <Bookmark size={13} /> 建立檢查點 ({checkpoints.length}/3)
              </button>
              <button type="button" className="btn btn-sm" onClick={() => setExportedText(exportCurrentSave())}>
                <Download size={13} /> 匯出存檔 JSON
              </button>
            </div>
          )}

          {exportedText && (
            <div className="surface-glass">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <strong style={{ fontSize: 12 }}>匯出的存檔 JSON（含校驗和）</strong>
                <button type="button" className="btn btn-sm" onClick={() => setExportedText(null)}>收起</button>
              </div>
              <textarea className="input" rows={4} readOnly value={exportedText} />
            </div>
          )}

          <div className="save-slots-grid">
            {SLOT_IDS.map((slotId) => {
              const rec = slots.find((s) => s.slotId === slotId);
              const isCurrent = activeSlotId === slotId && Boolean(gameState);
              const timeStr = rec ? formatTimeHHMM(getMinuteOfDay(rec.virtualMinute ?? 420)) : '';
              const locLabel = rec?.state?.currentMapId
                ? localizeMapName(rec.state.currentMapId)
                : '日常時間線';
              const diffLabel =
                rec?.state?.difficulty === 'easy'
                  ? 'Easy'
                  : rec?.state?.difficulty === 'hard'
                  ? 'Hard'
                  : 'Normal';

              return (
                <div
                  key={slotId}
                  className={`save-slot-card ${isCurrent ? 'is-active' : ''}`}
                  data-testid={`save-slot-card-${slotId}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 13.5 }}>
                      {rec ? rec.name : `空槽位 ${slotId.replace('slot_', '#')}`}
                    </strong>
                    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                      {isCurrent && <span className="badge badge-mint">目前</span>}
                      {rec && <span className="badge badge-sakura num-tabular">Day {rec.dayIndex}</span>}
                    </div>
                  </div>
                  {rec ? (
                    <>
                      <div className="save-slot-meta num-tabular">
                        <span>
                          <Clock size={11} /> {timeStr}
                        </span>
                        <span>
                          <MapPin size={11} /> {locLabel}
                        </span>
                        <span>{diffLabel}</span>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-light-muted)' }}>
                        最後儲存：{rec.updatedAtIso.slice(0, 16).replace('T', ' ')}
                      </div>
                      {renamingSlotId === slotId ? (
                        <div style={{ display: 'flex', gap: 5, marginTop: 4 }}>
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
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => void loadFromSlot(slotId)}>
                            <FolderOpen size={12} /> 讀取
                          </button>
                          {gameState && (
                            <button type="button" className="btn btn-sm" onClick={() => void saveToSlot(slotId)}>
                              覆蓋
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm"
                            onClick={() => {
                              setRenamingSlotId(slotId);
                              setRenameDraft(rec.name);
                            }}
                          >
                            改名
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            data-testid={`menu-delete-slot-${slotId}`}
                            aria-label={`刪除槽位 ${slotId}`}
                            onClick={() =>
                              openConfirmDialog({
                                title: '確認刪除時間線存檔',
                                message: `確定要刪除「${rec.name}」（Day ${rec.dayIndex}）嗎？刪除後無法復原，但不影響其他槽位與成就圖鑑。`,
                                confirmLabel: '確認刪除',
                                cancelLabel: '保留存檔',
                                tone: 'danger',
                                onConfirm: () => {
                                  void deleteSaveSlot(slotId);
                                }
                              })
                            }
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                      <button type="button" className="btn btn-sm" onClick={() => void startNewGame({ slotId, name: `時間線 ${slotId.replace('slot_', '#')}` })}>
                        開啟新時間線
                      </button>
                      {gameState && (
                        <button type="button" className="btn btn-sm" onClick={() => void saveToSlot(slotId)}>
                          存到此槽
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {checkpoints.length > 0 && (
            <div className="surface-glass">
              <strong style={{ fontSize: 12 }}>目前槽位檢查點</strong>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                {checkpoints.map((cp) => (
                  <button key={cp.checkpointId} type="button" className="btn btn-sm" onClick={() => void restoreCheckpoint(cp)}>
                    回溯：{cp.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="surface-glass">
            <strong style={{ fontSize: 12 }}><Upload size={12} /> 匯入備份 JSON</strong>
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
            {importStatus && <div style={{ fontSize: 12, marginTop: 4 }}>{importStatus}</div>}
            {corruptBackups.length > 0 && (
              <div style={{ fontSize: 11, color: '#ffe5bc', marginTop: 4 }}>
                已自動隔離損壞存檔備份：{corruptBackups.length} 筆
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'gallery' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="surface-paper" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <strong><Sparkles size={14} /> New Game+ 模式</strong>
              <div style={{ fontSize: 12, color: 'var(--text-dark-muted)' }}>
                保留圖鑑、成就與結局收藏，並以全新校園時間線與專屬 NG+ 開場重啟旅程。
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!accountMeta.ngPlusUnlocked && accountMeta.unlockedEndings.length === 0}
              onClick={startNgPlus}
            >
              啟動 New Game+
            </button>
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

      {tab === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="surface-glass" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {gameState && (
              <>
                <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <span>遊戲難度</span>
                  <select
                    className="input"
                    style={{ maxWidth: 160 }}
                    value={gameState.difficulty}
                    onChange={(e) => changeDifficulty(e.target.value as Difficulty)}
                  >
                    <option value="easy">Easy（輕鬆體驗）</option>
                    <option value="normal">Normal（標準）</option>
                    <option value="hard">Hard（挑戰）</option>
                  </select>
                </label>
                <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <span>Autopilot 2.0 優先目標</span>
                  <select
                    className="input"
                    style={{ maxWidth: 160 }}
                    value={gameState.autopilot.priority ?? 'balanced'}
                    onChange={(e) => configureAutopilot({ priority: e.target.value as AutopilotPriority })}
                  >
                    <option value="balanced">均衡（預設）</option>
                    <option value="academic">學業專注</option>
                    <option value="social">自由社交</option>
                    <option value="gaming">星旅每日優先</option>
                    <option value="vex_mun">VEX / MUN 備賽</option>
                  </select>
                </label>
                <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <span>Autopilot 每日保留自由時間</span>
                  <select
                    className="input"
                    style={{ maxWidth: 160 }}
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
                  <span>自由時間保留模式</span>
                  <select
                    className="input"
                    style={{ maxWidth: 160 }}
                    value={gameState.autopilot.freeTimeMode ?? 'continuous'}
                    onChange={(e) => configureAutopilot({ freeTimeMode: e.target.value as AutopilotFreeTimeMode })}
                  >
                    <option value="continuous">連續完整空檔（建議）</option>
                    <option value="total">當日累計總和</option>
                  </select>
                </label>
              </>
            )}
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
              <span>介面點擊音效音量 ({Math.round(accountMeta.settings.audioVolume * 100)}%)</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={accountMeta.settings.audioVolume}
                onChange={(e) => void updateSettings({ audioVolume: parseFloat(e.target.value) })}
              />
            </label>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>靜音</span>
              <input type="checkbox" checked={accountMeta.settings.muted} onChange={(e) => void updateSettings({ muted: e.target.checked })} />
            </label>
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
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>對話打字機速度</span>
              <select
                className="input"
                style={{ maxWidth: 160 }}
                value={accountMeta.settings.textSpeed}
                onChange={(e) => void updateSettings({ textSpeed: e.target.value as 'slow' | 'normal' | 'fast' })}
              >
                <option value="slow">慢速</option>
                <option value="normal">標準</option>
                <option value="fast">快速</option>
              </select>
            </label>
          </div>

          {/* Tucked-away Developer Mode Controls */}
          <div className="surface-glass" style={{ borderColor: 'rgba(157,188,216,0.28)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <strong style={{ fontSize: 12, color: 'var(--accent-sky)' }}>進階 / 開發者選項 (Developer Mode)</strong>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span>啟用開發者模式（解鎖 QA 場景瀏覽器與 Asset Swap 面板）</span>
              <input
                type="checkbox"
                data-testid="toggle-developer-mode"
                checked={developerMode}
                onChange={(e) => setDeveloperMode(e.target.checked)}
              />
            </label>
            {developerMode && (
              <>
                <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span>顯示 2.5D 世界除錯網格、座標與物件內部 ID</span>
                  <input
                    type="checkbox"
                    data-testid="toggle-world-debug"
                    checked={showWorldDebug}
                    onChange={(e) => setShowWorldDebug(e.target.checked)}
                  />
                </label>
                <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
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
                <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, gap: 10 }}>
                  <span>VN 介面呈現模式 (Visual Novel Presentation)</span>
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
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
