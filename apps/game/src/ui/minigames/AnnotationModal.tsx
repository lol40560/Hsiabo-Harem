import { useState } from 'react';
import { ANNOTATION_PRACTICE_ITEMS } from '@hsiabo/content';
import { BookOpenCheck, Check, PenLine } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

export function AnnotationModal() {
  const gameState = useGameStore((s) => s.gameState);
  const workAnnotation = useGameStore((s) => s.workAnnotation);
  const submitAnnotation = useGameStore((s) => s.submitAnnotation);

  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <BookOpenCheck size={16} color="#E5A9BD" /> G11 文學閱讀標註作業 ({pct}%)
        </strong>
        <div style={{ display: 'flex', gap: 6 }}>
          <span className="badge badge-sakura">分析 {ann.qualityScore}</span>
          <span className="badge badge-preview">證據 {ann.evidenceScore}</span>
          <span className="badge">{ann.submitted ? '已繳交' : `Day ${ann.dueDay ?? '週一'} 08:00 截止`}</span>
        </div>
      </div>

      {/* Two-page Open Literature Notebook */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
        <div className="surface-notebook">
          <div style={{ fontSize: 11, fontWeight: 700, color: '#c47490', marginBottom: 6 }}>
            選讀文本 #{ann.practiceIndex + 1}
          </div>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.8, fontFamily: 'var(--font-serif)' }}>
            {item.passage}
          </p>
        </div>

        <div className="surface-paper" style={{ display: 'flex', flexDirection: 'column', gap: 10, justifyContent: 'space-between' }}>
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
              <div style={{ width: `${pct}%`, height: '100%', borderRadius: 99, background: '#9DBCD8' }} />
            </div>
          </div>
        </div>
      </div>

      {lastFeedback && (
        <div className="badge badge-preview" style={{ padding: '6px 12px', borderRadius: 10 }}>
          {lastFeedback}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary btn-sm" disabled={selectedOpt === null} onClick={() => handleManualWork(30)}>
          <PenLine size={13} /> 標註筆記 +30m
        </button>
        <button type="button" className="btn btn-primary btn-sm" disabled={selectedOpt === null} onClick={() => handleManualWork(60)}>
          <PenLine size={13} /> 深度精讀 +60m
        </button>
        <button type="button" className="btn btn-sm" onClick={() => workAnnotation(60, undefined, true)}>
          自主速讀 (60m)
        </button>
        <button type="button" className="btn btn-sky btn-sm" disabled={ann.submitted} onClick={submitAnnotation}>
          <Check size={13} /> {ann.submitted ? '本週已繳交' : '繳交作業'}
        </button>
      </div>
    </div>
  );
}
