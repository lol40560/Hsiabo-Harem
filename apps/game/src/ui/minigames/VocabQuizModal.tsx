import { useEffect, useState } from 'react';
import { GAMEPLAY_CONFIG, VOCAB_QUESTIONS, VOCAB_WORDS_BY_ID } from '@hsiabo/content';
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
  } | null>(null);

  useEffect(() => {
    if (!quiz) return;
    setLocalAnswers(quiz.answers);
    setCurrentIdx(quiz.currentIndex);
    setItemSecondsLeft(GAMEPLAY_CONFIG.vocabulary.realSecondsPerQuestion);
  }, [quiz?.id]);

  // Real timer per question unless untimed accessibility mode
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
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} data-testid="vocab-review">
        <strong>測驗答題檢討（10 題明細）</strong>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 380, overflowY: 'auto' }}>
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
              <div key={qId} className="card" style={{ padding: 10, borderColor: isCorrect ? '#7be098' : '#e5a9bd' }}>
                <div style={{ fontSize: 12, fontWeight: 700 }}>
                  Q{idx + 1} [{q.type}] {q.prompt} — {isCorrect ? '✔ 正確' : '✘ 錯誤'}
                </div>
                <div style={{ fontSize: 11, color: '#cfc8de', marginTop: 4 }}>
                  正解：{q.type === 'spelling' ? q.answer : q.options?.[q.correctIndex ?? 0]} ·
                  中文：{word?.meaningZhOriginal}
                </div>
              </div>
            );
          })}
        </div>
        <button type="button" className="btn btn-primary" onClick={closeModal}>
          完成檢討並關閉
        </button>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="vocab-launcher">
        <p style={{ margin: 0, fontSize: 13 }}>
          詞彙庫收錄 196 字（已自動排除 7 個待外部覆核拼寫異常字；從合格 189 字 / 567 題庫中抽出 10 題：5 英翻中 + 3 中翻英 + 2 拼寫）。
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            data-testid="vocab-start-graded-btn"
            onClick={() => startVocabQuiz({ isGraded: true })}
          >
            開始正式隨堂單字考 (10題)
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => startVocabQuiz({ isGraded: false })}
          >
            自由練習 (不計成績, 15m)
          </button>
        </div>
      </div>
    );
  }

  const qId = quiz.questionIds[currentIdx];
  const q = VOCAB_QUESTIONS.find((item) => item.id === qId);
  const isGraded = !quiz.id.startsWith('practice_');

  const handleSubmitAll = () => {
    setReviewMode({ questionIds: quiz.questionIds, answers: localAnswers });
    submitVocabQuiz(localAnswers, isGraded);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="vocab-quiz-active">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span className="badge">第 {currentIdx + 1} / {quiz.questionIds.length} 題 ({q?.type})</span>
        <span className="badge">{quiz.untimed ? '無障礙無限時' : `剩餘 ${itemSecondsLeft} 秒`}</span>
      </div>

      {quiz.askBehindEligible && (
        <div className="card" style={{ borderColor: 'var(--accent-sky)', padding: 10 }}>
          <div style={{ fontSize: 12, marginBottom: 6 }}>
            💬 課堂突發事件：後排的同學輕輕敲了你的椅子，小聲問「這題選哪個？」
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm" onClick={() => answerVocabAskBehind('refuse')}>
              搖頭專心考自己的
            </button>
            <button type="button" className="btn btn-sm" onClick={() => answerVocabAskBehind('help')}>
              偷偷給他看一題提示
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={() => answerVocabAskBehind('report')}>
              直接向老師舉報（分數歸零）
            </button>
          </div>
        </div>
      )}

      {q && (
        <div className="card-ivory">
          <div style={{ fontSize: 12, color: '#5f5878', marginBottom: 4 }}>
            {q.type === 'en_to_zh'
              ? '選出正確中文釋義：'
              : q.type === 'zh_to_en'
              ? '選出正確英文單字：'
              : '請輸入正確英文拼寫：'}
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 12 }}>{q.prompt}</div>

          {q.type === 'spelling' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: 12, color: '#5f5878' }}>提示：{q.hint}</div>
              <input
                className="input"
                style={{ background: '#fff', color: '#292638', borderColor: '#b5a3d1' }}
                value={String(localAnswers[q.id] ?? '')}
                onChange={(e) => setLocalAnswers({ ...localAnswers, [q.id]: e.target.value })}
                placeholder="輸入單字拼寫..."
              />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(q.options ?? []).map((opt, idx) => {
                const picked = localAnswers[q.id] === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`btn ${picked ? 'btn-primary' : ''}`}
                    style={{
                      justifyContent: 'flex-start',
                      textAlign: 'left',
                      color: picked ? '#292638' : '#292638',
                      background: picked ? 'var(--accent-sakura)' : '#f2e8da',
                      borderColor: '#b5a3d1'
                    }}
                    onClick={() => setLocalAnswers({ ...localAnswers, [q.id]: idx })}
                  >
                    {String.fromCharCode(65 + idx)}. {opt}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <button
          type="button"
          className="btn btn-sm"
          disabled={currentIdx === 0}
          onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
        >
          ◀ 上一題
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
            下一題 ▶
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary"
            data-testid="vocab-submit-btn"
            onClick={handleSubmitAll}
          >
            交卷並檢討成績
          </button>
        )}
      </div>
    </div>
  );
}
