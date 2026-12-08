import { useState } from 'react';
import { Download, Eye, Trash2, GraduationCap, CheckCircle2, Clock, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { downloadDataUrl, getSubmissionFileData, getSubmissionFeedbackFileData, updateSubmission, deleteSubmission, clearAllSubmissions, createNotification, type Submission } from '../lib/db';
import Avatar from '../components/Avatar';
import FileUpload, { Modal } from '../components/FileUpload';

export default function TeacherSubmissions() {
  const { db, user, refresh } = useAuth();
  const toast = useToast();
  const [viewing, setViewing] = useState<Submission | null>(null);
  const [viewingFileData, setViewingFileData] = useState<string | null>(null);
  const [viewingFeedbackData, setViewingFeedbackData] = useState<string | null>(null);
  const [loadingFile, setLoadingFile] = useState(false);
  const [grading, setGrading] = useState<Submission | null>(null);
  const [marksObtained, setMarksObtained] = useState('');
  const [marksTotal, setMarksTotal] = useState('');
  const [note, setNote] = useState('');
  const [feedbackFile, setFeedbackFile] = useState<{ name: string; data: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const startViewing = async (s: Submission) => {
    setViewing(s);
    setViewingFileData(null);
    setViewingFeedbackData(null);
    setLoadingFile(true);
    try {
      const data = await getSubmissionFileData(s.id);
      setViewingFileData(data);
      if (s.feedbackFileName) {
        const fbData = await getSubmissionFeedbackFileData(s.id);
        setViewingFeedbackData(fbData);
      }
    } catch {
      toast.push('error', 'Failed to load file.');
    } finally {
      setLoadingFile(false);
    }
  };

  const startGrading = (s: Submission) => {
    setGrading(s);
    setMarksObtained(s.marksObtained?.toString() ?? '');
    setMarksTotal(s.marksTotal?.toString() ?? '');
    setNote(s.feedbackNote ?? '');
    setFeedbackFile(null);
  };

  const saveGrade = async () => {
    if (!grading) return;
    const obt = parseFloat(marksObtained);
    const tot = parseFloat(marksTotal);
    if (isNaN(obt) || obt < 0) { toast.push('error', 'Obtained marks must be a valid number.'); return; }
    if (isNaN(tot) || tot <= 0) { toast.push('error', 'Total marks must be a valid number greater than 0.'); return; }
    if (obt > tot) { toast.push('error', 'Obtained marks cannot exceed total marks.'); return; }
    setSaving(true);
    const updated: Submission = {
      ...grading, status: 'graded', marksObtained: obt, marksTotal: tot,
      feedbackNote: note.trim() || undefined,
      feedbackFileName: feedbackFile?.name, feedbackFileData: feedbackFile?.data,
      gradedAt: Date.now(),
    };
    try {
      await updateSubmission(updated);
      await createNotification(user!.teacherId, 'student', grading.studentId, 'teacher', user!.teacherId, user!.teacherName, 'marks', `${grading.studentName}, marks uploaded: ${grading.testTitle}`, `You scored ${obt}/${tot}`);
      await refresh();
      setGrading(null);
      toast.push('success', `Graded ${grading.studentName} — ${obt}/${tot}.`);
    } catch {
      toast.push('error', 'Failed to save grade.');
    } finally {
      setSaving(false);
    }
  };

  const removeSubmission = async (s: Submission) => {
    try {
      await deleteSubmission(s.id);
      await refresh();
      toast.push('success', 'Submission removed.');
    } catch {
      toast.push('error', 'Failed to remove submission.');
    }
  };

  const clearAll = async () => {
    try {
      await clearAllSubmissions(user!.teacherId);
      await refresh();
      setConfirmClear(false);
      toast.push('success', 'All submission logs cleared.');
    } catch {
      toast.push('error', 'Failed to clear submissions.');
    }
  };

  const isImage = (dataUrl: string) => dataUrl.startsWith('data:image/');

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="card">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <GraduationCap size={20} className="accent-text" />
            <h3 className="font-display font-semibold text-main text-lg">Student Submissions</h3>
          </div>
          {db.submissions.length > 0 && (
            <button onClick={() => setConfirmClear(true)} className="btn-ghost !text-rose-500 hover:!border-rose-500">
              <Trash2 size={15} /> Clear All
            </button>
          )}
        </div>

        {db.submissions.length === 0 ? (
          <p className="text-sm text-muted py-8 text-center">No submissions received yet.</p>
        ) : (
          <>
          <div className="relative mb-3">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9 text-xs" placeholder="Search by student name, roll number, or test title…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="overflow-x-auto -mx-5 px-5">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-center text-xs text-muted uppercase tracking-wider border-b" style={{ borderColor: 'var(--border)' }}>
                  <th className="py-3 px-3 font-semibold text-left">Student</th>
                  <th className="py-3 px-3 font-semibold">Roll No.</th>
                  <th className="py-3 px-3 font-semibold text-left">Test</th>
                  <th className="py-3 px-3 font-semibold">Submitted</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 px-3 font-semibold text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {db.submissions.filter(s => !search || s.studentName.toLowerCase().includes(search.toLowerCase()) || s.rollNumber.toLowerCase().includes(search.toLowerCase()) || s.testTitle.toLowerCase().includes(search.toLowerCase())).slice().sort((a, b) => b.submittedAt - a.submittedAt).map(s => (
                  <tr key={s.id} className="border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
                    <td className="py-3 px-3 font-medium text-main text-left">{s.studentName}</td>
                    <td className="py-3 px-3 text-muted font-mono text-xs text-center">{s.rollNumber}</td>
                    <td className="py-3 px-3 text-muted max-w-[200px] truncate text-left">{s.testTitle}</td>
                    <td className="py-3 px-3 text-muted whitespace-nowrap text-center">{new Date(s.submittedAt).toLocaleDateString()}</td>
                    <td className="py-3 px-3 text-center">
                      {s.status === 'graded'
                        ? <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-500"><CheckCircle2 size={11} /> {s.marksObtained}/{s.marksTotal}</span>
                        : <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-500"><Clock size={11} /> Pending</span>}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button onClick={() => startViewing(s)} className="btn-ghost !px-2.5 !py-1.5" title="View answer sheet"><Eye size={15} /></button>
                        <button onClick={async () => { const data = await getSubmissionFileData(s.id); if (data) downloadDataUrl(data, s.fileName); }} className="btn-ghost !px-2.5 !py-1.5" title="Download"><Download size={15} /></button>
                        <button onClick={() => startGrading(s)} className="btn-primary !px-2.5 !py-1.5" title="Grade"><GraduationCap size={15} /></button>
                        <button onClick={() => removeSubmission(s)} className="btn-ghost !px-2.5 !py-1.5 hover:!border-rose-500 hover:!text-rose-500" title="Delete"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* View answer sheet modal */}
      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Answer Sheet" wide>
        {viewing && (
          <div>
            <div className="flex items-center gap-3 mb-4 p-3 rounded-xl" style={{ background: 'var(--surface-2)' }}>
              <Avatar name={viewing.studentName} avatarUrl={db.students.find(s => s.id === viewing.studentId)?.avatarUrl} size={40} />
              <div className="flex-1">
                <p className="text-sm font-semibold text-main">{viewing.studentName} · {viewing.rollNumber}</p>
                <p className="text-xs text-muted">{viewing.testTitle}</p>
              </div>
              <button onClick={async () => { if (viewingFileData) downloadDataUrl(viewingFileData, viewing.fileName); }} className="btn-ghost">
                <Download size={15} /> Download
              </button>
            </div>
            {loadingFile ? (
              <div className="rounded-xl border p-12 text-center" style={{ borderColor: 'var(--border)' }}>
                <p className="text-sm text-muted">Loading file…</p>
              </div>
            ) : viewingFileData ? (
              <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'var(--border)' }}>
                {isImage(viewingFileData)
                  ? <img src={viewingFileData} alt="answer sheet" className="w-full" />
                  : <iframe src={viewingFileData} title="answer sheet" className="w-full h-[60vh]" />}
              </div>
            ) : (
              <div className="rounded-xl border p-12 text-center" style={{ borderColor: 'var(--border)' }}>
                <p className="text-sm text-muted">Failed to load file.</p>
              </div>
            )}
            {viewing.status === 'graded' && (
              <div className="mt-4 p-4 rounded-xl" style={{ background: 'var(--surface-2)' }}>
                <p className="text-sm font-semibold text-main mb-1">Grade: {viewing.marksObtained}/{viewing.marksTotal}</p>
                {viewing.feedbackNote && <p className="text-sm text-muted">{viewing.feedbackNote}</p>}
                {viewing.feedbackFileName && (
                  <button onClick={async () => { if (viewingFeedbackData) downloadDataUrl(viewingFeedbackData, viewing.feedbackFileName!); }} className="btn-ghost mt-3">
                    <Download size={15} /> Graded sheet
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Grading modal */}
      <Modal open={!!grading} onClose={() => setGrading(null)} title="Grade Submission">
        {grading && (
          <div className="space-y-4">
            <div className="p-3 rounded-xl" style={{ background: 'var(--surface-2)' }}>
              <p className="text-sm font-semibold text-main">{grading.studentName} · {grading.rollNumber}</p>
              <p className="text-xs text-muted">{grading.testTitle}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Obtained Marks</label>
                <input className="input" type="number" step="0.01" min={0} value={marksObtained} onChange={e => setMarksObtained(e.target.value)} placeholder="e.g. 85.5" />
              </div>
              <div>
                <label className="label">Total Marks</label>
                <input className="input" type="number" step="0.01" min={1} value={marksTotal} onChange={e => setMarksTotal(e.target.value)} placeholder="e.g. 100" />
              </div>
            </div>
            <div>
              <label className="label">Feedback Note (optional)</label>
              <textarea className="input min-h-[80px] resize-y" value={note} onChange={e => setNote(e.target.value)} placeholder="Comments for the student…" />
            </div>
            <FileUpload
              accept="application/pdf"
              acceptLabel="PDF only"
              label="Graded / Corrected PDF (optional)"
              onUploaded={(_f, data) => setFeedbackFile({ name: _f.name, data })}
              currentFileName={feedbackFile?.name}
            />
            <button onClick={saveGrade} disabled={saving} className="btn-primary w-full disabled:opacity-60">
              <CheckCircle2 size={16} /> {saving ? 'Saving…' : 'Save Grade'}
            </button>
          </div>
        )}
      </Modal>

      {/* Clear confirm */}
      {confirmClear && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmClear(false)} />
          <div className="relative card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-500/15"><Trash2 size={20} className="text-rose-500" /></div>
              <h3 className="font-display font-semibold text-main">Clear all submissions?</h3>
            </div>
            <p className="text-sm text-muted mb-5">This will permanently remove every student submission log. This cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmClear(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={clearAll} className="btn-danger flex-1">Clear All</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
