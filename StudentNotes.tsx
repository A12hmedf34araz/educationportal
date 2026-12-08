import { useState, useRef, useMemo } from 'react';
import { StickyNote, Send, Pin, Paperclip, X, FileText, Trash2, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { uid, insertNote, deleteNote, fileToDataUrl, createNotification } from '../lib/db';
import { NoteAttachmentDisplay } from '../lib/AttachmentDisplay';



export default function StudentNotes() {
  const { db, user, refresh } = useAuth();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<{ name: string; data: string } | null>(null);
  const allNotesRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState('');

  const notes = useMemo(() => db.notes.filter(n => n.studentId === user?.studentId).sort((a, b) => b.createdAt - a.createdAt), [db.notes, user?.studentId]);
  const filteredNotes = notes.filter(n => !search || n.title.toLowerCase().includes(search.toLowerCase()));

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { toast.push('error', 'Note title is required.'); return; }
    if (!file) { toast.push('error', 'Please attach a file (PDF, Word, or image).'); return; }
    try {
      await insertNote({
        id: uid('note'), teacherId: user!.teacherId, studentId: user!.studentId!,
        senderRole: 'student', title: title.trim(), body: '', createdAt: Date.now(),
        attachmentName: file.name, attachmentData: file.data,
      });
      await createNotification(user!.teacherId, 'teacher', user!.teacherId, 'student', user!.studentId!, user!.studentName ?? 'Student', 'notes', `New note from ${user!.studentName ?? 'Student'}`, title.trim());
      setTitle(''); setFile(null);
      await refresh();
      toast.push('success', 'Note sent to your teacher.');
      setTimeout(() => allNotesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    } catch (err) {
      console.error('Note send error:', err);
      toast.push('error', 'Failed to send note. Please try again.');
    }
  };

  const remove = async (id: string) => {
    try {
      await deleteNote(id);
      await refresh();
      toast.push('success', 'Note deleted.');
    } catch {
      toast.push('error', 'Failed to delete note.');
    }
  };

  const handleFile = async (f: File) => {
    if (f.size > 25 * 1024 * 1024) { toast.push('error', 'File too large (max 25MB).'); return; }
    const data = await fileToDataUrl(f);
    setFile({ name: f.name, data });
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      <form onSubmit={send} className="card">
        <div className="flex items-center gap-2 mb-4">
          <StickyNote size={20} className="accent-text" />
          <h3 className="font-display font-semibold text-main text-lg">Send Note to {user?.teacherName ?? 'Teacher'}</h3>
        </div>
        <div className="space-y-3">
          <div>
            <label className="label">Note Title</label>
            <input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Question about Chapter 5" />
          </div>
          <div>
            <label className="label">Attach File (PDF, Word, or Image)</label>
            {file ? (
              <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: 'var(--surface-2)' }}>
                <FileText size={18} className="accent-text shrink-0" />
                <span className="text-sm text-main truncate flex-1">{file.name}</span>
                <button type="button" onClick={() => setFile(null)} className="p-1 rounded hover:bg-rose-500/10 text-muted hover:text-rose-500"><X size={14} /></button>
              </div>
            ) : (
              <label className="flex items-center gap-2 p-3 rounded-xl border-2 border-dashed cursor-pointer hover:border-lab-500 transition-colors" style={{ borderColor: 'var(--border)' }}>
                <Paperclip size={18} className="text-muted" />
                <span className="text-sm text-muted">Click to attach a file…</span>
                <input type="file" accept="image/*,application/pdf,.doc,.docx" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
              </label>
            )}
          </div>
          <button type="submit" className="btn-primary"><Send size={16} /> Send Note</button>
        </div>
      </form>

      <div className="card" ref={allNotesRef}>
        <h3 className="font-display font-semibold text-main mb-4">All Notes</h3>
        {notes.length > 0 && (
          <div className="relative mb-4">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search notes by title…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        )}
        {notes.length === 0 ? (
          <p className="text-sm text-muted py-6 text-center">No notes yet.</p>
        ) : (
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1 -mr-1">
            {filteredNotes.map(n => (
              <div key={n.id} className="rounded-xl p-4" style={{ background: n.senderRole === 'teacher' ? 'rgba(13,148,136,0.08)' : 'var(--surface-2)' }}>
                <div className="flex items-center gap-2">
                  <Pin size={14} className="accent-text shrink-0" />
                  <p className="text-sm font-semibold text-main flex-1">{n.title}</p>
                  {n.senderRole === 'student' && (
                    <button onClick={() => remove(n.id)} className="p-1.5 rounded-lg hover:bg-rose-500/10 text-muted hover:text-rose-500 transition-colors shrink-0"><Trash2 size={14} /></button>
                  )}
                </div>
                {n.attachmentName && (
                  <div className="mt-3">
                    <NoteAttachmentDisplay id={n.id} name={n.attachmentName} variant="dark" />
                  </div>
                )}
                <p className="text-xs text-muted mt-2">{n.senderRole === 'teacher' ? (user?.teacherName ?? 'Teacher') : 'You'} · {new Date(n.createdAt).toLocaleDateString()}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
