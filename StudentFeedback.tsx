import { useState, useEffect, useCallback } from 'react';
import { MessageSquare, Star, ChevronLeft, CheckCircle2, FileText, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  listAllFeedbackFormsForStudent, submitFeedbackResponse, hasStudentResponded, createNotification,
  type FeedbackForm, type FeedbackQuestion,
} from '../lib/db';

export default function StudentFeedback() {
  const { user } = useAuth();
  const toast = useToast();
  const [forms, setForms] = useState<FeedbackForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [respondedIds, setRespondedIds] = useState<Set<string>>(new Set());
  const [fillingForm, setFillingForm] = useState<FeedbackForm | null>(null);

  const load = useCallback(async () => {
    if (!user?.studentId) return;
    const allForms = await listAllFeedbackFormsForStudent(user.studentId);
    const visible = allForms.filter(f => !f.targetStudentIds || f.targetStudentIds.length === 0 || f.targetStudentIds.includes(user.studentId));
    setForms(visible);
    const responded = new Set<string>();
    for (const f of visible) {
      if (await hasStudentResponded(f.id, user.studentId)) responded.add(f.id);
    }
    setRespondedIds(responded);
    setLoading(false);
  }, [user?.studentId]);

  useEffect(() => { load(); }, [load]);

  if (fillingForm) {
    return <FormFiller form={fillingForm} onClose={() => setFillingForm(null)} onSubmitted={() => { setFillingForm(null); load(); }} />;
  }

  return (
    <div className="space-y-6 animate-page-enter">
      <div>
        <h3 className="font-display font-bold text-xl text-main">Feedback Forms</h3>
        <p className="text-sm text-muted mt-0.5">Share your feedback with your teacher.</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-6 h-6 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--accent)' }} />
        </div>
      ) : forms.length === 0 ? (
        <div className="glass-card text-center py-12">
          <MessageSquare size={36} className="mx-auto text-muted mb-3" />
          <p className="text-sm text-muted">No feedback forms available right now.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
          {forms.map(f => {
            const responded = respondedIds.has(f.id);
            return (
              <div key={f.id} className="glass-card group">
                <div className="flex items-start justify-between mb-3">
                  <div className="icon-container w-10 h-10" style={{ background: 'linear-gradient(135deg,#0798dc,#43d9ff)' }}>
                    <FileText size={18} />
                  </div>
                  {responded && (
                    <span className="px-2 py-1 rounded-full text-[10px] font-bold flex items-center gap-1" style={{ background: 'rgba(16,185,129,0.15)', color: '#10b981', border: '1px solid rgba(16,185,129,0.3)' }}>
                      <CheckCircle2 size={10} /> Submitted
                    </span>
                  )}
                </div>
                <h4 className="font-display font-semibold text-main mb-1 line-clamp-1">{f.title}</h4>
                {f.description && <p className="text-xs text-muted mb-3 line-clamp-2">{f.description}</p>}
                <p className="text-xs text-muted mb-4">{f.questions.length} questions</p>
                <button
                  onClick={() => setFillingForm(f)}
                  disabled={responded}
                  className="btn-primary w-full text-xs disabled:opacity-60"
                >
                  {responded ? <><CheckCircle2 size={14} /> Already Submitted</> : <><Send size={14} /> Fill Form</>}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FormFiller({ form, onClose, onSubmitted }: { form: FeedbackForm; onClose: () => void; onSubmitted: () => void }) {
  const { user } = useAuth();
  const toast = useToast();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const setAnswer = (qid: string, val: string) => {
    setAnswers(prev => ({ ...prev, [qid]: val }));
  };

  const submit = async () => {
    if (!user?.studentId || !user.studentName || !user.rollNumber) return;
    for (const q of form.questions) {
      if (!answers[q.id]?.trim()) { toast.push('error', 'Please answer all questions.'); return; }
    }
    setSubmitting(true);
    const ok = await submitFeedbackResponse(form.id, user.studentId, user.studentName, user.rollNumber, answers);
    setSubmitting(false);
    if (ok) {
      toast.push('success', 'Feedback submitted! Thank you.');
      if (form.adminId) {
        await createNotification(form.adminId, 'admin', form.adminId, 'student', user.studentId, user.studentName ?? 'Student', 'feedback', `Admin, feedback received`, `${user.studentName ?? 'A student'} submitted a response to "${form.title}".`);
      } else {
        await createNotification(user.teacherId, 'teacher', user.teacherId, 'student', user.studentId, user.studentName ?? 'Student', 'feedback', `${user.teacherName}, feedback received`, `${user.studentName ?? 'A student'} submitted a response to "${form.title}".`);
      }
      onSubmitted();
    }
    else toast.push('error', 'Failed to submit. Try again.');
  };

  return (
    <div className="space-y-4 animate-page-enter">
      <button onClick={onClose} className="flex items-center gap-2 text-sm text-muted hover:text-main transition-colors">
        <ChevronLeft size={16} /> Back to forms
      </button>
      <div className="glass-card">
        <h3 className="font-display font-bold text-xl text-main mb-1">{form.title}</h3>
        {form.description && <p className="text-sm text-muted mb-4">{form.description}</p>}
      </div>
      <div className="space-y-3">
        {form.questions.map((q, qi) => (
          <div key={q.id} className="glass-card">
            <p className="text-sm font-semibold text-main mb-3">Q{qi + 1}. {q.text}</p>
            {q.type === 'rating' ? (
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map(n => (
                  <button
                    key={n}
                    onClick={() => setAnswer(q.id, String(n))}
                    className="transition-transform hover:scale-110"
                  >
                    <Star size={28} className={Number(answers[q.id]) >= n ? 'fill-amber-400 text-amber-400' : 'text-muted'} />
                  </button>
                ))}
                {answers[q.id] && <span className="ml-2 text-sm font-semibold text-main">{answers[q.id]}/5</span>}
              </div>
            ) : q.type === 'choice' ? (
              <div className="space-y-2">
                {q.options?.map((opt, oi) => (
                  <button
                    key={oi}
                    onClick={() => setAnswer(q.id, opt)}
                    className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium border transition-all ${answers[q.id] === opt ? 'text-white border-transparent' : 'text-muted border-[var(--border)] hover:border-[var(--accent)]'}`}
                    style={answers[q.id] === opt ? { background: '#0798dc' } : {}}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            ) : (
              <textarea
                className="input min-h-[80px] resize-none"
                value={answers[q.id] ?? ''}
                onChange={e => setAnswer(q.id, e.target.value)}
                placeholder="Type your answer..."
                maxLength={500}
              />
            )}
          </div>
        ))}
      </div>
      <button onClick={submit} disabled={submitting} className="btn-primary w-full disabled:opacity-60 flex items-center justify-center gap-2">
        {submitting ? 'Submitting…' : <><Send size={16} /> Submit Feedback</>}
      </button>
    </div>
  );
}
