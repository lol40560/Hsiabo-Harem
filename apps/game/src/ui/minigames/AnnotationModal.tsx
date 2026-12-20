import { useState } from 'react';
import { ANNOTATION_PRACTICE_ITEMS } from '@hsiabo/content';
import { BookOpenCheck, Check, PenLine, Sparkles } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

export function AnnotationModal() {
  const gameState = useGameStore((s) => s.gameState);
  const workAnnotation = useGameStore((s) => s.workAnnotation);
  const submitAnnotation = useGameStore((s) => s.submitAnnotation);

  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(() => !gameState?.annotation.workMinutesDone);

  if (!gameState) return null;
  const ann = gameState.annotation;
  const item = ANNOTATION_PRACTICE_ITEMS[ann.practiceIndex % ANNOTATION_PRACTICE_ITEMS.length];
  const pct = Math.min(100, Math.round((ann.workMinutesDone / Math.max(1, ann.baseWorkMinutes)) * 100));

  const handleManualWork = (mins: 30 | 60) => {
    if (selectedOpt === null) return;
    const isRight = selectedOpt === item.correctIndex;
    setLastFeedback(isRight ? `標註精準：${item.explanation}` : `筆記提示：${item.explanation}`);
    workAnnotation(mins, selectedOpt, false);
    setSelectedOpt(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="annotation-modal">
      {/* Dedicated Explanation CG Header */}
      <div
        style={{
          position: 'relative',
          borderRadius: 20,
          overflow: 'hidden',
          border: '1px solid rgba(180, 126, 152, 0.28)',
          background: '#2a2238',
          boxShadow: '0 10px 26px rgba(32, 22, 48, 0.16)'
        }}
      >
        <img
          src="./sakura_v/cg/guide_annotation.jpg"
          alt="文學標註精讀說明插圖"
          style={{ width: '100%', height: showIntro ? 168 : 96, objectFit: 'cover', display: 'block', transition: 'height 260ms ease' }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(24,18,38,0.18) 0%, rgba(24,18,38,0.82) 100%)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            padding: '14px 18px',
            color: '#fff'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 15 }}>
              <BookOpenCheck size={16} color="#f6bfd6" /> English Literature · 文學標註精讀
            </strong>
            <button
              type="button"
              onClick={() => setShowIntro((v) => !v)}
              style={{
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.38)',
                background: 'rgba(255,255,255,0.16)',
                color: '#fff',
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 10px',
                cursor: 'pointer',
                backdropFilter: 'blur(6px)'
              }}
            >
              {showIntro ? '收合說明' : '玩法說明'}
            </button>
          </div>
          {showIntro && (
            <p style={{ margin: '6px 0 0', fontSize: 12.5, lineHeight: 1.55, color: 'rgba(255,248,252,0.92)' }}>
              閱讀左側英文文本，選出最能支持論點的標註分析（提升<strong>分析</strong>與<strong>證據</strong>分數）。
              累計完成目標時數後記得點擊「繳交作業」，才能挽救開學時的文學 43 分危機！
            </p>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 700 }}>目前進度 {pct}%</span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span className="badge badge-sakura">分析 {ann.qualityScore}</span>
          <span className="badge badge-preview">證據 {ann.evidenceScore}</span>
          <span className="badge">{ann.submitted ? '已繳交' : `Day ${ann.dueDay ?? '週一'} 08:00 截止`}</span>
        </div>
      </div>

      {/* Two-page Open Literature Notebook & Highlighter Study Desk */}
      <div className="mg-book-spread" style={{ borderRadius: 20, overflow: 'hidden' }}>
        <div className="surface-notebook mg-book-left" style={{ borderRadius: 18 }}>
          <div className="mg-book-chapter">
            選讀文本 #{ann.practiceIndex + 1} · 文學精讀筆記
          </div>
          <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.85, fontFamily: 'var(--font-serif)' }}>
            {item.passage}
          </p>
        </div>

        <div className="surface-paper mg-book-right" style={{ display: 'flex', flexDirection: 'column', gap: 10, justifyContent: 'space-between', borderRadius: 18 }}>
          <div>
            <strong style={{ fontSize: 13.5 }}>{item.prompt}</strong>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
              {item.options.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="btn btn-sm"
                  style={{
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                    borderRadius: 14,
                    color: '#292638',
                    background: selectedOpt === idx ? '#E5A9BD' : '#f2e7d7',
                    borderColor: selectedOpt === idx ? '#292638' : 'rgba(41,38,56,0.16)'
                  }}
                  onClick={() => setSelectedOpt(idx)}
                >
                  {String.fromCharCode(65 + idx)}. {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: 'var(--text-dark-muted)', marginBottom: 4 }}>
              完成時數：{ann.workMinutesDone} / {ann.baseWorkMinutes} 分鐘
            </div>
            <div style={{ height: 8, background: 'rgba(41,38,56,0.14)', borderRadius: 99 }}>
              <div style={{ width: `${pct}%`, height: '100%', borderRadius: 99, background: '#9DBCD8', transition: 'width 260ms ease' }} />
            </div>
          </div>
        </div>
      </div>

      {lastFeedback && (
        <div className="badge badge-preview" style={{ padding: '8px 14px', borderRadius: 14, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={13} /> {lastFeedback}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary btn-sm" style={{ borderRadius: 999 }} disabled={selectedOpt === null} onClick={() => handleManualWork(30)}>
          <PenLine size={13} /> 標註筆記 +30m
        </button>
        <button type="button" className="btn btn-primary btn-sm" style={{ borderRadius: 999 }} disabled={selectedOpt === null} onClick={() => handleManualWork(60)}>
          <PenLine size={13} /> 深度精讀 +60m
        </button>
        <button type="button" className="btn btn-sm" style={{ borderRadius: 999 }} onClick={() => workAnnotation(60, undefined, true)}>
          自主速讀 (60m)
        </button>
        <button type="button" className="btn btn-sky btn-sm" style={{ borderRadius: 999 }} disabled={ann.submitted} onClick={submitAnnotation}>
          <Check size={13} /> {ann.submitted ? '本週已繳交' : '繳交作業'}
        </button>
      </div>
    </div>
  );
}
