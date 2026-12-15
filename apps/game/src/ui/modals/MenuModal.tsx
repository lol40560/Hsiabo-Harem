import { useState } from 'react';
import { ALL_SCENES, MEMORIES_CATALOG } from '@hsiabo/content';
import { type Difficulty } from '@hsiabo/game-core';
import { SLOT_IDS } from '@hsiabo/cloud-client';
import { useGameStore } from '../../store/useGameStore';
import { AssetImage } from '../components/AssetImage';

export function MenuModal() {
  const gameState = useGameStore((s) => s.gameState);
  const accountMeta = useGameStore((s) => s.accountMeta);
  const activeSlotId = useGameStore((s) => s.activeSlotId);
  const slots = useGameStore((s) => s.slots);
  const checkpoints = useGameStore((s) => s.checkpoints);
  const corruptBackups = useGameStore((s) => s.corruptBackups);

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
  const replaySceneReadOnly = useGameStore((s) => s.replaySceneReadOnly);
  const startNgPlus = useGameStore((s) => s.startNgPlus);
  const openModal = useGameStore((s) => s.openModal);
  const setPlayScreen = useGameStore((s) => s.setPlayScreen);
  const navigateTo = useGameStore((s) => s.navigateTo);
  const closeModal = useGameStore((s) => s.closeModal);

  const [tab, setTab] = useState<'slots' | 'gallery' | 'settings'>('slots');
  const [importJson, setImportJson] = useState('');
  const [importSlot, setImportSlot] = useState('slot_2');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [exportedText, setExportedText] = useState<string | null>(null);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<string | null>(null);

  const endingDefs = ALL_SCENES.filter((s) => s.category === 'endings');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="menu-modal">
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className={`btn btn-sm ${tab === 'slots' ? 'btn-primary' : ''}`} onClick={() => setTab('slots')}>
            10 個時間線與存檔
          </button>
          <button type="button" className={`btn btn-sm ${tab === 'gallery' ? 'btn-primary' : ''}`} onClick={() => setTab('gallery')}>
            圖鑑 / NG+ / 唯讀重播
          </button>
          <button type="button" className={`btn btn-sm ${tab === 'settings' ? 'btn-primary' : ''}`} onClick={() => setTab('settings')}>
            系統設定
          </button>
          <button type="button" className="btn btn-sky btn-sm" data-testid="open-dev-qa-btn" onClick={() => openModal('dev_qa')}>
            QA / 場景瀏覽 / 資源替換工具
          </button>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              closeModal();
              setPlayScreen('menu');
            }}
          >
            回主選單
          </button>
          <button type="button" className="btn btn-sm" onClick={() => navigateTo('landing')}>
            官網
          </button>
        </div>
      </div>

      {tab === 'slots' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {gameState && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => void saveToSlot(activeSlotId)}>
                覆寫儲存至目前槽位 ({activeSlotId})
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => void createManualCheckpoint(`手動檢查點 Day ${Math.floor(gameState.virtualMinute / 1440) + 1}`)}
              >
                建立檢查點 ({checkpoints.length}/3)
              </button>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setExportedText(exportCurrentSave())}
              >
                匯出存檔 JSON
              </button>
            </div>
          )}

          {exportedText && (
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <strong style={{ fontSize: 12 }}>匯出的存檔 JSON（含校驗和）</strong>
                <button type="button" className="btn btn-sm" onClick={() => setExportedText(null)}>收起</button>
              </div>
              <textarea className="input" rows={4} readOnly value={exportedText} />
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 8 }}>
            {SLOT_IDS.map((slotId) => {
              const rec = slots.find((s) => s.slotId === slotId);
              return (
                <div
                  key={slotId}
                  className="card"
                  style={{
                    padding: 10,
                    borderColor: activeSlotId === slotId ? 'var(--accent-sakura)' : 'var(--border-subtle)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{slotId.toUpperCase()}</strong>
                    {rec ? (
                      <span className="badge">Day {rec.dayIndex} · v{rec.revision}</span>
                    ) : (
                      <span style={{ fontSize: 11, opacity: 0.5 }}>空槽位</span>
                    )}
                  </div>
                  {rec ? (
                    <>
                      <div style={{ fontSize: 13, marginTop: 4 }}>{rec.name}</div>
                      <div style={{ fontSize: 11, color: '#cfc8de' }}>{rec.updatedAtIso.slice(0, 16).replace('T', ' ')}</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => void loadFromSlot(slotId)}>
                          讀取
                        </button>
                        {gameState && (
                          <button type="button" className="btn btn-sm" onClick={() => void saveToSlot(slotId)}>
                            覆蓋存入
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            const nextName = window.prompt('輸入新的時間線名稱', rec.name);
                            if (nextName) void renameSaveSlot(slotId, nextName);
                          }}
                        >
                          改名
                        </button>
                        {confirmDeleteSlot === slotId ? (
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => { void deleteSaveSlot(slotId); setConfirmDeleteSlot(null); }}>
                            確定刪除
                          </button>
                        ) : (
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmDeleteSlot(slotId)}>
                            刪除
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                      <button type="button" className="btn btn-sm" onClick={() => void startNewGame({ slotId, name: `時間線 ${slotId}` })}>
                        在此開新遊戲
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
            <div className="card">
              <strong>目前槽位檢查點</strong>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                {checkpoints.map((cp) => (
                  <button key={cp.checkpointId} type="button" className="btn btn-sm" onClick={() => void restoreCheckpoint(cp)}>
                    回溯：{cp.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Import Save */}
          <div className="card">
            <strong style={{ fontSize: 12 }}>匯入外部存檔 JSON（含結構遷移與損壞隔離保護）</strong>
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
              rows={3}
              style={{ marginTop: 6 }}
              placeholder="貼上存檔 JSON..."
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
            />
            {importStatus && <div style={{ fontSize: 12, marginTop: 4 }}>{importStatus}</div>}
            {corruptBackups.length > 0 && (
              <div style={{ fontSize: 11, color: '#ffe5bc', marginTop: 4 }}>
                已隔離損壞存檔備份數：{corruptBackups.length} 筆
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'gallery' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <strong>New Game+ 說明</strong>
              <div style={{ fontSize: 12, color: '#cfc8de' }}>
                NG+ 會保留全帳號圖鑑、成就、稱號與已完成結局紀錄；但重置日期為 Year 1 Day 1、重置好感、金錢與臥室記憶擺設，並觸發特殊 NG+ 開場。
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={!accountMeta.ngPlusUnlocked && accountMeta.unlockedEndings.length === 0}
              onClick={startNgPlus}
            >
              開啟 New Game+
            </button>
          </div>

          <div className="card">
            <strong>32 結局圖鑑 ({accountMeta.unlockedEndings.length}/32)</strong>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))', gap: 8, marginTop: 8 }}>
              {endingDefs.map((end) => {
                const unlocked = accountMeta.unlockedEndings.includes(end.id);
                return (
                  <div key={end.id} className="card" style={{ padding: 8, opacity: unlocked ? 1 : 0.55 }}>
                    <AssetImage
                      logicalKey={`cg/${end.id}.webp`}
                      alt={end.title}
                      style={{ width: '100%', height: 76, objectFit: 'cover', borderRadius: 6 }}
                    />
                    <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>
                      {unlocked ? end.title : '??? (未解鎖)'}
                    </div>
                    <div style={{ fontSize: 10, color: '#cfc8de' }}>{end.endingType} · {end.id}</div>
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

          <div className="card">
            <strong>70 記憶紀念品總覽 ({accountMeta.unlockedMemoryIds.length}/70)</strong>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              {MEMORIES_CATALOG.slice(0, 21).map((m) => {
                const has = accountMeta.unlockedMemoryIds.includes(m.id);
                return (
                  <span key={m.id} className="badge" style={{ opacity: has ? 1 : 0.45 }}>
                    {has ? '★ ' : ''}{m.name}
                  </span>
                );
              })}
              <span className="badge">...共 {MEMORIES_CATALOG.length} 項</span>
            </div>
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {gameState && (
            <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
              <span>遊戲難度（可隨時切換，僅紀錄於挑戰分數，不影響關係合意規則）</span>
              <select
                className="input"
                style={{ maxWidth: 160 }}
                value={gameState.difficulty}
                onChange={(e) => changeDifficulty(e.target.value as Difficulty)}
              >
                <option value="easy">Easy</option>
                <option value="normal">Normal</option>
                <option value="hard">Hard</option>
              </select>
            </label>
          )}
          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
            <span>音效音量 ({Math.round(accountMeta.settings.audioVolume * 100)}%)</span>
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
            <span>靜音 (Mute)</span>
            <input type="checkbox" checked={accountMeta.settings.muted} onChange={(e) => void updateSettings({ muted: e.target.checked })} />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span>減少動態效果 (Reduced Motion)</span>
            <input type="checkbox" checked={accountMeta.settings.reducedMotion} onChange={(e) => void updateSettings({ reducedMotion: e.target.checked })} />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span>無障礙：單字無限時作答</span>
            <input type="checkbox" checked={accountMeta.settings.untimedVocab} onChange={(e) => void updateSettings({ untimedVocab: e.target.checked })} />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span>無障礙：Rizz 加寬提示時間窗</span>
            <input type="checkbox" checked={accountMeta.settings.accessibleRizz} onChange={(e) => void updateSettings({ accessibleRizz: e.target.checked })} />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span>QA 強制顯示灰盒 Placeholder</span>
            <input type="checkbox" checked={accountMeta.settings.preferGreybox} onChange={(e) => void updateSettings({ preferGreybox: e.target.checked })} />
          </label>
          <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span>文字自動播放速度</span>
            <select
              className="input"
              style={{ maxWidth: 160 }}
              value={accountMeta.settings.textSpeed}
              onChange={(e) => void updateSettings({ textSpeed: e.target.value as 'slow' | 'normal' | 'fast' })}
            >
              <option value="slow">慢</option>
              <option value="normal">正常</option>
              <option value="fast">快</option>
            </select>
          </label>
        </div>
      )}
    </div>
  );
}
