import { useState, useEffect, useRef, useCallback } from 'react';
import { HelpCircle, CheckCircle2, XCircle, Clock, Trophy, Play, AlertCircle, Search, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { uid, insertAttempt, createNotification, type QuizAttempt } from '../lib/db';

function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function formatDeadline(ms: number): string {
  return new Date(ms).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

const STORAGE_KEY = (studentId: string, quizId: string) => `chemlab_quiz_${studentId}_${quizId}`;

interface StoredQuiz {
  answers: Record<string, string>;
  startedAt: number;
  durationSeconds: number;
}

function loadStored(studentId: string, quizId: string): StoredQuiz | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY(studentId, quizId));
    if (!raw) return null;
    return JSON.parse(raw) as StoredQuiz;
  } catch { return null; }
}

function saveStored(studentId: string, quizId: string, data: StoredQuiz) {
  try { localStorage.setItem(STORAGE_KEY(studentId, quizId), JSON.stringify(data)); } catch {}
}

function clearStored(studentId: string, quizId: string) {
  try { localStorage.removeItem(STORAGE_KEY(studentId, quizId)); } catch {}
}

interface Props {
  onQuizStateChange?: (inProgress: boolean) => void;
}

export default function StudentQuiz({ onQuizStateChange }: Props) {
  const { db, user, refresh } = useAuth();
  const toast = useToast();

  const myQuizIds = new Set(db.quizAssignments.filter(a => a.studentId === user?.studentId).map(a => a.quizId));
  const now = Date.now();
  const myQuizzes = db.quizzes.filter(q => myQuizIds.has(q.id) && (!q.availableFrom || now >= q.availableFrom));

  const [search, setSearch] = useState('');
  const [selectedQuizId, setSelectedQuizId] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [marksObtained, setMarksObtained] = useState(0);
  const [marksTotal, setMarksTotal] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [autoSubmittedOnLoad, setAutoSubmittedOnLoad] = useState(false);
  const [resumedOnLoad, setResumedOnLoad] = useState(false);
  const [viewingResult, setViewingResult] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const answersRef = useRef<Record<string, string>>({});
  answersRef.current = answers;
  const selectedQuiz = myQuizzes.find(q => q.id === selectedQuizId) ?? null;
  const existingAttempt = selectedQuiz ? db.attempts.find(a => a.quizId === selectedQuiz.id && a.studentId === user?.studentId) : null;

  const doSubmit = useCallback(async (auto = false, quiz = selectedQuiz, currentAnswers = answersRef.current) => {
    if (!quiz || !user?.studentId) return;
    const correct = quiz.questions.filter(q => currentAnswers[q.id] === q.correctOptionId).length;
    const mpq = quiz.marksPerQuestion ?? 1;
    const totalMarks = quiz.questions.length * mpq;
    const obtained = correct * mpq;
    setSubmitting(true);
    setStarted(false);
    if (timerRef.current) clearInterval(timerRef.current);
    clearStored(user.studentId, quiz.id);
    const attempt: QuizAttempt = {
      id: uid('att'), teacherId: user.teacherId, quizId: quiz.id,
      studentId: user.studentId, rollNumber: user.rollNumber!, studentName: user.studentName!,
      score: correct, total: quiz.questions.length, takenAt: Date.now(),
      marksObtained: obtained, marksTotal: totalMarks,
      answers: currentAnswers,
    };
    await insertAttempt(attempt);
    await createNotification(user.teacherId, 'teacher', user.teacherId, 'student', user.studentId, user.studentName ?? 'Student', 'submission', `Quiz submitted: ${quiz.title}`, `By ${user.studentName} · Scored ${obtained}/${totalMarks}`);
    await refresh();
    setSelectedQuizId(null);
    setAnswers({});
    setMarksObtained(0);
    setMarksTotal(0);
    setTimeLeft(0);
    setSubmitted(false);
    setAutoSubmittedOnLoad(false);
    setSubmitting(false);
    if (auto) {
      toast.push('info', `Time's up! Quiz auto-submitted. You scored ${obtained}/${totalMarks}. Tap the eye icon to review.`);
    } else {
      toast.push('success', `Quiz submitted! You scored ${obtained}/${totalMarks}. Tap the eye icon to review your answers.`);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedQuiz, user?.studentId, user?.teacherId, user?.rollNumber, user?.studentName]);

  // Notify parent of quiz state
  useEffect(() => {
    onQuizStateChange?.(started && !submitted);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, submitted]);

  // Timer
  useEffect(() => {
    if (!started || submitted || timeLeft <= 0) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          doSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, submitted]);

  // Persist answers + startedAt to localStorage while quiz is running
  // We store startedAt once on start, and keep updating answers as they change
  const startedAtRef = useRef<number>(0);
  useEffect(() => {
    if (started && !submitted && selectedQuiz && user?.studentId) {
      saveStored(user.studentId, selectedQuiz.id, {
        answers,
        startedAt: startedAtRef.current,
        durationSeconds: (selectedQuiz.durationMinutes ?? 0) * 60,
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, started, submitted, selectedQuizId]);

  // Lock copy/paste while a quiz is on screen
  const quizLocked = !!selectedQuizId && !submitting && (started || viewingResult);
  useEffect(() => {
    if (!quizLocked) return;
    const prevent = (e: Event) => e.preventDefault();
    const preventKeys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'a', 'p', 's', 'u'].includes(e.key.toLowerCase())) e.preventDefault();
    };
    ['copy', 'cut', 'paste', 'contextmenu', 'dragstart', 'selectstart'].forEach(ev => document.addEventListener(ev, prevent));
    const preventPrintKeys = (e: KeyboardEvent) => {
      // PrintScreen / Snipping Tool shortcuts: clear the clipboard right after
      if (e.key === 'PrintScreen' || (e.shiftKey && (e.metaKey || e.ctrlKey) && ['3', '4', '5', '6'].includes(e.key))) {
        try {
          navigator.clipboard.writeText('Quiz content is protected.').catch(() => {});
        } catch {}
      }
      if (e.key === 'PrintScreen' || e.key === 'F13') e.preventDefault();
    };
    document.addEventListener('keyup', preventPrintKeys, true);
    document.addEventListener('keydown', preventKeys, true);
    const style = document.createElement('style');
    style.textContent = [
      '.quiz-locked, .quiz-locked * { -webkit-user-select: none !important; user-select: none !important; -webkit-touch-callout: none !important; }',
      '@media print { body * { visibility: hidden !important; } }',
    ].join('\n');
    document.head.appendChild(style);
    return () => {
      ['copy', 'cut', 'paste', 'contextmenu', 'dragstart', 'selectstart'].forEach(ev => document.removeEventListener(ev, prevent));
      document.removeEventListener('keyup', preventPrintKeys, true);
      document.removeEventListener('keydown', preventKeys, true);
      style.remove();
    };
  }, [quizLocked]);

  // Hide quiz content while the tab/app is not visible — blocks screen
  // sharing and snipping, and signals that leaving the quiz is noticed
  const [tabHidden, setTabHidden] = useState(false);
  useEffect(() => {
    if (!quizLocked) { setTabHidden(false); return; }
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [quizLocked]);

  // beforeunload warning
  useEffect(() => {
    if (!started || submitted) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [started, submitted]);

  // On mount: check if there's a stored in-progress quiz for this student
  useEffect(() => {
    if (!user?.studentId || !myQuizzes.length) return;
    for (const q of myQuizzes) {
      const stored = loadStored(user.studentId, q.id);
      if (!stored) continue;
      // Check if already attempted in DB — if so, clear stale storage
      const alreadyAttempted = db.attempts.find(a => a.quizId === q.id && a.studentId === user.studentId);
      if (alreadyAttempted) {
        clearStored(user.studentId, q.id);
        continue;
      }
      // Found an in-progress quiz — calculate remaining time
      const elapsed = Math.floor((Date.now() - stored.startedAt) / 1000);
      const remaining = stored.durationSeconds - elapsed;

      if (remaining <= 0) {
        // Time already expired while away — auto-submit with saved answers
        setSelectedQuizId(q.id);
        setAnswers(stored.answers);
        setAutoSubmittedOnLoad(true);
        doSubmit(true, q, stored.answers);
      } else {
        // Time remaining — resume the quiz with the remaining countdown
        setSelectedQuizId(q.id);
        setAnswers(stored.answers);
        startedAtRef.current = stored.startedAt;
        setTimeLeft(remaining);
        setStarted(true);
        setResumedOnLoad(true);
        toast.push('info', `Resuming "${q.title}" — ${formatTime(remaining)} remaining. The timer never paused.`);
      }
      return;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startQuiz = () => {
    if (!selectedQuiz) return;
    const now = Date.now();
    startedAtRef.current = now;
    setStarted(true);
    setSubmitted(false);
    setAnswers({});
    if (selectedQuiz.durationMinutes) {
      setTimeLeft(selectedQuiz.durationMinutes * 60);
    }
  };

  const reset = () => {
    setSelectedQuizId(null);
    setStarted(false);
    setSubmitted(false);
    setAnswers({});
    setMarksObtained(0);
    setMarksTotal(0);
    setTimeLeft(0);
    setAutoSubmittedOnLoad(false);
    setResumedOnLoad(false);
    setViewingResult(false);
  };

  const viewResult = (quizId: string) => {
    const q = myQuizzes.find(x => x.id === quizId);
    const att = db.attempts.find(a => a.quizId === quizId && a.studentId === user?.studentId);
    if (!q || !att) return;
    setSelectedQuizId(quizId);
    setAnswers(att.answers ?? {});
    setMarksObtained(att.marksObtained ?? att.score);
    setMarksTotal(att.marksTotal ?? att.total);
    setViewingResult(true);
  };

  if (myQuizzes.length === 0) {
    return (
      <div className="card text-center py-14 animate-fade-in">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--surface-2)' }}>
          <HelpCircle size={30} className="text-muted" />
        </div>
        <p className="font-display font-semibold text-main text-lg">No quizzes assigned</p>
        <p className="text-sm text-muted mt-1">Your teacher hasn't assigned you any quizzes yet. Check back later!</p>
      </div>
    );
  }

  // While submitting — render nothing to avoid flashing the start screen
  if (submitting) return null;

  // Auto-submitted on load — redirect to quiz list (no result screen)
  if (autoSubmittedOnLoad && submitting) return null;

  // Quiz list (not started)
  if (!selectedQuizId) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="card">
          <h3 className="font-display font-semibold text-main text-lg mb-4">Your Quizzes</h3>
          {myQuizzes.length > 0 && (
            <div className="relative mb-4">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input className="input pl-9" placeholder="Search by title or chapter…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          )}
          <div className="space-y-3">
            {myQuizzes.filter(q => !search || q.title.toLowerCase().includes(search.toLowerCase()) || String(q.chapterNumber).toLowerCase().includes(search.toLowerCase())).map(q => {
              const attempt = db.attempts.find(a => a.quizId === q.id && a.studentId === user?.studentId);
              const isExpired = q.deadline ? Date.now() > q.deadline : false;
              const stored = user?.studentId ? loadStored(user.studentId, q.id) : null;
              const inProgress = !!stored && !attempt;
              const remainingLabel = inProgress && stored
                ? (() => {
                    const elapsed = Math.floor((Date.now() - stored.startedAt) / 1000);
                    const rem = stored.durationSeconds - elapsed;
                    return rem > 0 ? formatTime(rem) : '0:00';
                  })()
                : '';
              return (
                <div key={q.id} className="flex items-center gap-3 p-4 rounded-xl" style={{ background: 'var(--surface-2)' }}>
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(14,165,233,0.12)' }}>
                    <HelpCircle size={20} className="text-sky-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-main truncate">{q.title}</p>
                    <p className="text-xs text-muted flex items-center gap-2 mt-0.5 flex-wrap">
                      <span>Ch {q.chapterNumber} · {q.questions.length} Qs · {q.marksPerQuestion ?? 1} marks each</span>
                      {q.durationMinutes && <span className="inline-flex items-center gap-0.5"><Clock size={10} /> {q.durationMinutes} min</span>}
                      {q.deadline && <span className={isExpired ? 'text-rose-500' : 'text-amber-500'}>· {formatDeadline(q.deadline)}</span>}
                    </p>
                  </div>
                  {attempt ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <Trophy size={16} className="text-amber-500" />
                      <span className="text-sm font-bold text-main">{attempt.marksObtained ?? attempt.score}<span className="text-muted text-xs font-normal">/{attempt.marksTotal ?? attempt.total}</span></span>
                      <button onClick={() => viewResult(q.id)} className="p-2 rounded-lg transition-colors hover:bg-[var(--surface-2)] text-muted hover:text-main shrink-0" title="View answers">
                        <Eye size={16} />
                      </button>
                    </div>
                  ) : isExpired ? (
                    <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-rose-500/15 text-rose-500 shrink-0">Expired</span>
                  ) : inProgress ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-500">
                        <Clock size={11} /> {remainingLabel}
                      </span>
                      <button onClick={() => { setSelectedQuizId(q.id); setStarted(false); }} className="btn-primary shrink-0">
                        <Play size={14} /> Resume
                      </button>
                    </div>
                  ) : (
                    <button onClick={() => { setSelectedQuizId(q.id); setStarted(false); }} className="btn-primary shrink-0">
                      <Play size={14} /> Start
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Viewing result of a completed quiz
  if (viewingResult && selectedQuiz) {
    const pct = marksTotal ? Math.round((marksObtained / marksTotal) * 100) : 0;
    return (
      <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
        <div className="card text-center" style={{ background: pct >= 75 ? 'rgba(16,185,129,0.1)' : pct >= 50 ? 'rgba(245,158,11,0.1)' : 'rgba(225,29,72,0.1)' }}>
          <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-3 ${pct >= 75 ? 'bg-emerald-500/20' : pct >= 50 ? 'bg-amber-500/20' : 'bg-rose-500/20'}`}>
            <Trophy size={36} className={pct >= 75 ? 'text-emerald-500' : pct >= 50 ? 'text-amber-500' : 'text-rose-500'} />
          </div>
          <p className="font-display font-bold text-3xl text-main">{marksObtained}/{marksTotal}</p>
          <p className="text-sm text-muted mt-1">{selectedQuiz.title}</p>
          <p className="text-sm text-muted mt-1">{pct >= 75 ? 'Excellent work!' : pct >= 50 ? 'Good effort — keep practicing.' : 'Review the chapter and try the next quiz.'}</p>
        </div>
        {selectedQuiz.questions.map((q, qi) => {
          const chosen = answers[q.id];
          const isCorrect = chosen === q.correctOptionId;
          return (
            <div key={q.id} className="card">
              <div className="flex items-start gap-3 mb-4">
                <span className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ background: '#0798dc' }}>{qi + 1}</span>
                <p className="text-sm font-semibold text-main pt-1">{q.question}</p>
                {isCorrect ? <CheckCircle2 size={20} style={{ color: '#0798dc' }} className="shrink-0" /> : <XCircle size={20} className="text-rose-500 shrink-0" />}
              </div>
              <div className="grid sm:grid-cols-2 gap-2 ml-11">
                {q.options.map(o => {
                  const correct = o.id === q.correctOptionId;
                  const wrongPick = chosen === o.id && o.id !== q.correctOptionId;
                  return (
                    <div key={o.id} className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 border text-sm ${correct ? '' : wrongPick ? 'border-rose-500 bg-rose-500/10 text-rose-500' : 'border-[var(--border)] text-muted'}`} style={correct ? { borderColor: '#0798dc', background: 'rgba(7,152,220,0.1)', color: '#0798dc' } : {}}>
                      <span className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold border shrink-0" style={{ borderColor: 'var(--border)' }}>{o.id.toUpperCase()}</span>
                      <span className="font-medium">{o.text}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
        <button onClick={reset} className="btn-ghost w-full">Back to Quizzes</button>
      </div>
    );
  }

  // Already attempted (prevent restart)
  if (existingAttempt && !submitted && !viewingResult) {
    return (
      <div className="card text-center py-12 animate-fade-in max-w-lg mx-auto">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(16,185,129,0.12)' }}>
          <CheckCircle2 size={30} className="text-emerald-500" />
        </div>
        <p className="font-display font-semibold text-main text-lg">Quiz Already Completed</p>
        <p className="text-sm text-muted mt-1">You took "{selectedQuiz?.title}". You cannot retake this quiz.</p>
        <div className="inline-flex items-center gap-2 mt-5 px-5 py-3 rounded-xl" style={{ background: 'var(--surface-2)' }}>
          <Trophy size={20} className="text-amber-500" />
          <span className="font-display font-bold text-2xl text-main">{existingAttempt.marksObtained ?? existingAttempt.score}<span className="text-muted text-base font-medium">/{existingAttempt.marksTotal ?? existingAttempt.total}</span></span>
        </div>
        <button onClick={reset} className="btn-ghost mt-5">Back to Quizzes</button>
      </div>
    );
  }

  // Start screen
  if (selectedQuiz && !started) {
    const isExpired = selectedQuiz.deadline ? Date.now() > selectedQuiz.deadline : false;
    if (isExpired) {
      return (
        <div className="card text-center py-12 animate-fade-in max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(225,29,72,0.12)' }}>
            <AlertCircle size={30} className="text-rose-500" />
          </div>
          <p className="font-display font-semibold text-main text-lg">Quiz Expired</p>
          <p className="text-sm text-muted mt-1">The deadline for "{selectedQuiz.title}" has passed.</p>
          <button onClick={reset} className="btn-ghost mt-5">Back to Quizzes</button>
        </div>
      );
    }
    // If there's a stored in-progress quiz, resume it immediately
    const stored = user?.studentId ? loadStored(user.studentId, selectedQuiz.id) : null;
    if (stored) {
      const elapsed = Math.floor((Date.now() - stored.startedAt) / 1000);
      const remaining = stored.durationSeconds - elapsed;
      if (remaining <= 0) {
        // Time expired — auto-submit with saved answers
        setAutoSubmittedOnLoad(true);
        setAnswers(stored.answers);
        doSubmit(true, selectedQuiz, stored.answers);
        return null;
      }
      // Resume the quiz with remaining time
      startedAtRef.current = stored.startedAt;
      setAnswers(stored.answers);
      setTimeLeft(remaining);
      setStarted(true);
      toast.push('info', `Resuming "${selectedQuiz.title}" — ${formatTime(remaining)} remaining. The timer never paused.`);
      return null;
    }
    return (
      <div className="card text-center py-12 animate-fade-in max-w-lg mx-auto">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(14,165,233,0.12)' }}>
          <HelpCircle size={30} className="text-sky-500" />
        </div>
        <p className="font-display font-semibold text-main text-lg">{selectedQuiz.title}</p>
        <p className="text-sm text-muted mt-2">Chapter {selectedQuiz.chapterNumber} · {selectedQuiz.questions.length} questions · {selectedQuiz.marksPerQuestion ?? 1} marks each</p>
        {selectedQuiz.durationMinutes && (
          <div className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-xl bg-amber-500/15 text-amber-500">
            <Clock size={18} /> {selectedQuiz.durationMinutes} minutes
          </div>
        )}
        <p className="text-xs text-muted mt-4 max-w-sm mx-auto">
          {selectedQuiz.durationMinutes
            ? `Once you start, you'll have ${selectedQuiz.durationMinutes} minutes. The timer keeps running even if you close the site or your PC. If time runs out, the quiz auto-submits. You cannot retake it.`
            : 'Answer all questions and submit when ready. If you close the quiz, it auto-submits. You cannot retake it.'}
        </p>
        <div className="flex gap-3 justify-center mt-6">
          <button onClick={reset} className="btn-ghost">Cancel</button>
          <button onClick={startQuiz} className="btn-primary"><Play size={16} /> Start Quiz</button>
        </div>
      </div>
    );
  }

  // Result screen
  if (submitted) {
    const pct = marksTotal ? Math.round((marksObtained / marksTotal) * 100) : 0;
    return (
      <div className="relative space-y-6 animate-fade-in max-w-3xl mx-auto quiz-locked">
        {tabHidden && (
          <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center text-center px-6" style={{ background: 'var(--bg, #0f172a)' }}>
            <EyeOff size={44} className="text-muted mb-4" />
            <p className="font-display font-semibold text-main text-xl">Result hidden while you're away</p>
            <p className="text-sm text-muted mt-2">Come back to this tab to view it.</p>
          </div>
        )}
        <div className="card text-center" style={{ background: pct >= 75 ? 'rgba(16,185,129,0.1)' : pct >= 50 ? 'rgba(245,158,11,0.1)' : 'rgba(225,29,72,0.1)' }}>
          <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-3 ${pct >= 75 ? 'bg-emerald-500/20' : pct >= 50 ? 'bg-amber-500/20' : 'bg-rose-500/20'}`}>
            <Trophy size={36} className={pct >= 75 ? 'text-emerald-500' : pct >= 50 ? 'text-amber-500' : 'text-rose-500'} />
          </div>
          <p className="font-display font-bold text-3xl text-main">{marksObtained}/{marksTotal}</p>
          <p className="text-sm text-muted mt-1">{pct >= 75 ? 'Excellent work!' : pct >= 50 ? 'Good effort — keep practicing.' : 'Review the chapter and try the next quiz.'}</p>
        </div>
        {selectedQuiz?.questions.map((q, qi) => {
          const chosen = answers[q.id];
          const isCorrect = chosen === q.correctOptionId;
          return (
            <div key={q.id} className="card">
              <div className="flex items-start gap-3 mb-4">
                <span className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ background: '#0798dc' }}>{qi + 1}</span>
                <p className="text-sm font-semibold text-main pt-1">{q.question}</p>
                {isCorrect ? <CheckCircle2 size={20} style={{ color: '#0798dc' }} className="shrink-0" /> : <XCircle size={20} className="text-rose-500 shrink-0" />}
              </div>
              <div className="grid sm:grid-cols-2 gap-2 ml-11">
                {q.options.map(o => {
                  const correct = o.id === q.correctOptionId;
                  const wrongPick = chosen === o.id && o.id !== q.correctOptionId;
                  return (
                    <div key={o.id} className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 border text-sm ${correct ? '' : wrongPick ? 'border-rose-500 bg-rose-500/10 text-rose-500' : 'border-[var(--border)] text-muted'}`} style={correct ? { borderColor: '#0798dc', background: 'rgba(7,152,220,0.1)', color: '#0798dc' } : {}}>
                      <span className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold border shrink-0" style={{ borderColor: 'var(--border)' }}>{o.id.toUpperCase()}</span>
                      <span className="font-medium">{o.text}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
        <button onClick={reset} className="btn-ghost w-full">Back to Quizzes</button>
      </div>
    );
  }

  // Quiz in progress
  const allAnswered = selectedQuiz!.questions.every(q => answers[q.id]);
  return (
    <div className="relative space-y-6 animate-fade-in max-w-3xl mx-auto quiz-locked">
      {tabHidden && (
        <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center text-center px-6" style={{ background: 'var(--bg, #0f172a)' }}>
          <EyeOff size={44} className="text-muted mb-4" />
          <p className="font-display font-semibold text-main text-xl">Quiz paused — screen hidden</p>
          <p className="text-sm text-muted mt-2 max-w-sm">Come back to this tab to continue. Screenshots and screen sharing can't capture the questions.</p>
        </div>
      )}
      <div className="card">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: 'rgba(14,165,233,0.12)' }}>
              <HelpCircle size={24} className="text-sky-500" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-main text-lg">{selectedQuiz!.title}</h3>
              <p className="text-xs text-muted">Chapter {selectedQuiz!.chapterNumber} · {selectedQuiz!.questions.length} questions · {selectedQuiz!.marksPerQuestion ?? 1} marks each</p>
            </div>
          </div>
          {selectedQuiz!.durationMinutes && (
            <span className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold ${timeLeft < 60 ? 'bg-rose-500/15 text-rose-500' : 'bg-amber-500/15 text-amber-500'}`}>
              <Clock size={16} /> {formatTime(timeLeft)}
            </span>
          )}
        </div>
      </div>

      {selectedQuiz!.questions.map((q, qi) => {
        const chosen = answers[q.id];
        return (
          <div key={q.id} className="card">
            <div className="flex items-start gap-3 mb-4">
              <span className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold shrink-0" style={{ background: '#0798dc' }}>{qi + 1}</span>
              <p className="text-sm font-semibold text-main pt-1">{q.question}</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-2 ml-11">
              {q.options.map(o => {
                const selected = chosen === o.id;
                return (
                  <button
                    key={o.id}
                    onClick={() => setAnswers(prev => ({ ...prev, [q.id]: o.id }))}
                    className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 border text-sm text-left transition-all ${selected ? 'text-main' : 'border-[var(--border)] text-muted hover:border-[var(--accent)]'}`}
                    style={selected ? { borderColor: 'var(--accent)', background: 'var(--accent-soft)' } : {}}
                  >
                    <span className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold border shrink-0" style={{ borderColor: 'var(--border)' }}>{o.id.toUpperCase()}</span>
                    <span className="font-medium">{o.text}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      <button onClick={() => doSubmit(false)} disabled={!allAnswered} className="btn-primary w-full disabled:opacity-50">
        <CheckCircle2 size={16} /> Submit Quiz
      </button>
    </div>
  );
}
