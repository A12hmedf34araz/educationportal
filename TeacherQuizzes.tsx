import { useState } from 'react';
import { Plus, Trash2, HelpCircle, Save, X, Calendar, Clock, Users, Trophy, ChevronDown, ChevronRight, RotateCcw, Eye, CheckCircle2, XCircle, Search, CheckCheck, CalendarClock, ClipboardPaste, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { uid, todayString, insertQuiz, deleteQuiz, updateQuiz, assignQuiz, unassignQuiz, deleteAttemptById, createNotification, type DailyQuiz, type QuizQuestion, type QuizAttempt } from '../lib/db';
import Avatar from '../components/Avatar';

function blankQuestion(): QuizQuestion {
  return {
    id: uid('qq'),
    question: '',
    options: [
      { id: 'a', text: '' }, { id: 'b', text: '' },
      { id: 'c', text: '' }, { id: 'd', text: '' },
    ],
    correctOptionId: 'a',
  };
}

const OPTION_SPLIT_RE = /(?:^|\s)\(?([a-dA-D])[\)\.:]\s+/g;
const OPTION_LINE_RE = /^\(?([a-dA-D])[\)\.:]\s*/;
const ANSWER_LINE_RE = /^(?:answer|correct(?:\s*answer)?|ans)\s*[:\-–]?\s*\(?([a-dA-D])\)?/i;

function cleanLine(l: string): string {
  return l.replace(/^[#>\-*•\s]+/, '').replace(/\*\*/g, '').replace(/^\d+[\)\.:]?\s+(?=[A-Za-z(])/, '').trim();
}

function looksLikeMCQ(text: string): boolean {
  const matches = text.match(OPTION_SPLIT_RE);
  return !!matches && matches.length >= 3;
}

// Parse pasted text (one or many MCQs) into questions.
function parseMCQs(raw: string): QuizQuestion[] {
  const lines = raw.split(/\r?\n/).map(cleanLine).filter(Boolean);
  const out: QuizQuestion[] = [];
  let cur: { question: string; options: string[]; answer?: string } | null = null;

  const flush = () => {
    if (!cur) return;
    const texts = cur.options;
    if (cur.question && texts.length >= 2) {
      const ids = ['a', 'b', 'c', 'd'];
      const correctIdx = cur.answer ? ids.indexOf(cur.answer.toLowerCase()) : -1;
      out.push({
        id: uid('qq'),
        question: cur.question,
        options: ids.map((id, i) => ({ id, text: texts[i] ?? '' })),
        correctOptionId: correctIdx >= 0 && correctIdx < ids.length ? ids[correctIdx] : 'a',
      });
    }
    cur = null;
  };

  const startQuestion = (text: string) => {
    flush();
    cur = { question: text, options: [] };
  };

  for (const line of lines) {
    if (!line) continue;
    const ansMatch = line.match(ANSWER_LINE_RE);
    if (ansMatch && cur) { cur.answer = ansMatch[1]; continue; }
    const optMatch = line.match(OPTION_LINE_RE);
    if (optMatch && cur) { cur.options.push(line.replace(OPTION_LINE_RE, '').trim()); continue; }
    if (looksLikeMCQ(line)) {
      const parts = line.split(OPTION_SPLIT_RE);
      const head = (parts[0] || '').trim();
      const opts: string[] = [];
      for (let i = 1; i < parts.length; i += 2) if (parts[i + 1] !== undefined) opts.push(parts[i + 1].trim());
      const inlineAns = head.match(/\b(?:ans|answer)\s*[:\-–]\s*\(?([a-dA-D])\)?\s*$/i);
      startQuestion(inlineAns ? head.slice(0, inlineAns.index).trim() : head);
      if (inlineAns) cur!.answer = inlineAns[1];
      cur!.options = opts;
      flush();
      continue;
    }
    if (/^(?:q(?:uestion)?)?\s*\d+\s*[\)\.:]/i.test(line)) {
      startQuestion(line.replace(/^q(?:uestion)?\s*\d+\s*[\)\.:]\s*/i, ''));
    } else if (cur && cur.options.length === 0) {
      cur.question += (cur.question ? ' ' : '') + line;
    } else {
      startQuestion(line);
    }
  }
  flush();
  return out;
}

function parseAnswerKey(raw: string): Array<{ questionNumber: number; optionId: string }> {
  const pairs: Array<{ questionNumber: number; optionId: string }> = [];
  const explicit = /(?:^|[,;\n/|])\s*(?:q(?:uestion)?\s*)?(\d{1,3})\s*(?:[\)\.:\-–=]\s*|\s+)([a-dA-D])\b/gi;
  for (const match of raw.matchAll(explicit)) pairs.push({ questionNumber: Number(match[1]), optionId: match[2].toLowerCase() });
  if (pairs.length) return pairs;

  const plainTokens = raw
    .replace(/(?:answer\s*key|answers?)\s*[:\-]?/gi, '')
    .split(/[,;\s/|]+/)
    .map(token => token.replace(/^[\(\[\{]+|[\)\]\}\.:]+$/g, '').toLowerCase())
    .filter(token => /^[a-d]$/.test(token));
  return plainTokens.map((optionId, index) => ({ questionNumber: index + 1, optionId }));
}

