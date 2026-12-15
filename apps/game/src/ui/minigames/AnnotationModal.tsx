import { useState } from 'react';
import { ANNOTATION_PRACTICE_ITEMS } from '@hsiabo/content';
import { useGameStore } from '../../store/useGameStore';

export function AnnotationModal() {
  const gameState = useGameStore((s) => s.gameState);
  const workAnnotation = useGameStore((s) => s.workAnnotation);
  const submitAnnotation = useGameStore((s) => s.submitAnnotation);

  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);

  if (!gameState) return null;
  const ann = gameState.annotation;
  const item =
    ANNOTATION_PRACTICE_ITEMS[ann.practiceIndex % ANNOTATION_PRACTICE_ITEMS.length];
  const pct = Math.min(100, Math.round((ann.workMinutesDone / Math.max(1, ann.baseWorkMinutes)) * 100));

  const handleManualWork = (mins: 30 | 60) => {
    if (selectedOpt === null) return;
    const isRight = selectedOpt === item.correctIndex;
    setLastFeedback(isRight ? `✔ 分析精準：${item.explanation}` : `ℹ 解析參考：${item.explanation}`);
    workAnnotation(mins, selectedOpt, false);
    setSelectedOpt(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="annotation-modal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <strong>Annotation 文學閱讀標註 ({ann.workMinutesDone}/{ann.baseWorkMinutes} 分 · {pct}%)</strong>
        <div style={{ display: 'flex', gap: 6 }}>
          <span className="badge">分析品質 {ann.qualityScore}</span>
          <span className="badge">證據力 {ann.evidenceScore}</span>
          <span className="badge">{ann.submitted ? '已繳交' : `D${ann.dueDay ?? '週一'} 08:00 截止`}</span>
        </div>
      </div>

      <div className="card-ivory">
        <div style={{ fontSize: 12, color: '#5f5878', marginBottom: 4 }}>原創閱讀文本 #{ann.practiceIndex + 1}</div>
        <p style={{ margin: '0 0 10px', fontSize: 14, lineHeight: 1.6 }}>{item.passage}</p>
        <strong style={{ fontSize: 13 }}>{item.prompt}</strong>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
          {item.options.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              className="btn btn-sm"
              style={{
                justifyContent: 'flex-start',
                textAlign: 'left',
                color: '#292638',
                background: selectedOpt === idx ? 'var(--accent-sakura)' : '#efe5d6',
                borderColor: '#b5a3d1'
              }}
              onClick={() => setSelectedOpt(idx)}
            >
              {String.fromCharCode(65 + idx)}. {opt}
            </button>
          ))}
        </div>
      </div>

      {lastFeedback && (
        <div className="badge badge-preview" style={{ padding: '6px 10px', borderRadius: 8 }}>
          {lastFeedback}
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={selectedOpt === null}
          onClick={() => handleManualWork(30)}
        >
          寫標註 +30m
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={selectedOpt === null}
          onClick={() => handleManualWork(60)}
        >
          深入標註 +60m
        </button>
        <button type="button" className="btn btn-sm" onClick={() => workAnnotation(60, undefined, true)}>
          依能力自動自習 (60m)
        </button>
        <button
          type="button"
          className="btn btn-sky btn-sm"
          disabled={ann.submitted}
          onClick={submitAnnotation}
        >
          {ann.submitted ? '本週已繳交' : '立即繳交作業（允許部分完成）'}
        </button>
      </div>
    </div>
  );
}
