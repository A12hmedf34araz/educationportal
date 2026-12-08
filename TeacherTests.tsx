import { useState } from 'react';
import { FileText, Download, Trash2, Plus, Calendar, Users, Clock, AlertCircle, ChevronDown, ChevronRight, Search, CheckCheck, CalendarClock, RotateCcw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { uid, downloadDataUrl, getTestFileData, insertTest, updateTest, deleteTest, assignTest, unassignTest, createNotification, type TestPaper } from '../lib/db';
import Avatar from '../components/Avatar';
import FileUpload from '../components/FileUpload';

function formatDeadline(ms: number): string {
  return new Date(ms).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function TeacherTests() {
  const { db, user, refresh } = useAuth();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [chapter, setChapter] = useState('');
  const [file, setFile] = useState<{ name: string; data: string } | null>(null);
  const [deadline, setDeadline] = useState('');
  const [availableFrom, setAvailableFrom] = useState('');
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState<TestPaper | null>(null);
  const [saving, setSaving] = useState(false);
  const [expandedTest, setExpandedTest] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [testSearch, setTestSearch] = useState('');
  const [reassignTest, setReassignTest] = useState<TestPaper | null>(null);
  const [reDeadline, setReDeadline] = useState('');
  const [reAvailableFrom, setReAvailableFrom] = useState('');
  const [reStudents, setReStudents] = useState<Set<string>>(new Set());
  const [reassigning, setReassigning] = useState(false);

  const toggleStudent = (sid: string) => {
    setSelectedStudents(prev => { const n = new Set(prev); n.has(sid) ? n.delete(sid) : n.add(sid); return n; });
  };

  const publish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { toast.push('error', 'Test title is required.'); return; }
    if (!chapter.trim()) { toast.push('error', 'Enter at least one chapter number.'); return; }
    if (!file) { toast.push('error', 'Please upload a PDF question paper.'); return; }
    if (selectedStudents.size === 0) { toast.push('error', 'Select at least one student to assign this test.'); return; }

    setSaving(true);
    const dl = deadline ? new Date(deadline).getTime() : null;
    const af = availableFrom ? new Date(availableFrom).getTime() : null;
    const newTest: TestPaper = {
      id: uid('t'), teacherId: user!.teacherId, title: title.trim(), chapterNumber: chapter.trim(),
      fileName: file.name, fileData: file.data, createdAt: Date.now(), active: true,
      deadline: dl, availableFrom: af,
    };
    try {
      await insertTest(newTest);
      await assignTest(newTest.id, [...selectedStudents], user!.teacherId);
      await Promise.all([...selectedStudents].map(sid =>
        createNotification(user!.teacherId, 'student', sid, 'teacher', user!.teacherId, user!.teacherName, 'test', `${db.students.find(s => s.id === sid)?.name ?? 'Student'}, new test: ${newTest.title}`, `Chapter ${newTest.chapterNumber}`),
      ));
      await refresh();
      setTitle(''); setChapter(''); setFile(null); setDeadline(''); setAvailableFrom(''); setSelectedStudents(new Set());
      toast.push('success', `Test "${newTest.title}" assigned to ${selectedStudents.size} student${selectedStudents.size === 1 ? '' : 's'}.`);
    } catch {
      toast.push('error', 'Failed to publish test. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const removeTest = async (test: TestPaper) => {
    try {
      await unassignTest(test.id);
      await deleteTest(test.id);
      await refresh();
      setConfirmDelete(null);
      toast.push('success', `Test "${test.title}" deleted.`);
    } catch {
      toast.push('error', 'Failed to delete test.');
    }
  };

  const openReassign = (t: TestPaper) => {
    setReassignTest(t);
    setReDeadline(t.deadline ? new Date(t.deadline).toISOString().slice(0, 16) : '');
    setReAvailableFrom(t.availableFrom ? new Date(t.availableFrom).toISOString().slice(0, 16) : '');
    const assignedIds = db.testAssignments.filter(a => a.testId === t.id).map(a => a.studentId);
    setReStudents(new Set(assignedIds));
  };

  const toggleReStudent = (sid: string) => {
    setReStudents(prev => { const n = new Set(prev); n.has(sid) ? n.delete(sid) : n.add(sid); return n; });
  };

  const doReassign = async () => {
    if (!reassignTest) return;
    if (reStudents.size === 0) { toast.push('error', 'Select at least one student.'); return; }
    setReassigning(true);
    const dl = reDeadline ? new Date(reDeadline).getTime() : null;
    const af = reAvailableFrom ? new Date(reAvailableFrom).getTime() : null;
    const updated: TestPaper = { ...reassignTest, deadline: dl, availableFrom: af };
    try {
      await updateTest(updated);
      await unassignTest(reassignTest.id);
      await assignTest(reassignTest.id, [...reStudents], user!.teacherId);
      await Promise.all([...reStudents].map(sid =>
        createNotification(user!.teacherId, 'student', sid, 'teacher', user!.teacherId, user!.teacherName, 'test', `${db.students.find(s => s.id === sid)?.name ?? 'Student'}, test reassigned: ${reassignTest.title}`, `Chapter ${reassignTest.chapterNumber}`),
      ));
      await refresh();
      setReassignTest(null);
      toast.push('success', `Test "${reassignTest.title}" reassigned with new settings.`);
    } catch {
      toast.push('error', 'Failed to reassign test.');
    } finally {
      setReassigning(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <form onSubmit={publish} className="card">
        <div className="flex items-center gap-2 mb-4">
          <Plus size={20} className="accent-text" />
          <h3 className="font-display font-semibold text-main text-lg">Publish New Test</h3>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Test Title</label>
            <input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Atoms & Molecules — Unit Test" />
          </div>
          <div>
            <label className="label">Chapter Number(s)</label>
            <input className="input" value={chapter} onChange={e => setChapter(e.target.value)} placeholder="e.g. 3 or 1,2,3,4" />
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="label flex items-center gap-1.5"><CalendarClock size={13} /> Schedule (visible from)</label>
            <input className="input" type="datetime-local" value={availableFrom} onChange={e => setAvailableFrom(e.target.value)} />
            <p className="text-[11px] text-muted mt-1">Leave empty to show immediately.</p>
          </div>
          <div>
            <label className="label">Deadline (after which student can't submit)</label>
            <input className="input" type="datetime-local" value={deadline} onChange={e => setDeadline(e.target.value)} />
          </div>
        </div>
        <div className="mt-4">
          <FileUpload
            accept="application/pdf"
            acceptLabel="PDF files only"
            label="Question Paper (PDF)"
            onUploaded={(_f, dataUrl) => setFile({ name: _f.name, data: dataUrl })}
            currentFileName={file?.name}
          />
        </div>
        {/* Student assignment */}
        <div className="mt-4">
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
                  style={selectedStudents.has(s.id) ? { background: 'linear-gradient(135deg,#43d9ff,#078bd1)' } : {}}
                >
                  {s.name}
                </button>
              ))}
            </div>
            </>
          )}
        </div>
        <button type="submit" disabled={saving} className="btn-primary mt-5 disabled:opacity-60">
          <Plus size={16} /> {saving ? 'Publishing…' : 'Publish & Assign Test'}
        </button>
      </form>

      {/* Active tests */}
      <div className="card">
        <h3 className="font-display font-semibold text-main text-lg mb-4">All Test Papers</h3>
        {db.tests.length > 0 && (
          <div className="relative mb-4">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search by title or chapter…" value={testSearch} onChange={e => setTestSearch(e.target.value)} />
          </div>
        )}
        {db.tests.length === 0 ? (
          <p className="text-sm text-muted py-6 text-center">No tests published yet.</p>
        ) : (
          <div className="space-y-3">
            {db.tests.filter(t => !testSearch || t.title.toLowerCase().includes(testSearch.toLowerCase()) || String(t.chapterNumber).toLowerCase().includes(testSearch.toLowerCase())).map(t => {
              const assignedStudentIds = db.testAssignments.filter(a => a.testId === t.id).map(a => a.studentId);
              const isExpired = t.deadline ? Date.now() > t.deadline : false;
              const isOpen = expandedTest === t.id;
              return (
                <div key={t.id} className="rounded-xl border" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-3 p-3.5">
                    <button onClick={() => setExpandedTest(isOpen ? null : t.id)} className="p-1 rounded hover:bg-[var(--surface-2)] text-muted shrink-0">
                      {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                    </button>
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(7,152,220,0.12)' }}>
                      <FileText size={20} className="accent-text" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-main truncate">{t.title}</p>
                      <p className="text-xs text-muted flex items-center gap-2 mt-0.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>Ch {t.chapterNumber}</span>
                        <Calendar size={11} /> {new Date(t.createdAt).toLocaleDateString()}
                        <span>· {assignedStudentIds.length} assigned</span>
                        {t.availableFrom && Date.now() < t.availableFrom && (
                          <span className="inline-flex items-center gap-0.5 text-sky-500">
                            <CalendarClock size={10} /> {formatDeadline(t.availableFrom)}
                          </span>
                        )}
                        {t.deadline && (
                          <span className={`inline-flex items-center gap-0.5 ${isExpired ? 'text-rose-500' : 'text-amber-500'}`}>
                            <Clock size={10} /> {isExpired ? 'Expired' : formatDeadline(t.deadline)}
                          </span>
                        )}
                      </p>
                    </div>
                    <button onClick={() => openReassign(t)} className="btn-ghost !px-3 !py-2 hover:!border-lab-500 hover:!text-lab-500 shrink-0" title="Reassign / Reset deadline"><RotateCcw size={16} /></button>
                    <button onClick={async () => { const data = await getTestFileData(t.id); if (data) downloadDataUrl(data, t.fileName); }} className="btn-ghost !px-3 !py-2" title="Download"><Download size={16} /></button>
                    <button onClick={() => setConfirmDelete(t)} className="btn-ghost !px-3 !py-2 hover:!border-rose-500 hover:!text-rose-500" title="Delete"><Trash2 size={16} /></button>
                  </div>
                  {isOpen && (
                    <div className="border-t px-4 pb-3 pt-3" style={{ borderColor: 'var(--border)' }}>
                      <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">Assigned Students</p>
                      <div className="flex flex-wrap gap-2">
                        {assignedStudentIds.length === 0 ? (
                          <span className="text-xs text-muted">No students assigned.</span>
                        ) : assignedStudentIds.map(sid => {
                          const student = db.students.find(s => s.id === sid);
                          if (!student) return null;
                          const submission = db.submissions.find(s => s.testId === t.id && s.studentId === sid);
                          return (
                            <div key={sid} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs ${submission ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-[var(--surface-2)] text-muted'}`}>
                              <Avatar name={student.name} avatarUrl={student.avatarUrl} size={20} />
                              <span className="font-medium">{student.name}</span>
                              {submission ? (
                                <span className="font-bold">{submission.status === 'graded' ? `${submission.marksObtained}/${submission.marksTotal}` : 'submitted'}</span>
                              ) : (
                                <span className="text-[10px] opacity-70">pending</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete confirm */}
      {confirmDelete && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmDelete(null)} />
          <div className="relative card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-500/15"><AlertCircle size={20} className="text-rose-500" /></div>
              <h3 className="font-display font-semibold text-main">Delete test?</h3>
            </div>
            <p className="text-sm text-muted mb-5">"{confirmDelete.title}" will be permanently removed. Student submissions for this test will remain.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={() => removeTest(confirmDelete)} className="btn-danger flex-1">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Reassign modal */}
      {reassignTest && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setReassignTest(null)} />
          <div className="relative card max-w-lg w-full max-h-[90dvh] overflow-y-auto overflow-x-hidden animate-scale-in">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-lab-500/15"><RotateCcw size={20} className="accent-text" /></div>
              <div>
                <h3 className="font-display font-semibold text-main">Reassign Test</h3>
                <p className="text-xs text-muted">"{reassignTest.title}" — reset schedule, deadline, and students.</p>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="label flex items-center gap-1.5"><CalendarClock size={13} /> Visible from</label>
                <input className="input" type="datetime-local" value={reAvailableFrom} onChange={e => setReAvailableFrom(e.target.value)} />
                <p className="text-[11px] text-muted mt-1">Leave empty to show immediately.</p>
              </div>
              <div>
                <label className="label">New Deadline</label>
                <input className="input" type="datetime-local" value={reDeadline} onChange={e => setReDeadline(e.target.value)} />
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
                      style={reStudents.has(s.id) ? { background: 'linear-gradient(135deg,#43d9ff,#078bd1)' } : {}}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setReassignTest(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={doReassign} disabled={reassigning} className="btn-primary flex-1 disabled:opacity-60">
                <RotateCcw size={16} /> {reassigning ? 'Reassigning…' : 'Reassign Test'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
