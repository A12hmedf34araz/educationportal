import { useState } from 'react';
import { Upload, Send, AlertCircle, Clock, FileText, Trash2, CheckCircle2, AlertTriangle, Download } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { uid, insertSubmission, deleteSubmission, getSubmissionFileData, downloadDataUrl, createNotification, type Submission } from '../lib/db';
import FileUpload from '../components/FileUpload';

function formatDeadline(ms: number): string {
  return new Date(ms).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function StudentSubmit() {
  const { db, user, refresh } = useAuth();
  const toast = useToast();
  const [testId, setTestId] = useState('');
  const [file, setFile] = useState<{ name: string; data: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Submission | null>(null);

  const myTestIds = new Set(db.testAssignments.filter(a => a.studentId === user?.studentId).map(a => a.testId));
  const activeTests = db.tests.filter(t => t.active && myTestIds.has(t.id));
  const availableTests = activeTests.filter(t => !t.deadline || Date.now() < t.deadline);
  const mySubmittedTests = db.submissions.filter(s => s.studentId === user?.studentId);
  const submittedTestIds = new Set(mySubmittedTests.map(s => s.testId));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testId) { toast.push('error', 'Please select a test.'); return; }
    if (!file) { toast.push('error', 'Please upload your solved answer sheet.'); return; }
    const test = db.tests.find(t => t.id === testId);
    if (!test) { toast.push('error', 'Selected test no longer exists.'); return; }
    if (test.deadline && Date.now() > test.deadline) { toast.push('error', 'The deadline for this test has passed.'); return; }
    if (db.submissions.some(s => s.studentId === user?.studentId && s.testId === testId)) {
      toast.push('error', 'You have already submitted this test.'); return;
    }
    setSaving(true);
    const sub: Submission = {
      id: uid('s'), teacherId: user!.teacherId, studentId: user!.studentId!,
      studentName: user!.studentName!, rollNumber: user!.rollNumber!,
      testId, testTitle: test.title, fileName: file.name, fileData: file.data,
      submittedAt: Date.now(), status: 'pending',
    };
    try {
      await insertSubmission(sub);
      await createNotification(user!.teacherId, 'teacher', user!.teacherId, 'student', user!.studentId!, user!.studentName ?? 'Student', 'submission', `Test submitted: ${test.title}`, `By ${user!.studentName} · ${user!.rollNumber}`);
      await refresh();
      setFile(null); setTestId('');
      toast.push('success', `Submitted "${test.title}" — check "Submitted Tests" below.`);
    } catch {
      toast.push('error', 'Failed to submit. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const removeSubmission = async (s: Submission) => {
    try {
      await deleteSubmission(s.id);
      await refresh();
      setConfirmDelete(null);
      toast.push('success', 'Submission deleted.');
    } catch {
      toast.push('error', 'Failed to delete submission.');
    }
  };

  const downloadSubmission = async (s: Submission) => {
    const data = await getSubmissionFileData(s.id);
    if (data) downloadDataUrl(data, s.fileName);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* === Submit form === */}
      <form onSubmit={submit} className="card max-w-2xl mx-auto">
        <div className="flex items-center gap-2 mb-5">
          <Upload size={20} className="accent-text" />
          <h3 className="font-display font-semibold text-main text-lg">Submit Solved Answer Sheet</h3>
        </div>
        <div className="space-y-4">
          <div>
            <label className="label">Test</label>
            {availableTests.length === 0 ? (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 text-amber-500 text-sm">
                <AlertCircle size={16} />
                {activeTests.length > 0
                  ? 'All your assigned tests have expired deadlines.'
                  : 'No active tests assigned to you right now.'}
              </div>
            ) : (
              <select className="input" value={testId} onChange={e => setTestId(e.target.value)}>
                <option value="">Select a test…</option>
                {availableTests.filter(t => !submittedTestIds.has(t.id)).map(t => (
                  <option key={t.id} value={t.id}>{t.title} (Ch {t.chapterNumber}){t.deadline ? ` — due ${formatDeadline(t.deadline)}` : ''}</option>
                ))}
              </select>
            )}
          </div>
          {testId && (() => {
            const t = activeTests.find(t => t.id === testId);
            if (t?.deadline) {
              return (
                <div className="flex items-center gap-2 text-xs text-amber-500 px-3 py-2 rounded-lg bg-amber-500/10">
                  <Clock size={13} /> Deadline: {formatDeadline(t.deadline)}
                </div>
              );
            }
            return null;
          })()}
          <FileUpload
            accept="application/pdf,image/*"
            acceptLabel="PDF or scanned images"
            label="Solved Answer Sheet"
            onUploaded={(_f, data) => setFile({ name: _f.name, data })}
            currentFileName={file?.name}
          />
          <button type="submit" disabled={saving || availableTests.length === 0} className="btn-primary w-full disabled:opacity-60">
            <Send size={16} /> {saving ? 'Submitting…' : 'Submit Answer Sheet'}
          </button>
        </div>
      </form>

      {/* === Submitted Tests container === */}
      <div className="card max-w-2xl mx-auto">
        <div className="flex items-center gap-2 mb-4">
          <CheckCircle2 size={20} className="text-emerald-500" />
          <h3 className="font-display font-semibold text-main text-lg">Submitted Tests ({mySubmittedTests.length})</h3>
        </div>
        {mySubmittedTests.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: 'var(--surface-2)' }}>
              <FileText size={26} className="text-muted" />
            </div>
            <p className="text-sm text-muted">No submitted tests yet. Your submitted tests will appear here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {mySubmittedTests.map(s => (
              <div key={s.id} className="rounded-xl p-4 border flex items-start justify-between gap-3" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-main">{s.testTitle}</p>
                    {s.status === 'graded' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-500">
                        <CheckCircle2 size={10} /> Graded
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-500">
                        <Clock size={10} /> Pending
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted mt-1">Submitted {new Date(s.submittedAt).toLocaleString()}</p>
                  {s.status === 'graded' && s.marksTotal != null && (
                    <p className="text-xs text-emerald-500 mt-1 font-semibold">Marks: {s.marksObtained}/{s.marksTotal}</p>
                  )}
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => downloadSubmission(s)} className="btn-ghost text-xs !py-1.5 !px-3">
                      <Download size={13} /> Download
                    </button>
                  </div>
                </div>
                <button
                  onClick={() => setConfirmDelete(s)}
                  className="p-2 rounded-lg hover:bg-rose-500/10 text-muted hover:text-rose-500 transition-colors shrink-0"
                  title="Delete submission"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* === Delete confirmation === */}
      {confirmDelete && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmDelete(null)} />
          <div className="relative card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-500/15">
                <AlertTriangle size={20} className="text-rose-500" />
              </div>
              <h3 className="font-display font-semibold text-main">Delete submission?</h3>
            </div>
            <p className="text-sm text-muted mb-5">
              "{confirmDelete.testTitle}" submission will be permanently deleted. Your teacher will also no longer see it.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={() => removeSubmission(confirmDelete)} className="btn-danger flex-1">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
