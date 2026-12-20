import { useEffect, useState } from 'react';
import { GAMEPLAY_CONFIG, VOCAB_QUESTIONS, VOCAB_WORDS_BY_ID } from '@hsiabo/content';
import { CheckCircle2, Clock, FileText, XCircle } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';

export function VocabQuizModal() {
  const gameState = useGameStore((s) => s.gameState);
  const startVocabQuiz = useGameStore((s) => s.startVocabQuiz);
  const answerVocabAskBehind = useGameStore((s) => s.answerVocabAskBehind);
  const submitVocabQuiz = useGameStore((s) => s.submitVocabQuiz);
  const closeModal = useGameStore((s) => s.closeModal);

  const quiz = gameState?.vocab.activeQuiz ?? null;
  const [localAnswers, setLocalAnswers] = useState<Record<string, string | number>>({});
  const [itemSecondsLeft, setItemSecondsLeft] = useState(GAMEPLAY_CONFIG.vocabulary.realSecondsPerQuestion);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [reviewMode, setReviewMode] = useState<{
    questionIds: string[];
    answers: Record<string, string | number>;
    finalScore: number;
  } | null>(null);

  useEffect(() => {
    if (!quiz) return;
    setLocalAnswers(quiz.answers);
    setCurrentIdx(quiz.currentIndex);
    setItemSecondsLeft(GAMEPLAY_CONFIG.vocabulary.realSecondsPerQuestion);
  }, [quiz?.id]);

  useEffect(() => {
    if (!quiz || quiz.untimed || reviewMode) return;
    const t = setInterval(() => {
      if (document.hidden) return;
      setItemSecondsLeft((s) => {
        if (s <= 1) {
          if (currentIdx + 1 < quiz.questionIds.length) {
            setCurrentIdx((i) => i + 1);
            return GAMEPLAY_CONFIG.vocabulary.realSecondsPerQuestion;
          }
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [quiz, currentIdx, reviewMode]);

  if (!gameState) return null;

  if (reviewMode) {
    return (
      <div className="surface-paper" style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="vocab-review">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #c47490', paddingBottom: 8 }}>
          <div>
            <strong style={{ fontSize: 16 }}>隨堂單字考批改結果</strong>
            <div style={{ fontSize: 12, color: 'var(--text-dark-muted)' }}>共 10 題 · 每題 10 分</div>
          </div>
          <div style={{ fontSize: 28, fontWeight: 900, color: '#b8423f', border: '2px solid #b8423f', borderRadius: 10, padding: '2px 14px', transform: 'rotate(-4deg)' }}>
            {reviewMode.finalScore} 分
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 360, overflowY: 'auto' }}>
          {reviewMode.questionIds.map((qId, idx) => {
            const q = VOCAB_QUESTIONS.find((item) => item.id === qId);
            if (!q) return null;
            const ans = reviewMode.answers[qId];
            const word = VOCAB_WORDS_BY_ID[q.wordId];
            const isCorrect =
              q.type === 'spelling'
                ? (q.acceptedAnswers ?? [q.answer ?? '']).some(
                    (a) => a.trim().toLowerCase() === String(ans ?? '').trim().toLowerCase()
                  )
                : ans === q.correctIndex;
            return (
              <div
                key={qId}
                style={{
                  padding: 10,
                  borderRadius: 10,
                  background: isCorrect ? '#ecf7ef' : '#fdf0ef',
                  border: `1px solid ${isCorrect ? '#89cfa3' : '#e58b88'}`
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700 }}>
                  {isCorrect ? <CheckCircle2 size={15} color="#2b7a4b" /> : <XCircle size={15} color="#b8423f" />}
                  <span>Q{idx + 1}. {q.prompt}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-dark-muted)', marginTop: 4 }}>
                  正解：{q.type === 'spelling' ? q.answer : q.options?.[q.correctIndex ?? 0]} · {word?.meaningZhOriginal}
                </div>
              </div>
            );
          })}
        </div>
        <button type="button" className="btn btn-primary" onClick={closeModal}>
          收起考卷
        </button>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} data-testid="vocab-launcher">
        {/* Dedicated Explanation CG Banner */}
        <div
          style={{
            position: 'relative',
            borderRadius: 22,
            overflow: 'hidden',
            border: '1px solid rgba(153, 120, 139, 0.28)',
            background: '#241f35',
            boxShadow: '0 12px 30px rgba(24, 18, 42, 0.18)'
          }}
        >
          <img
            src="./sakura_v/cg/guide_vocab.jpg"
            alt="英文單字隨堂測驗說明插圖"
            style={{ width: '100%', height: 185, objectFit: 'cover', display: 'block' }}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, rgba(22,18,36,0.12) 0%, rgba(22,18,36,0.84) 100%)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              padding: '16px 20px',
              color: '#fff'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={18} color="#f6bfd6" />
              <strong style={{ fontSize: 17 }}>高二英文單字測驗 (V1100)</strong>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 12.5, lineHeight: 1.55, color: 'rgba(255,248,252,0.92)' }}>
              每次隨機抽出 10 題不重複試題：<strong>5 題英翻中</strong>、<strong>3 題中翻英</strong>、<strong>2 題單字拼寫</strong>（每題 10 分，可切換練習或正式計分）。
              這和 English Literature 的文學標註作業是分開計分的！
            </p>
          </div>
        </div>

        <div className="surface-paper" style={{ borderRadius: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
            <div style={{ padding: '10px 12px', borderRadius: 14, background: 'rgba(229,169,189,0.18)', textAlign: 'center' }}>
              <div style={{ fontSize: 11, opacity: 0.72 }}>英翻中</div>
              <strong style={{ fontSize: 16 }}>5 題</strong>
            </div>
            <div style={{ padding: '10px 12px', borderRadius: 14, background: 'rgba(157,188,216,0.22)', textAlign: 'center' }}>
              <div style={{ fontSize: 11, opacity: 0.72 }}>中翻英</div>
              <strong style={{ fontSize: 16 }}>3 題</strong>
            </div>
            <div style={{ padding: '10px 12px', borderRadius: 14, background: 'rgba(196,178,224,0.22)', textAlign: 'center' }}>
              <div style={{ fontSize: 11, opacity: 0.72 }}>拼寫填空</div>
              <strong style={{ fontSize: 16 }}>2 題</strong>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ borderRadius: 999, flex: '1 1 200px', justifyContent: 'center' }}
              data-testid="vocab-start-graded-btn"
              onClick={() => startVocabQuiz({ isGraded: true })}
            >
              發下正式測驗卷 (計入學期成績)
            </button>
            <button
              type="button"
              className="btn btn-ivory"
              style={{ borderRadius: 999, flex: '1 1 180px', justifyContent: 'center' }}
              onClick={() => startVocabQuiz({ isGraded: false })}
            >
              自由複習測驗 (15m · 不計分)
            </button>
          </div>
        </div>
      </div>
    );
  }

  const qId = quiz.questionIds[currentIdx];
  const q = VOCAB_QUESTIONS.find((item) => item.id === qId);
  const isGraded = !quiz.id.startsWith('practice_');

  const handleSubmitAll = () => {
    let correct = 0;
    for (const id of quiz.questionIds) {
      const item = VOCAB_QUESTIONS.find((x) => x.id === id);
      if (!item) continue;
      const ans = localAnswers[id];
      if (item.type === 'spelling') {
        if ((item.acceptedAnswers ?? [item.answer ?? '']).some((a) => a.trim().toLowerCase() === String(ans ?? '').trim().toLowerCase())) {
          correct++;
        }
      } else if (ans === item.correctIndex) {
        correct++;
      }
    }
    const finalScore = quiz.helpOutcome === 'reported' ? 0 : correct * 10;
    setReviewMode({ questionIds: quiz.questionIds, answers: localAnswers, finalScore });
    submitVocabQuiz(localAnswers, isGraded);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="vocab-quiz-active">
      {/* Printed School Exam Paper Header */}
      <div className="mg-exam-sheet">
        <div className="mg-exam-banner">
          <div>
            <strong style={{ fontSize: 13.5, fontFamily: 'var(--font-display)' }}>
              G11 英文單字測驗卷 {isGraded ? '（正式計分）' : '（自由複習）'}
            </strong>
            <div style={{ fontSize: 11, color: 'var(--text-dark-muted)' }}>
              班級座號：Hsiabo · 題數 {quiz.questionIds.length} 題
            </div>
          </div>
          <span className="mg-exam-timer num-tabular">
            <Clock size={14} /> {quiz.untimed ? '無限時' : `${itemSecondsLeft}s`}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1.5px dashed rgba(41,38,56,0.22)', paddingBottom: 10 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {quiz.questionIds.map((id, i) => {
              const answered = localAnswers[id] !== undefined && localAnswers[id] !== '';
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setCurrentIdx(i)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 99,
                    border: '1.5px solid #292638',
                    background: currentIdx === i ? '#292638' : answered ? '#E5A9BD' : '#FFF7EC',
                    color: currentIdx === i ? '#FFF7EC' : '#292638',
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
        </div>

        {quiz.askBehindEligible && (
          <div style={{ padding: 10, borderRadius: 10, background: '#e8f1f8', border: '1px solid #9DBCD8' }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
              教室小插曲：後排的同學輕輕敲你的椅背，小聲問「這題選哪個？」
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-ivory btn-sm" onClick={() => answerVocabAskBehind('refuse')}>
                搖頭專心考自己的
              </button>
              <button type="button" className="btn btn-ivory btn-sm" onClick={() => answerVocabAskBehind('help')}>
                偷偷給他看一題提示
              </button>
              <button type="button" className="btn btn-danger btn-sm" style={{ color: '#7a2523' }} onClick={() => answerVocabAskBehind('report')}>
                舉手回報老師（分數歸零）
              </button>
            </div>
          </div>
        )}

        {q && (
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-dark-muted)', marginBottom: 4 }}>
              第 {currentIdx + 1} 題 ·{' '}
              {q.type === 'en_to_zh' ? '英翻中選擇' : q.type === 'zh_to_en' ? '中翻英選擇' : '單字拼寫'}
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 14 }}>{q.prompt}</div>

            {q.type === 'spelling' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 12, color: 'var(--text-dark-muted)' }}>線索提示：{q.hint}</div>
                <input
                  className="input"
                  style={{ background: '#fff', color: '#292638', borderColor: '#b5a3d1', fontSize: 16 }}
                  value={String(localAnswers[q.id] ?? '')}
                  onChange={(e) => setLocalAnswers({ ...localAnswers, [q.id]: e.target.value })}
                  placeholder="請輸入英文拼寫..."
                />
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8 }}>
                {(q.options ?? []).map((opt, idx) => {
                  const picked = localAnswers[q.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      className="btn"
                      style={{
                        justifyContent: 'flex-start',
                        textAlign: 'left',
                        padding: '10px 14px',
                        color: '#292638',
                        background: picked ? '#E5A9BD' : '#f4eadb',
                        borderColor: picked ? '#292638' : 'rgba(41,38,56,0.16)'
                      }}
                      onClick={() => setLocalAnswers({ ...localAnswers, [q.id]: idx })}
                    >
                      <strong>({String.fromCharCode(65 + idx)})</strong> {opt}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid var(--border-ivory)' }}>
          <button
            type="button"
            className="btn btn-ivory btn-sm"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          >
            上一題
          </button>
          {currentIdx + 1 < quiz.questionIds.length ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setCurrentIdx((i) => i + 1);
                setItemSecondsLeft(GAMEPLAY_CONFIG.vocabulary.realSecondsPerQuestion);
              }}
            >
              下一題
            </button>
          ) : (
            <button type="button" className="btn btn-primary" data-testid="vocab-submit-btn" onClick={handleSubmitAll}>
              交卷批改
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
