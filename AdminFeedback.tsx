import { useState, useEffect, useCallback } from 'react';
import { MessageSquarePlus, Trash2, X, Plus, Eye, ChevronLeft, Users, Star, CheckCircle2, FileText, Check, Search, Shield, Pencil } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import {
  listAdminFeedbackForms, createAdminFeedbackForm, updateAdminFeedbackForm, deleteFeedbackForm,
  listFeedbackResponses, createNotification,
  type FeedbackForm, type FeedbackQuestion, type FeedbackResponse,
} from '../lib/db';

export default function AdminFeedback() {
  const { db, user } = useAuth();
  const toast = useToast();
  const [forms, setForms] = useState<FeedbackForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBuilder, setShowBuilder] = useState(false);
  const [editingForm, setEditingForm] = useState<FeedbackForm | null>(null);
  const [viewingForm, setViewingForm] = useState<FeedbackForm | null>(null);
  const [responses, setResponses] = useState<FeedbackResponse[]>([]);
  const [loadingResponses, setLoadingResponses] = useState(false);

  const load = useCallback(async () => {
    if (!user?.adminId) return;
    const data = await listAdminFeedbackForms(user.adminId);
    setForms(data);
    setLoading(false);
  }, [user?.adminId]);

  useEffect(() => { load(); }, [load]);

  const openResponses = async (form: FeedbackForm) => {
    setViewingForm(form);
    setLoadingResponses(true);
    const data = await listFeedbackResponses(form.id);
    setResponses(data);
    setLoadingResponses(false);
  };

  const handleDelete = async (id: string) => {
    await deleteFeedbackForm(id);
    toast.push('success', 'Feedback form deleted.');
    load();
  };

  if (viewingForm) {
    return (
      <div className="space-y-4 animate-page-enter">
        <button onClick={() => setViewingForm(null)} className="flex items-center gap-2 text-sm text-muted hover:text-main transition-colors">
          <ChevronLeft size={16} /> Back to forms
        </button>
        <div className="glass-card">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-display font-bold text-xl text-main">{viewingForm.title}</h3>
            <span className="px-3 py-1 rounded-full text-xs font-bold" style={{ background: 'rgba(7,152,220,0.15)', color: '#43d9ff', border: '1px solid rgba(7,152,220,0.3)' }}>
              {responses.length} {responses.length === 1 ? 'response' : 'responses'}
            </span>
          </div>
          {viewingForm.description && <p className="text-sm text-muted mb-4">{viewingForm.description}</p>}
          <div className="flex flex-wrap gap-2 mb-4">
            {viewingForm.questions.map((q, i) => (
              <span key={q.id} className="px-2.5 py-1 rounded-lg text-xs font-medium" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                {i + 1}. {q.text}
              </span>
            ))}
          </div>
        </div>

        {loadingResponses ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-6 h-6 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--accent)' }} />
          </div>
        ) : responses.length === 0 ? (
          <div className="glass-card text-center py-12">
            <MessageSquarePlus size={32} className="mx-auto text-muted mb-3" />
            <p className="text-sm text-muted">No responses yet. Students will see this form in their dashboard.</p>
          </div>
        ) : (
          <div className="space-y-3 stagger">
            {responses.map(r => {
              const student = db.students.find(s => s.id === r.studentId);
              return (
                <div key={r.id} className="glass-card">
                  <div className="flex items-center gap-3 mb-4">
                    <Avatar name={r.studentName} avatarUrl={student?.avatarUrl} size={40} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-main truncate">{r.studentName}</p>
                      <p className="text-xs text-muted">Roll No. {r.rollNumber} · {new Date(r.submittedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {viewingForm.questions.map((q, qi) => (
                      <div key={q.id} className="rounded-xl p-3" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                        <p className="text-xs font-semibold text-muted mb-1.5">Q{qi + 1}. {q.text}</p>
                        {q.type === 'rating' ? (
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map(n => (
                              <Star key={n} size={16} className={Number(r.answers[q.id]) >= n ? 'fill-amber-400 text-amber-400' : 'text-muted'} />
                            ))}
                            <span className="ml-2 text-sm font-semibold text-main">{r.answers[q.id]}/5</span>
                          </div>
                        ) : q.type === 'choice' ? (
                          <p className="text-sm text-main">{r.answers[q.id] || '—'}</p>
                        ) : (
                          <p className="text-sm text-main whitespace-pre-wrap break-words">{r.answers[q.id] || '—'}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-page-enter">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="font-display font-bold text-xl text-main">Feedback Forms</h3>
          <p className="text-sm text-muted mt-0.5">Create custom feedback forms and share them with all students across every teacher.</p>
        </div>
        <button onClick={() => setShowBuilder(true)} className="btn-primary flex items-center gap-2">
          <MessageSquarePlus size={18} /> Create Form
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-6 h-6 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--accent)' }} />
        </div>
      ) : forms.length === 0 ? (
        <div className="glass-card text-center py-12">
          <MessageSquarePlus size={36} className="mx-auto text-muted mb-3" />
          <p className="text-sm text-muted mb-4">No feedback forms yet. Create one to collect student feedback.</p>
          <button onClick={() => setShowBuilder(true)} className="btn-primary inline-flex items-center gap-2">
            <Plus size={16} /> Create your first form
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
          {forms.map(f => {
            const targetCount = f.targetStudentIds && f.targetStudentIds.length > 0 ? f.targetStudentIds.length : db.students.length;
            const targetLabel = f.targetStudentIds && f.targetStudentIds.length > 0 ? `${targetCount} selected` : 'All students';
            return (
              <div key={f.id} className="glass-card group">
                <div className="flex items-start justify-between mb-3">
                  <div className="icon-container w-10 h-10" style={{ background: 'linear-gradient(135deg,#f43f5e,#e11d48)' }}>
                    <Shield size={18} />
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => setEditingForm(f)} className="p-2 rounded-lg text-muted hover:text-accent hover:bg-accent/10 transition-colors" title="Edit form">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => handleDelete(f.id)} className="p-2 rounded-lg text-muted hover:text-rose-500 hover:bg-rose-500/10 transition-colors" title="Delete form">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
                <h4 className="font-display font-semibold text-main mb-1 line-clamp-1">{f.title}</h4>
                {f.description && <p className="text-xs text-muted mb-3 line-clamp-2">{f.description}</p>}
                <div className="flex items-center gap-3 text-xs text-muted mb-2">
                  <span className="flex items-center gap-1"><Users size={12} /> {targetLabel}</span>
                  <span className="flex items-center gap-1"><MessageSquarePlus size={12} /> {f.questions.length} questions</span>
                </div>
                {f.targetStudentIds && f.targetStudentIds.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {f.targetStudentIds.slice(0, 4).map(sid => {
                      const stu = db.students.find(s => s.id === sid);
                      if (!stu) return null;
                      return (
                        <span key={sid} className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                          <Avatar name={stu.name} avatarUrl={stu.avatarUrl} size={16} />
                          {stu.name}
                        </span>
                      );
                    })}
                    {f.targetStudentIds.length > 4 && (
                      <span className="px-2 py-1 rounded-lg text-xs font-medium text-muted" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                        +{f.targetStudentIds.length - 4} more
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-muted mb-3">Assigned to all students</p>
                )}
                <button onClick={() => openResponses(f)} className="btn-ghost w-full text-xs">
                  <Eye size={14} /> View Responses
                </button>
              </div>
            );
          })}
        </div>
      )}

      {showBuilder && (
        <FormBuilder
          onClose={() => setShowBuilder(false)}
          onCreated={() => { setShowBuilder(false); load(); }}
        />
      )}
      {editingForm && (
        <FormBuilder
          existingForm={editingForm}
          onClose={() => setEditingForm(null)}
          onCreated={() => { setEditingForm(null); load(); }}
        />
      )}
    </div>
  );
}

function FormBuilder({ existingForm, onClose, onCreated }: { existingForm?: FeedbackForm | null; onClose: () => void; onCreated: () => void }) {
  const { user, db } = useAuth();
  const toast = useToast();
  const isEditing = !!existingForm;
  const [title, setTitle] = useState(existingForm?.title ?? '');
  const [description, setDescription] = useState(existingForm?.description ?? '');
  const [questions, setQuestions] = useState<FeedbackQuestion[]>(existingForm?.questions ?? []);
  const [saving, setSaving] = useState(false);
  const [targetStudentIds, setTargetStudentIds] = useState<string[]>(existingForm?.targetStudentIds ?? []);
  const [studentSearch, setStudentSearch] = useState('');

  const toggleStudent = (id: string) => {
    setTargetStudentIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };
  const selectAll = () => setTargetStudentIds(db.students.map(s => s.id));
  const clearAll = () => setTargetStudentIds([]);
  const filteredStudents = db.students.filter(s =>
    !studentSearch || s.name.toLowerCase().includes(studentSearch.toLowerCase()) || s.rollNumber.toLowerCase().includes(studentSearch.toLowerCase())
  );

  const addQuestion = (type: FeedbackQuestion['type']) => {
    setQuestions(prev => [...prev, { id: `q${Date.now()}`, text: '', type, options: type === 'choice' ? [''] : undefined }]);
  };
  const updateQuestion = (id: string, patch: Partial<FeedbackQuestion>) => {
    setQuestions(prev => prev.map(q => q.id === id ? { ...q, ...patch } : q));
  };
  const removeQuestion = (id: string) => {
    setQuestions(prev => prev.filter(q => q.id !== id));
  };
  const updateOption = (qid: string, idx: number, val: string) => {
    setQuestions(prev => prev.map(q => {
      if (q.id !== qid || !q.options) return q;
      const opts = [...q.options]; opts[idx] = val; return { ...q, options: opts };
    }));
  };
  const addOption = (qid: string) => {
    setQuestions(prev => prev.map(q => q.id === qid && q.options ? { ...q, options: [...q.options, ''] } : q));
  };
  const removeOption = (qid: string, idx: number) => {
    setQuestions(prev => prev.map(q => {
      if (q.id !== qid || !q.options) return q;
      return { ...q, options: q.options.filter((_, i) => i !== idx) };
    }));
  };

  const save = async () => {
    if (!user?.adminId) return;
    if (!title.trim()) { toast.push('error', 'Please enter a title.'); return; }
    if (questions.length === 0) { toast.push('error', 'Add at least one question.'); return; }
    for (const q of questions) {
      if (!q.text.trim()) { toast.push('error', 'All questions must have text.'); return; }
      if (q.type === 'choice' && q.options?.filter(o => o.trim()).length === 0) { toast.push('error', 'Choice questions need at least one option.'); return; }
    }
    setSaving(true);
    const cleaned: FeedbackQuestion[] = questions.map(q => ({
      id: q.id, text: q.text.trim(), type: q.type,
      options: q.type === 'choice' ? q.options?.filter(o => o.trim()) : undefined,
    }));
    if (isEditing && existingForm) {
      const form = await updateAdminFeedbackForm(existingForm.id, title.trim(), description.trim(), cleaned, targetStudentIds.length > 0 ? targetStudentIds : null);
      setSaving(false);
      if (form) {
        toast.push('success', 'Feedback form updated and reassigned!');
        const targets = targetStudentIds.length > 0 ? targetStudentIds : db.students.map(s => s.id);
        for (const sid of targets) {
          const stu = db.students.find(s => s.id === sid);
          await createNotification(stu?.teacherId ?? '', 'student', sid, 'admin', user.adminId, user.adminName ?? 'Admin', 'feedback', `${stu?.name ?? 'Student'}, feedback form updated`, `"${title.trim()}" has been updated and is available to fill.`);
        }
        onCreated();
      } else toast.push('error', 'Failed to update form. Try again.');
    } else {
      const form = await createAdminFeedbackForm(user.adminId, title.trim(), description.trim(), cleaned, targetStudentIds.length > 0 ? targetStudentIds : null);
      setSaving(false);
      if (form) {
        toast.push('success', 'Feedback form created! Students can now fill it.');
        const targets = targetStudentIds.length > 0 ? targetStudentIds : db.students.map(s => s.id);
        for (const sid of targets) {
          const stu = db.students.find(s => s.id === sid);
          await createNotification(stu?.teacherId ?? '', 'student', sid, 'admin', user.adminId, user.adminName ?? 'Admin', 'feedback', `${stu?.name ?? 'Student'}, new feedback form`, `"${title.trim()}" is now available to fill.`);
        }
        onCreated();
      } else toast.push('error', 'Failed to create form. Try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', height: '100dvh' }} onClick={onClose}>
      <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }} onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4" style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
          <h3 className="font-display font-bold text-lg text-main">{isEditing ? 'Edit Feedback Form' : 'Create Feedback Form (Admin)'}</h3>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-[var(--surface-2)] text-muted"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-5">
          <div>
            <label className="label mb-1.5">Title</label>
            <input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Course Feedback, Lab Experience Survey" maxLength={100} autoFocus />
          </div>
          <div>
            <label className="label mb-1.5">Description (optional)</label>
            <textarea className="input min-h-[60px] resize-none" value={description} onChange={e => setDescription(e.target.value)} placeholder="Briefly describe what this form is about" maxLength={300} />
          </div>

          <div>
            <label className="label mb-2">Send to which students?</label>
            <p className="text-xs text-muted mb-2">Leave unselected to share with all students across all teachers. Select specific students to send only to them.</p>
            <div className="flex items-center gap-2 mb-2">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input className="input pl-9 text-xs" placeholder="Search students by name or roll no…" value={studentSearch} onChange={e => setStudentSearch(e.target.value)} />
              </div>
              <button type="button" onClick={selectAll} className="text-xs font-semibold accent-text hover:underline whitespace-nowrap">Select all</button>
              <button type="button" onClick={clearAll} className="text-xs font-semibold text-muted hover:text-rose-500 hover:underline whitespace-nowrap">Clear</button>
            </div>
            <div className="max-h-40 overflow-y-auto rounded-xl p-2 space-y-1" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
              {filteredStudents.length === 0 ? (
                <p className="text-xs text-muted text-center py-3">No students found.</p>
              ) : filteredStudents.map(s => {
                const selected = targetStudentIds.includes(s.id);
                return (
                  <button key={s.id} type="button" onClick={() => toggleStudent(s.id)} className={`w-full flex items-center gap-3 px-2 py-2 rounded-lg text-left text-sm transition-all ${selected ? '' : 'hover:bg-[var(--surface)]'}`} style={selected ? { background: 'rgba(7,152,220,0.15)' } : {}}>
                    <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${selected ? 'border-transparent' : 'border-[var(--border)]'}`} style={selected ? { background: '#0798dc' } : {}}>
                      {selected && <Check size={12} className="text-white" />}
                    </div>
                    <Avatar name={s.name} avatarUrl={s.avatarUrl} size={28} />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-main truncate">{s.name}</p>
                      <p className="text-xs text-muted">Roll No. {s.rollNumber}</p>
                    </div>
                  </button>
                );
              })}
            </div>
            {targetStudentIds.length > 0 && (
              <p className="text-xs accent-text mt-2 font-semibold">{targetStudentIds.length} student{targetStudentIds.length === 1 ? '' : 's'} selected</p>
            )}
          </div>

          <div>
            <label className="label mb-2">Questions</label>
            <div className="space-y-3">
              {questions.map((q, qi) => (
                <div key={q.id} className="rounded-xl p-4 space-y-3" style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-muted uppercase tracking-wider">
                      {q.type === 'text' ? 'Text Answer' : q.type === 'rating' ? 'Star Rating' : 'Multiple Choice'}
                    </span>
                    <button onClick={() => removeQuestion(q.id)} className="p-1 rounded-lg text-muted hover:text-rose-500"><Trash2 size={14} /></button>
                  </div>
                  <input className="input" value={q.text} onChange={e => updateQuestion(q.id, { text: e.target.value })} placeholder={`Question ${qi + 1}`} />
                  {q.type === 'choice' && (
                    <div className="space-y-2">
                      {q.options?.map((opt, oi) => (
                        <div key={oi} className="flex items-center gap-2">
                          <input className="input flex-1" value={opt} onChange={e => updateOption(q.id, oi, e.target.value)} placeholder={`Option ${oi + 1}`} />
                          <button onClick={() => removeOption(q.id, oi)} className="p-2 rounded-lg text-muted hover:text-rose-500"><X size={14} /></button>
                        </div>
                      ))}
                      <button onClick={() => addOption(q.id)} className="text-xs font-semibold accent-text hover:underline flex items-center gap-1"><Plus size={12} /> Add option</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
              <button onClick={() => addQuestion('text')} className="px-3 py-2 rounded-xl text-xs font-semibold border transition-all hover:scale-[1.02]" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
                <FileText size={14} className="inline mr-1" /> Text Question
              </button>
              <button onClick={() => addQuestion('rating')} className="px-3 py-2 rounded-xl text-xs font-semibold border transition-all hover:scale-[1.02]" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
                <Star size={14} className="inline mr-1" /> Rating Question
              </button>
              <button onClick={() => addQuestion('choice')} className="px-3 py-2 rounded-xl text-xs font-semibold border transition-all hover:scale-[1.02]" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
                <CheckCircle2 size={14} className="inline mr-1" /> Choice Question
              </button>
            </div>
          </div>
        </div>
        <div className="sticky bottom-0 px-5 py-4" style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)' }}>
          <button onClick={save} disabled={saving} className="btn-primary w-full disabled:opacity-60">
            {saving ? (isEditing ? 'Updating…' : 'Creating…') : (isEditing ? 'Update & Reassign Form' : 'Create & Share Form')}
          </button>
        </div>
      </div>
    </div>
  );
}