function formatDeadline(ms: number): string {
  return new Date(ms).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function TeacherQuizzes() {
  const { db, user, refresh } = useAuth();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [chapter, setChapter] = useState('');
  const [date, setDate] = useState(todayString());
  const [questions, setQuestions] = useState<QuizQuestion[]>([blankQuestion()]);
  const [marksPerQ, setMarksPerQ] = useState('1');
  const [duration, setDuration] = useState('');
  const [deadline, setDeadline] = useState('');
  const [availableFrom, setAvailableFrom] = useState('');
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [expandedQuiz, setExpandedQuiz] = useState<string | null>(null);
  const [reassignQuiz, setReassignQuiz] = useState<DailyQuiz | null>(null);
  const [reDeadline, setReDeadline] = useState('');
  const [reDuration, setReDuration] = useState('');
  const [reAvailableFrom, setReAvailableFrom] = useState('');
  const [reStudents, setReStudents] = useState<Set<string>>(new Set());
  const [reassigning, setReassigning] = useState(false);
  const [reviewAttempt, setReviewAttempt] = useState<QuizAttempt | null>(null);
  const [search, setSearch] = useState('');
  const [quizSearch, setQuizSearch] = useState('');

  const updateQ = (qid: string, patch: Partial<QuizQuestion>) =>
    setQuestions(prev => prev.map(q => q.id === qid ? { ...q, ...patch } : q));

  const updateOption = (qid: string, oid: string, text: string) =>
    setQuestions(prev => prev.map(q => q.id === qid ? { ...q, options: q.options.map(o => o.id === oid ? { ...o, text } : o) } : q));

  const addQuestion = () => setQuestions(prev => [...prev, blankQuestion()]);

  const applyParsed = (parsed: QuizQuestion[], atIndex: number) => {
    setQuestions(prev => {
      const next = [...prev];
      const replaceCount = Math.min(parsed.length, Math.max(next.length - atIndex, 0));
      next.splice(atIndex, replaceCount, ...parsed);
      return next;
    });
  };

  const handleQuestionPaste = (_qid: string, index: number, text: string) => {
    if (!looksLikeMCQ(text)) return;
    const parsed = parseMCQs(text);
    if (!parsed.length) return;
    applyParsed(parsed, index);
    toast.push('success', parsed.length > 1
      ? parsed.length + ' questions added from your paste. Check the correct answers.'
      : 'Question filled from your paste. Check the correct answer.');
  };

  const [bulkText, setBulkText] = useState('');
  const [answerKey, setAnswerKey] = useState('');

  const applyAnswerKey = () => {
    const pairs = parseAnswerKey(answerKey);
    if (!pairs.length) { toast.push('error', 'Could not read the answer key. Use 1-b, 2-c or simply b, c.'); return; }
    const answersByQuestion = new Map(pairs.map(pair => [pair.questionNumber, pair.optionId]));
    const applicable = questions.filter((q, index) => {
      const optionId = answersByQuestion.get(index + 1);
      return !!optionId && q.options.some(option => option.id === optionId);
    });
    if (!applicable.length) { toast.push('error', 'No answers matched the questions. Check the question numbers and answer letters.'); return; }
    setQuestions(prev => prev.map((q, index) => {
      const optionId = answersByQuestion.get(index + 1);
      return optionId && q.options.some(option => option.id === optionId) ? { ...q, correctOptionId: optionId } : q;
    }));
    toast.push('success', applicable.length + ' correct answer' + (applicable.length === 1 ? '' : 's') + ' selected automatically.');
  };
  const pasteBulk = () => {
    const parsed = parseMCQs(bulkText);
    if (!parsed.length) { toast.push('error', 'Could not find any MCQs in the pasted text.'); return; }
    const firstBlank = questions.findIndex(q => !q.question.trim());
    applyParsed(parsed, firstBlank === -1 ? questions.length : firstBlank);
    setBulkText('');
    toast.push('success', parsed.length + ' question' + (parsed.length === 1 ? '' : 's') + ' added. Check the correct answers.');
  };
  const removeQuestion = (qid: string) => setQuestions(prev => prev.length > 1 ? prev.filter(q => q.id !== qid) : prev);

  const toggleStudent = (sid: string) => {
    setSelectedStudents(prev => { const n = new Set(prev); n.has(sid) ? n.delete(sid) : n.add(sid); return n; });
  };

  const publish = async () => {
    if (!title.trim()) { toast.push('error', 'Quiz title is required.'); return; }
    if (!chapter.trim()) { toast.push('error', 'Enter at least one chapter number.'); return; }
    if (!date) { toast.push('error', 'Pick a date for the quiz.'); return; }
    if (selectedStudents.size === 0) { toast.push('error', 'Select at least one student to assign this quiz.'); return; }
    for (const q of questions) {
      if (!q.question.trim()) { toast.push('error', 'Every question must have text.'); return; }
      if (q.options.some(o => !o.text.trim())) { toast.push('error', 'All four options must be filled.'); return; }
    }
    const mpq = Number(marksPerQ);
    if (isNaN(mpq) || mpq <= 0) { toast.push('error', 'Marks per question must be greater than 0.'); return; }

    setSaving(true);
    const dur = duration.trim() ? Number(duration) : null;
    const dl = deadline ? new Date(deadline).getTime() : null;
    const af = availableFrom ? new Date(availableFrom).getTime() : null;

    const quiz: DailyQuiz = {
      id: uid('q'), teacherId: user!.teacherId, title: title.trim(), chapterNumber: chapter.trim(),
      date, questions, createdAt: Date.now(),
      marksPerQuestion: mpq,
      durationMinutes: dur && !isNaN(dur) ? dur : null,
      deadline: dl, availableFrom: af,
    };
    try {
      await insertQuiz(quiz);
      await assignQuiz(quiz.id, [...selectedStudents], user!.teacherId);
      await Promise.all([...selectedStudents].map(sid =>
        createNotification(user!.teacherId, 'student', sid, 'teacher', user!.teacherId, user!.teacherName, 'quiz', `${db.students.find(s => s.id === sid)?.name ?? 'Student'}, new quiz: ${quiz.title}`, `${quiz.questions.length} questions · Chapter ${quiz.chapterNumber}`),
      ));
      await refresh();
      setTitle(''); setChapter(''); setDate(todayString()); setQuestions([blankQuestion()]);
      setBulkText(''); setAnswerKey('');
      setMarksPerQ('1'); setDuration(''); setDeadline(''); setAvailableFrom(''); setSelectedStudents(new Set());
      toast.push('success', `Quiz "${quiz.title}" assigned to ${selectedStudents.size} student${selectedStudents.size === 1 ? '' : 's'}.`);
    } catch {
      toast.push('error', 'Failed to assign quiz. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const removeQuiz = async (q: DailyQuiz) => {
    try {
      await unassignQuiz(q.id);
      await deleteQuiz(q.id);
      await refresh();
      toast.push('success', 'Quiz deleted.');
    } catch {
      toast.push('error', 'Failed to delete quiz.');
    }
  };

  const openReassign = (q: DailyQuiz) => {
    setReassignQuiz(q);
    setReDeadline(q.deadline ? new Date(q.deadline).toISOString().slice(0, 16) : '');
    setReDuration(q.durationMinutes?.toString() ?? '');
    setReAvailableFrom(q.availableFrom ? new Date(q.availableFrom).toISOString().slice(0, 16) : '');
    const assignedIds = db.quizAssignments.filter(a => a.quizId === q.id).map(a => a.studentId);
    setReStudents(new Set(assignedIds));
  };

  const toggleReStudent = (sid: string) => {
    setReStudents(prev => { const n = new Set(prev); n.has(sid) ? n.delete(sid) : n.add(sid); return n; });
  };

  const doReassign = async () => {
    if (!reassignQuiz) return;
    if (reStudents.size === 0) { toast.push('error', 'Select at least one student.'); return; }
    setReassigning(true);
    const dl = reDeadline ? new Date(reDeadline).getTime() : null;
    const dur = reDuration.trim() ? Number(reDuration) : null;
    const af = reAvailableFrom ? new Date(reAvailableFrom).getTime() : null;
    const updated: DailyQuiz = {
      ...reassignQuiz,
      durationMinutes: dur && !isNaN(dur) ? dur : null,
      deadline: dl, availableFrom: af,
    };
    try {
      await updateQuiz(updated);
      await unassignQuiz(reassignQuiz.id);
      await assignQuiz(reassignQuiz.id, [...reStudents], user!.teacherId);
      await refresh();
      setReassignQuiz(null);
      toast.push('success', `Quiz "${reassignQuiz.title}" reassigned with new settings.`);
    } catch {
      toast.push('error', 'Failed to reassign quiz.');
    } finally {
      setReassigning(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Builder */}
      <div className="card">
        <div className="flex items-center gap-2 mb-5">
          <Plus size={20} className="accent-text" />
          <h3 className="font-display font-semibold text-main text-lg">Create Quiz</h3>
        </div>
        <div className="grid sm:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="label">Quiz Title</label>
            <input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="Daily Drill — …" />
          </div>
          <div>
            <label className="label">Chapters (comma-separated)</label>
            <input className="input" value={chapter} onChange={e => setChapter(e.target.value)} placeholder="e.g. 1,2,3,4" />
          </div>
          <div>
            <label className="label">Date</label>
            <input className="input" type="date" value={date} onChange={e => setDate(e.target.value)} />
          </div>
        </div>
        <div className="grid sm:grid-cols-3 gap-4 mb-5">
          <div>
            <label className="label">Marks per Question</label>
            <input className="input" type="number" min={0.5} step={0.5} value={marksPerQ} onChange={e => setMarksPerQ(e.target.value)} placeholder="e.g. 2.5" />
          </div>
          <div>
            <label className="label">Duration (minutes)</label>
            <input className="input" type="number" min={1} value={duration} onChange={e => setDuration(e.target.value)} placeholder="e.g. 10 (optional)" />
          </div>
          <div>
            <label className="label">Deadline (after which quiz closes)</label>
            <input className="input" type="datetime-local" value={deadline} onChange={e => setDeadline(e.target.value)} />
          </div>
        </div>
        <div className="grid sm:grid-cols-3 gap-4 mb-5">
          <div>
            <label className="label flex items-center gap-1.5"><CalendarClock size={13} /> Schedule (visible from)</label>
            <input className="input" type="datetime-local" value={availableFrom} onChange={e => setAvailableFrom(e.target.value)} />
            <p className="text-[11px] text-muted mt-1">Leave empty to show immediately.</p>
          </div>
        </div>

        {/* Student assignment */}
        <div className="mb-5">
          <label className="label flex items-center gap-2"><Users size={14} /> Assign to Students</label>
          {db.students.length === 0 ? (
            <p className="text-xs text-amber-500">No students added yet. Add students first.</p>
          ) : (
            <>
            <div className="flex items-center gap-2 mb-2">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input className="input pl-9 text-xs" placeholder="Search students…" value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <button
                type="button"
                onClick={() => {
                  const filtered = db.students.filter(s => !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.rollNumber.toLowerCase().includes(search.toLowerCase()));
                  const allSelected = filtered.every(s => selectedStudents.has(s.id));
                  setSelectedStudents(prev => {
                    const n = new Set(prev);
                    if (allSelected) filtered.forEach(s => n.delete(s.id));
                    else filtered.forEach(s => n.add(s.id));
                    return n;
                  });
                }}
                className="btn-ghost !py-2 !px-3 text-xs whitespace-nowrap shrink-0"
                title="Select all / Clear"
              >
                <CheckCheck size={14} /> Select All
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {db.students.filter(s => !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.rollNumber.toLowerCase().includes(search.toLowerCase())).map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleStudent(s.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${selectedStudents.has(s.id) ? 'text-white border-transparent' : 'text-muted border-[var(--border)] hover:border-lab-500'}`}
                  style={selectedStudents.has(s.id) ? { background: '#0d9488' } : {}}
                >
                  {s.name}
                </button>
              ))}
            </div>
            </>
          )}
        </div>

        {/* Bulk paste */}
        <details className="mb-5 rounded-xl border" style={{ borderColor: 'var(--border)' }}>
          <summary className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-main cursor-pointer select-none">
            <ClipboardPaste size={15} className="accent-text" /> Paste full MCQs at once (statement + options together)
          </summary>
          <div className="px-4 pb-4">
            <p className="text-xs text-muted mb-2">Copy MCQs from AI or anywhere and paste below — the statement goes in its own place and every option in its own box, all in one go. Works with one MCQ or many, for example:<br /><span className="opacity-70">What is H2O? a) Oxygen b) Water c) Salt d) Sugar — Answer: b</span></p>
            <textarea className="input min-h-[110px] font-mono text-xs" value={bulkText} onChange={e => setBulkText(e.target.value)} placeholder={"1. Which gas do plants absorb?\na) Oxygen\nb) Carbon dioxide\nc) Nitrogen\nd) Hydrogen\nAnswer: b"} />
            <div className="flex flex-wrap items-center gap-3 mt-3">
              <button type="button" onClick={pasteBulk} disabled={!bulkText.trim()} className="btn-primary disabled:opacity-50"><Sparkles size={15} /> Add all questions</button>
              <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                <input className="input !py-2 text-sm" value={answerKey} onChange={e => setAnswerKey(e.target.value)} placeholder="Answer key: 1-b, 2-c, 3-a…" />
                <button type="button" onClick={applyAnswerKey} disabled={!answerKey.trim()} className="btn-ghost !py-2 !px-3 whitespace-nowrap disabled:opacity-50"><CheckCheck size={15} /> Select correct</button>
              </div>
            </div>
            <p className="text-[11px] text-muted mt-2">Type or paste the answer key and press "Select correct" — the right option is ticked on every question automatically, and the quiz marks students on its own.</p>
          </div>
        </details>

        {/* Questions */}
        <div className="space-y-4">
          {questions.map((q, qi) => (
            <div key={q.id} className="rounded-xl p-4" style={{ background: 'var(--surface-2)' }}>
              <div className="flex items-start gap-3 mb-3">
                <span className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ background: '#0798dc' }}>{qi + 1}</span>
                <input className="input flex-1" value={q.question} onChange={e => updateQ(q.id, { question: e.target.value })} onPaste={e => { const t = e.clipboardData.getData('text'); handleQuestionPaste(q.id, qi, t); }} placeholder={`Question ${qi + 1} — or paste a full MCQ here`} />
                {questions.length > 1 && (
                  <button onClick={() => removeQuestion(q.id)} className="btn-ghost !px-2.5 !py-2 hover:!border-rose-500 hover:!text-rose-500 shrink-0"><X size={16} /></button>
                )}
              </div>
              <div className="grid sm:grid-cols-2 gap-2 ml-10">
                {q.options.map(o => (
                  <label key={o.id} className={`flex items-center gap-2 rounded-lg px-3 py-2 border cursor-pointer transition-all ${q.correctOptionId === o.id ? 'border-lab-500 bg-[var(--accent-soft)]' : 'border-[var(--border)]'}`}>
                    <input type="radio" name={`correct-${q.id}`} checked={q.correctOptionId === o.id} onChange={() => updateQ(q.id, { correctOptionId: o.id })} style={{ accentColor: '#0798dc' }} />
                    <span className="text-xs font-bold text-muted uppercase">{o.id}</span>
                    <input className="input !py-1.5 !bg-transparent !border-0 flex-1" value={o.text} onChange={e => updateOption(q.id, o.id, e.target.value)} placeholder={`Option ${o.id}`} />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-3 mt-5">
          <button onClick={addQuestion} className="btn-ghost"><Plus size={16} /> Add Question</button>
          <button onClick={publish} disabled={saving} className="btn-primary disabled:opacity-60"><Save size={16} /> {saving ? 'Assigning…' : 'Assign Quiz'}</button>
        </div>
      </div>

      {/* Existing quizzes */}
      <div className="card">
        <h3 className="font-display font-semibold text-main text-lg mb-4">Assigned Quizzes</h3>
        {db.quizzes.length > 0 && (
          <div className="relative mb-4">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search by title or chapter…" value={quizSearch} onChange={e => setQuizSearch(e.target.value)} />
          </div>
        )}
        {db.quizzes.length === 0 ? (
          <p className="text-sm text-muted py-6 text-center">No quizzes assigned yet.</p>
        ) : (
          <div className="space-y-3">
            {db.quizzes.filter(q => !quizSearch || q.title.toLowerCase().includes(quizSearch.toLowerCase()) || String(q.chapterNumber).toLowerCase().includes(quizSearch.toLowerCase())).map(q => {
              const attempts = db.attempts.filter(a => a.quizId === q.id);
              const assignedStudents = db.quizAssignments.filter(a => a.quizId === q.id).map(a => a.studentId);
              const isOpen = expandedQuiz === q.id;
              return (
                <div key={q.id} className="rounded-xl border" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-3 p-3.5">
                    <button onClick={() => setExpandedQuiz(isOpen ? null : q.id)} className="p-1 rounded hover:bg-[var(--surface-2)] text-muted shrink-0">
                      {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                    </button>
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(14,165,233,0.12)' }}>
                      <HelpCircle size={20} className="text-sky-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-main truncate">{q.title}</p>
                      <p className="text-xs text-muted flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>Ch {q.chapterNumber}</span>
                        <span>· {q.questions.length} Qs · {q.marksPerQuestion ?? 1} marks each</span>
                        {q.availableFrom && Date.now() < q.availableFrom && <span className="inline-flex items-center gap-0.5 text-sky-500"><CalendarClock size={10} /> {formatDeadline(q.availableFrom)}</span>}
                        {q.durationMinutes && <span className="inline-flex items-center gap-0.5"><Clock size={10} /> {q.durationMinutes}min</span>}
                        <span>· {assignedStudents.length} assigned · {attempts.length} done</span>
                      </p>
                    </div>
                    <button onClick={() => openReassign(q)} className="btn-ghost !px-2.5 !py-2 hover:!border-lab-500 hover:!text-lab-500 shrink-0" title="Reassign / Reset deadline"><RotateCcw size={16} /></button>
                    <button onClick={() => removeQuiz(q)} className="btn-ghost !px-2.5 !py-2 hover:!border-rose-500 hover:!text-rose-500 shrink-0"><Trash2 size={16} /></button>
                  </div>
                  {isOpen && (
                    <div className="border-t px-4 pb-3 pt-3" style={{ borderColor: 'var(--border)' }}>
                      {q.deadline && <p className="text-xs text-amber-500 mb-3">Deadline: {formatDeadline(q.deadline)}</p>}
                      <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">Assigned Students</p>
                      <div className="flex flex-wrap gap-2 mb-4">
                        {assignedStudents.length === 0 ? (
                          <span className="text-xs text-muted">No students assigned.</span>
                        ) : assignedStudents.map(sid => {
                          const student = db.students.find(s => s.id === sid);
                          if (!student) return null;
                          const attempt = attempts.find(a => a.studentId === sid);
                          return (
                            <div key={sid} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs ${attempt ? '' : 'bg-[var(--surface-2)] text-muted'}`} style={attempt ? { background: 'rgba(7,152,220,0.1)', color: '#0798dc' } : {}}>
                              <div className="w-5 h-5 rounded-full flex items-center justify-center text-white font-semibold text-[10px]" style={{ background: '#0798dc' }}>{student.name[0]}</div>
                              <span className="font-medium">{student.name}</span>
                              {attempt ? (
                                <span className="font-bold">{attempt.marksObtained}/{attempt.marksTotal}</span>
                              ) : (
                                <span className="text-[10px] opacity-70">pending</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      {attempts.length > 0 && (
                        <>
                          <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">Results</p>
                          <div className="space-y-2">
                            {attempts.slice().sort((a, b) => b.marksObtained - a.marksObtained).map(a => {
                              const student = db.students.find(s => s.id === a.studentId);
                              return (
                              <div key={a.id} className="flex items-center gap-3 p-2.5 rounded-lg" style={{ background: 'var(--surface-2)' }}>
                                <Avatar name={a.studentName} avatarUrl={student?.avatarUrl} size={32} />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-main truncate">{a.studentName} · {a.rollNumber}</p>
                                  <p className="text-xs text-muted">{new Date(a.takenAt).toLocaleString()}</p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <Trophy size={14} className="text-amber-500" />
                                  <span className="text-sm font-bold text-main">{a.marksObtained}<span className="text-muted text-xs font-normal">/{a.marksTotal}</span></span>
                                  <button onClick={() => setReviewAttempt(a)} className="btn-ghost !px-2 !py-1.5 hover:!border-lab-500 hover:!text-lab-500" title="Review answers"><Eye size={14} /></button>
                                  <button onClick={async () => { await deleteAttemptById(a.id); await refresh(); toast.push('success', 'Result deleted. You can reassign this quiz now.'); }} className="btn-ghost !px-2 !py-1.5 hover:!border-rose-500 hover:!text-rose-500" title="Delete result"><Trash2 size={14} /></button>
                                </div>
                              </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reassign modal */}
      {reassignQuiz && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setReassignQuiz(null)} />
          <div className="relative card max-w-lg w-full max-h-[90dvh] overflow-y-auto overflow-x-hidden animate-scale-in">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-lab-500/15"><RotateCcw size={20} className="accent-text" /></div>
              <div>
                <h3 className="font-display font-semibold text-main">Reassign Quiz</h3>
                <p className="text-xs text-muted">"{reassignQuiz.title}" — reset deadline, timer, and students.</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="label">Duration (minutes)</label>
                <input className="input" type="number" min={1} value={reDuration} onChange={e => setReDuration(e.target.value)} placeholder="e.g. 10 (optional)" />
              </div>
              <div>
                <label className="label">New Deadline</label>
                <input className="input" type="datetime-local" value={reDeadline} onChange={e => setReDeadline(e.target.value)} />
              </div>
              <div>
                <label className="label flex items-center gap-1.5"><CalendarClock size={13} /> Visible from</label>
                <input className="input" type="datetime-local" value={reAvailableFrom} onChange={e => setReAvailableFrom(e.target.value)} />
              </div>
            </div>
            <div className="mb-5">
              <label className="label flex items-center gap-2"><Users size={14} /> Assign to Students</label>
              {db.students.length === 0 ? (
                <p className="text-xs text-amber-500">No students added yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {db.students.map(s => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleReStudent(s.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${reStudents.has(s.id) ? 'text-white border-transparent' : 'text-muted border-[var(--border)] hover:border-lab-500'}`}
                      style={reStudents.has(s.id) ? { background: '#0798dc' } : {}}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setReassignQuiz(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={doReassign} disabled={reassigning} className="btn-primary flex-1 disabled:opacity-60">
                <RotateCcw size={16} /> {reassigning ? 'Reassigning…' : 'Reassign Quiz'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quiz review modal with answers */}
      {reviewAttempt && (() => {
        const quiz = db.quizzes.find(q => q.id === reviewAttempt.quizId);
        if (!quiz) return null;
        const answers = reviewAttempt.answers ?? {};
        return (
          <div className="fixed inset-0 z-[180] flex items-center justify-center p-3 sm:p-4" style={{ height: '100dvh' }}>
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setReviewAttempt(null)} />
            <div className="relative card max-w-3xl w-full max-h-[90dvh] overflow-y-auto overflow-x-hidden animate-scale-in">
              <div className="flex items-center justify-between mb-4 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
                <div className="flex items-center gap-3">
                  <Avatar name={reviewAttempt.studentName} avatarUrl={db.students.find(s => s.id === reviewAttempt.studentId)?.avatarUrl} size={36} />
                  <div>
                    <h3 className="font-display font-semibold text-main">{reviewAttempt.studentName} · {reviewAttempt.rollNumber}</h3>
                    <p className="text-xs text-muted">{quiz.title} · Ch {quiz.chapterNumber}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <Trophy size={18} className="text-amber-500" />
                    <span className="font-display font-bold text-lg text-main">{reviewAttempt.marksObtained}<span className="text-muted text-sm font-normal">/{reviewAttempt.marksTotal}</span></span>
                  </div>
                  <button onClick={() => setReviewAttempt(null)} className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted"><X size={18} /></button>
                </div>
              </div>
              <div className="space-y-4">
                {quiz.questions.map((q, qi) => {
                  const chosen = answers[q.id];
                  const isCorrect = chosen === q.correctOptionId;
                  return (
                    <div key={q.id} className="rounded-xl p-4" style={{ background: 'var(--surface-2)' }}>
                      <div className="flex items-start gap-3 mb-3">
                        <span className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0" style={{ background: '#0798dc' }}>{qi + 1}</span>
                        <p className="text-sm font-semibold text-main pt-0.5 flex-1">{q.question}</p>
                        {isCorrect ? <CheckCircle2 size={18} style={{ color: '#0798dc' }} className="shrink-0" /> : <XCircle size={18} className="text-rose-500 shrink-0" />}
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2 ml-10">
                        {q.options.map(o => {
                          const correct = o.id === q.correctOptionId;
                          const wrongPick = chosen === o.id && o.id !== q.correctOptionId;
                          return (
                            <div key={o.id} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 border text-sm ${correct ? '' : wrongPick ? 'border-rose-500 bg-rose-500/10 text-rose-500' : 'border-[var(--border)] text-muted'}`} style={correct ? { borderColor: '#0798dc', background: 'rgba(7,152,220,0.1)', color: '#0798dc' } : {}}>
                              <span className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold border shrink-0" style={{ borderColor: 'var(--border)' }}>{o.id.toUpperCase()}</span>
                              <span className="font-medium">{o.text}</span>
                              {correct && <CheckCircle2 size={14} className="ml-auto" style={{ color: '#0798dc' }} />}
                              {wrongPick && <XCircle size={14} className="ml-auto text-rose-500" />}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
              <button onClick={() => setReviewAttempt(null)} className="btn-ghost w-full mt-4">Close</button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
