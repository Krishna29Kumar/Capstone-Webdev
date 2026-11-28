import React, { useState, useEffect } from 'react';
import { aiApi } from '../api/ai.api';
import { useToast } from '../context/ToastContext';

export default function AIPanel({ note, onPracticeStateChange }) {
  const [tab, setTab] = useState('summary');
  const [result, setResult] = useState('');
  const [busy, setBusy] = useState(false);
  const [opts, setOpts] = useState({ count: 6, difficulty: 'medium', format: 'mcq' });
  const [err, setErr] = useState('');
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const toast = useToast();

  function getQuestions(value) {
    if (!value || typeof value !== 'string') return null;
    try {
      let text = value.trim();
      const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
      if (codeBlockMatch) {
        text = codeBlockMatch[1].trim();
      } else {
        const start = text.indexOf('[');
        const end = text.lastIndexOf(']');
        if (start !== -1 && end !== -1 && end > start) {
          text = text.substring(start, end + 1);
        }
      }

      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : parsed.questions || parsed.mcqs;
      if (
        Array.isArray(list) &&
        list.length > 0 &&
        list.every(
          (x) =>
            x &&
            x.question &&
            Array.isArray(x.options) &&
            x.options.length >= 2 &&
            x.answerIndex !== undefined &&
            Number.isInteger(Number(x.answerIndex))
        )
      ) {
        return list;
      }
      return null;
    } catch {
      return null;
    }
  }

  const mcqs = tab === 'questions' && result ? getQuestions(result) : null;

  // Manage blurring the note when practice questions are active and not yet submitted
  useEffect(() => {
    if (tab === 'questions' && result && !submitted) {
      onPracticeStateChange?.(true);
    } else {
      onPracticeStateChange?.(false);
    }
  }, [tab, result, submitted]);

  async function run() {
    setBusy(true);
    setAnswers({});
    setSubmitted(false);
    setErr('');
    try {
      const d =
        tab === 'summary'
          ? await aiApi.summary(note._id)
          : await aiApi.questions(note._id, opts);
      setResult(d.item.response);
      toast(tab === 'summary' ? 'Summary ready' : 'Practice set ready — Notes hidden for test!');
    } catch (e) {
      setErr(e.message + (e.retryAfter ? ` Try again in ${e.retryAfter}s.` : ''));
    } finally {
      setBusy(false);
    }
  }

  function handleTabChange(nextTab) {
    setTab(nextTab);
    setResult('');
    setErr('');
    setAnswers({});
    setSubmitted(false);
  }

  return (
    <section className="panel ai-panel">
      <div className="panelhead">
        <div>
          <span className="eyebrow">YOUR AI STUDY PARTNER</span>
          <h2>Make it click</h2>
        </div>
        <span className="spark">✦</span>
      </div>

      <div className="tabs">
        <button
          className={tab === 'summary' ? 'active' : ''}
          onClick={() => handleTabChange('summary')}
        >
          ✧ Summary
        </button>
        <button
          className={tab === 'questions' ? 'active' : ''}
          onClick={() => handleTabChange('questions')}
        >
          ☷ Practice
        </button>
      </div>

      {tab === 'questions' && (
        <div className="options">
          <label>
            Questions
            <select
              value={opts.count}
              onChange={(e) => setOpts({ ...opts, count: +e.target.value })}
            >
              {[3, 6, 9, 12, 15].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Difficulty
            <select
              value={opts.difficulty}
              onChange={(e) => setOpts({ ...opts, difficulty: e.target.value })}
            >
              {['easy', 'medium', 'hard'].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Format
            <select
              value={opts.format}
              onChange={(e) => setOpts({ ...opts, format: e.target.value })}
            >
              <option value="mcq">Multiple Choice</option>
              <option value="short">Short Answer</option>
              <option value="mixed">Mixed</option>
            </select>
          </label>
        </div>
      )}

      <button className="button primary wide" disabled={busy} onClick={run}>
        {busy ? 'Thinking…' : result ? 'Generate another' : 'Generate ' + (tab === 'summary' ? 'summary' : 'questions')}
        <span>→</span>
      </button>

      {err && (
        <div className="errorbox">
          {err}{' '}
          <button className="textbutton" onClick={run}>
            Retry
          </button>
        </div>
      )}

      {result && (
        <div className="result">
          <div className="resulthead">
            <b>{tab === 'summary' ? 'Key takeaways' : 'Practice test'}</b>
            <button className="textbutton" onClick={() => navigator.clipboard.writeText(result)}>
              Copy
            </button>
          </div>
          {mcqs ? (
            <div className="quiz">
              {mcqs.map((q, i) => {
                const selected = answers[i];
                const correctIdx = Number(q.answerIndex);
                const hasAnswered = selected !== undefined;

                let optionStatus = '';
                return (
                  <fieldset className="quiz-question" key={i}>
                    <legend>
                      {i + 1}. {q.question}
                    </legend>
                    {q.options.map((option, j) => {
                      let optionClass = 'quiz-option';
                      if (submitted) {
                        if (j === correctIdx) optionClass += ' correct';
                        else if (selected === j) optionClass += ' incorrect';
                      } else if (selected === j) {
                        optionClass += ' selected';
                      }

                      return (
                        <label className={optionClass} key={j}>
                          <input
                            type="radio"
                            name={'q' + i}
                            disabled={submitted}
                            checked={selected === j}
                            onChange={() => setAnswers({ ...answers, [i]: j })}
                          />
                          {option}
                        </label>
                      );
                    })}
                    {submitted && (
                      <p className="explanation">
                        {selected === correctIdx ? '✓ Correct! ' : '✕ Not quite. '}
                        {q.explanation}
                      </p>
                    )}
                  </fieldset>
                );
              })}

              {!submitted ? (
                <div className="submit-quiz-bar">
                  <button
                    className="button primary wide"
                    disabled={Object.keys(answers).length === 0}
                    onClick={() => {
                      setSubmitted(true);
                      toast('Practice submitted! Notes are now unblurred.');
                    }}
                  >
                    Submit answers ({Object.keys(answers).length}/{mcqs.length}) <span>✓</span>
                  </button>
                  {Object.keys(answers).length < mcqs.length && (
                    <small className="muted" style={{ textAlign: 'center' }}>
                      Answer all questions to check your score.
                    </small>
                  )}
                </div>
              ) : (
                <div className="quiz-results-box">
                  <div className="score">
                    Your score: {mcqs.filter((q, i) => answers[i] === Number(q.answerIndex)).length} / {mcqs.length}
                    {' '}({Math.round((mcqs.filter((q, i) => answers[i] === Number(q.answerIndex)).length / mcqs.length) * 100)}%)
                  </div>
                  <p className="fineprint" style={{ color: 'var(--green)', fontWeight: 600 }}>
                    ✓ Notes are now unblurred on the left for your review!
                  </p>
                  <button
                    className="button secondary small wide retake-btn"
                    onClick={() => {
                      setAnswers({});
                      setSubmitted(false);
                    }}
                  >
                    ↻ Retake practice test
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-practice">
              <pre>{result}</pre>
              {tab === 'questions' && (
                !submitted ? (
                  <button
                    className="button primary wide"
                    style={{ marginTop: '14px' }}
                    onClick={() => {
                      setSubmitted(true);
                      toast('Notes revealed for review!');
                    }}
                  >
                    Submit & reveal notes <span>✓</span>
                  </button>
                ) : (
                  <div style={{ marginTop: '12px' }}>
                    <p className="fineprint" style={{ color: 'var(--green)', fontWeight: 600 }}>
                      ✓ Notes unblurred on the left!
                    </p>
                    <button
                      className="button secondary small"
                      onClick={() => setSubmitted(false)}
                    >
                      Hide notes again
                    </button>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      )}

      <p className="fineprint">AI can make mistakes. Review answers against your notes.</p>
    </section>
  );
}
