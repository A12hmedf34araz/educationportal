import { useState, useRef } from 'react';
import { StickyNote, Send, Trash2, Pin, ArrowLeft, Paperclip, X, FileText, Users, Check, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { uid, insertNote, deleteNote, fileToDataUrl, createNotification } from '../lib/db';
import { NoteAttachmentDisplay } from '../lib/AttachmentDisplay';
import Avatar from '../components/Avatar';



export default function TeacherNotes() {
  const { db, user, refresh } = useAuth();
  const toast = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [multiMode, setMultiMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<{ name: string; data: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState('');
  const [noteSearch, setNoteSearch] = useState('');
  const notesListRef = useRef<HTMLDivElement>(null);

  const selected = db.students.find(s => s.id === selectedId) ?? null;
  const notes = selectedId ? db.notes.filter(n => n.studentId === selectedId).sort((a, b) => b.createdAt - a.createdAt) : [];
  const filteredNotes = notes.filter(n => !noteSearch || n.title.toLowerCase().includes(noteSearch.toLowerCase()));

  const toggleStudent = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => setSelectedIds(new Set(db.students.map(s => s.id)));
  const selectNone = () => setSelectedIds(new Set());

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const recipients = multiMode ? Array.from(selectedIds) : (selected ? [selected.id] : []);
    if (recipients.length === 0) {
      toast.push('error', multiMode ? 'Select at least one student.' : 'Select a student first.');
      return;
    }
    if (!title.trim()) { toast.push('error', 'Note title is required.'); return; }
    if (!file) { toast.push('error', 'Please attach a file (PDF, Word, or image).'); return; }
    setSending(true);
    try {
      for (const sid of recipients) {
        const student = db.students.find(s => s.id === sid);
        if (!student) continue;
        await insertNote({
          id: uid('note'), teacherId: user!.teacherId, studentId: sid,
          senderRole: 'teacher', title: title.trim(), body: '', createdAt: Date.now(),
          attachmentName: file.name, attachmentData: file.data,
        });
        await createNotification(user!.teacherId, 'student', sid, 'teacher', user!.teacherId, user!.teacherName, 'notes', `${student.name}, new note: ${title.trim()}`, file.name);
      }
      setTitle(''); setFile(null);
      if (multiMode) setSelectedIds(new Set());
      await refresh();
      const count = recipients.length;
      toast.push('success', count === 1 ? `Note sent to ${db.students.find(s => s.id === recipients[0])?.name}.` : `Note sent to ${count} students.`);
      setTimeout(() => notesListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    } catch (err) {
      console.error('Note send error:', err);
      toast.push('error', 'Failed to send note. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleFile = async (f: File) => {
    if (f.size > 25 * 1024 * 1024) { toast.push('error', 'File too large (max 25MB).'); return; }
    const data = await fileToDataUrl(f);
    setFile({ name: f.name, data });
  };

  const remove = async (id: string) => {
    await deleteNote(id);
    await refresh();
    toast.push('success', 'Note deleted.');
  };

  if (db.students.length === 0) {
    return (
      <div className="card text-center py-12">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--surface-2)' }}>
          <StickyNote size={28} className="text-muted" />
        </div>
        <p className="font-display font-semibold text-main">No students yet</p>
        <p className="text-sm text-muted mt-1">Add students first to send them notes.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-4">
        {/* Student list */}
        <div className={`card ${selectedId && !multiMode ? 'hidden md:block' : ''}`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <StickyNote size={18} className="accent-text" />
              <h3 className="font-display font-semibold text-main">Students</h3>
            </div>
            <button
              onClick={() => { setMultiMode(m => !m); setSelectedId(null); setSelectedIds(new Set()); }}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${multiMode ? 'text-white' : 'hover:bg-[var(--surface-2)] text-muted'}`}
              style={multiMode ? { background: 'var(--accent)' } : undefined}
              title={multiMode ? 'Switch to single-student view' : 'Send to multiple students'}
            >
              <Users size={14} />
              {multiMode ? 'Multi' : 'Multi-send'}
            </button>
          </div>

          {multiMode && (
            <div className="flex gap-2 mb-3 text-xs">
              <button onClick={selectAll} className="px-2.5 py-1 rounded-lg hover:bg-[var(--surface-2)] text-muted transition-colors">Select all</button>
              <button onClick={selectNone} className="px-2.5 py-1 rounded-lg hover:bg-[var(--surface-2)] text-muted transition-colors">Clear</button>
              <span className="ml-auto text-muted font-medium">{selectedIds.size} selected</span>
            </div>
          )}

          <div className="relative mb-3">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9 text-xs" placeholder="Search students…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          <div className="space-y-2 max-h-[55vh] overflow-y-auto">
            {db.students.filter(s => !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.rollNumber.toLowerCase().includes(search.toLowerCase())).map(s => {
              const noteCount = db.notes.filter(n => n.studentId === s.id).length;
              const isSelected = multiMode ? selectedIds.has(s.id) : selectedId === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => {
                    if (multiMode) toggleStudent(s.id);
                    else setSelectedId(s.id);
                  }}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-colors ${isSelected ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-2)]'}`}
                >
                  {multiMode && (
                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${isSelected ? 'border-transparent' : ''}`} style={isSelected ? { background: 'var(--accent)' } : { borderColor: 'var(--border)' }}>
                      {isSelected && <Check size={12} className="text-white" />}
                    </div>
                  )}
                  <Avatar name={s.name} avatarUrl={s.avatarUrl} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-main truncate">{s.name}</p>
                    <p className="text-xs text-muted">{noteCount} note{noteCount === 1 ? '' : 's'}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes panel */}
        {multiMode ? (
          <div className="space-y-4">
            <div className="card">
              <div className="flex items-center gap-3 mb-4 pb-4 border-b" style={{ borderColor: 'var(--border)' }}>
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--accent-soft)' }}>
                  <Users size={20} className="accent-text" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-main">Send to {selectedIds.size} student{selectedIds.size === 1 ? '' : 's'}</p>
                  <p className="text-xs text-muted">Each student gets their own copy of this note</p>
                </div>
              </div>

              <form onSubmit={send} className="space-y-3">
                <div>
                  <label className="label">Note Title</label>
                  <input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Chapter 5 Important Notes" />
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
                <button type="submit" disabled={sending || selectedIds.size === 0} className="btn-primary disabled:opacity-50">
                  {sending ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Send size={16} /> Send to {selectedIds.size} student{selectedIds.size === 1 ? '' : 's'}</>}
                </button>
              </form>
            </div>
            {selectedIds.size === 0 && (
              <div className="card items-center justify-center text-center p-8 hidden md:flex">
                <div>
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--surface-2)' }}><Users size={28} className="text-muted" /></div>
                  <p className="text-sm text-muted">Select students from the list to send a note to multiple recipients</p>
                </div>
              </div>
            )}
          </div>
        ) : selected ? (
          <div className="space-y-4">
            <div className="card">
              <div className="flex items-center gap-3 mb-4 pb-4 border-b" style={{ borderColor: 'var(--border)' }}>
                <button onClick={() => setSelectedId(null)} className="md:hidden p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted"><ArrowLeft size={18} /></button>
                <Avatar name={selected.name} avatarUrl={selected.avatarUrl} size={40} />
                <div><p className="text-sm font-semibold text-main">{selected.name}</p><p className="text-xs text-muted font-mono">{selected.rollNumber}</p></div>
              </div>

              {/* Send form */}
              <form onSubmit={send} className="space-y-3">
                <div>
                  <label className="label">Note Title</label>
                  <input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Chapter 5 Important Notes" />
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
                <button type="submit" disabled={sending} className="btn-primary disabled:opacity-50">
                  {sending ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Send size={16} /> Send Note</>}
                </button>
              </form>
            </div>

            {/* All Notes container */}
            <div ref={notesListRef} className="card">
              <h4 className="font-display font-semibold text-main mb-4">All Notes</h4>
              {notes.length > 0 && (
                <div className="relative mb-4">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                  <input className="input pl-9 text-xs" placeholder="Search notes by title…" value={noteSearch} onChange={e => setNoteSearch(e.target.value)} />
                </div>
              )}
              {notes.length === 0 ? (
                <p className="text-sm text-muted text-center py-4">No notes yet.</p>
              ) : filteredNotes.length === 0 ? (
                <p className="text-sm text-muted text-center py-4">No notes match your search.</p>
              ) : (
                <div className="space-y-3 max-h-[40vh] overflow-y-auto">
                  {filteredNotes.map(n => (
                    <div key={n.id} className="rounded-xl p-4" style={{ background: n.senderRole === 'teacher' ? 'rgba(13,148,136,0.08)' : 'var(--surface-2)' }}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Pin size={14} className="accent-text shrink-0" />
                          <p className="text-sm font-semibold text-main">{n.title}</p>
                        </div>
                        <button onClick={() => remove(n.id)} className="p-1.5 rounded-lg hover:bg-rose-500/10 text-muted hover:text-rose-500 transition-colors shrink-0"><Trash2 size={14} /></button>
                      </div>
                      {n.attachmentName && (
                        <div className="mt-3">
                          <NoteAttachmentDisplay id={n.id} name={n.attachmentName} variant="dark" />
                        </div>
                      )}
                      <p className="text-xs text-muted mt-2">{n.senderRole === 'teacher' ? 'You' : selected.name} · {new Date(n.createdAt).toLocaleDateString()}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="hidden md:flex card items-center justify-center text-center p-8">
            <div>
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--surface-2)' }}><StickyNote size={28} className="text-muted" /></div>
              <p className="text-sm text-muted">Select a student to send notes</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
