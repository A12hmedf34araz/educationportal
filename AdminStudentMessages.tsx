import { useState, useRef, useEffect } from 'react';
import { Mail, Send, ArrowLeft, Paperclip, Pencil, Trash2, X, Smile, Trash, Search, FileText, Loader2, Users, Check, CheckCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  uid, insertAdminStudentMessage, updateAdminStudentMessage, deleteAdminStudentMessage,
  deleteAdminStudentMessageForMe, deleteAllAdminStudentMessagesForMe,
  fileToDataUrl, formatMsgTime, createNotification, getAdminStudentMessageAttachment, downloadDataUrl,
  type AdminStudentMessage,
} from '../lib/db';
import { AttachmentDisplay } from '../lib/AttachmentDisplay';
import Avatar, { formatLastSeen } from '../components/Avatar';

function AdminStudentAttachmentDisplay({ id, name }: { id: string; name: string }) {
  const [data, setData] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    getAdminStudentMessageAttachment(id).then(d => { if (active) { setData(d); setLoading(false); } });
    return () => { active = false; };
  }, [id]);
  if (loading) return <div className="flex items-center gap-2 text-xs opacity-60 py-1"><Loader2 size={14} className="animate-spin" /> Loading…</div>;
  if (!data) return null;
  if (data.startsWith('data:image/')) {
    return <img src={data} alt={name} className="rounded-lg max-w-full max-h-48 cursor-pointer" onClick={() => downloadDataUrl(data, name)} />;
  }
  return (
    <button onClick={() => downloadDataUrl(data, name)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs" style={{ background: 'rgba(255,255,255,0.15)' }}>
      <FileText size={14} /> {name}
    </button>
  );
}

const EMOJIS = ['😀','😂','😍','👍','👏','🎉','🔥','💯','🤔','😢','😮','🙌','✅','❌','📝','📚','🧪','🔬','💡','⭐','🙏','💪','🎯','✨'];

export default function AdminStudentMessages() {
  const { db, user, refresh } = useAuth();
  const toast = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState<{ name: string; data: string } | null>(null);
  const [showEmojis, setShowEmojis] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<AdminStudentMessage | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [search, setSearch] = useState('');
  const [multiSelect, setMultiSelect] = useState(false);
  const [recipients, setRecipients] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const selected = db.students.find(s => s.id === selectedId) ?? null;
  const messages = selectedId
    ? db.adminStudentMessages.filter(m => m.studentId === selectedId && !m.deletedForAdmin).sort((a, b) => a.sentAt - b.sentAt)
    : [];

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !attachment) return;
    if (!selected || !user?.adminId) return;
    try {
      await insertAdminStudentMessage({
        id: uid('asmsg'), adminId: user.adminId, studentId: selected.id,
        teacherId: selected.teacherId, body: text.trim(), sentAt: Date.now(),
        attachmentName: attachment?.name ?? null, attachmentData: attachment?.data ?? null, attachmentPath: null,
      });
      await createNotification(
        selected.teacherId, 'student', selected.id, 'admin',
        user.adminId, user.adminName ?? 'Admin', 'message',
        `${selected.name}, new message from ${user.adminName ?? 'Admin'}`,
        text.trim() || (attachment ? `📎 ${attachment.name}` : ''),
      );
      setText(''); setAttachment(null); setShowEmojis(false);
      await refresh();
    } catch {
      toast.push('error', 'Failed to send message.');
    }
  };

  const broadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !attachment) return;
    if (recipients.size === 0 || !user?.adminId) return;
    setSending(true);
    const body = text.trim();
    const ts = Date.now();
    try {
      await Promise.all([...recipients].map(sid => {
        const stu = db.students.find(s => s.id === sid);
        if (!stu) return Promise.resolve();
        return insertAdminStudentMessage({
          id: uid('asmsg'), adminId: user.adminId, studentId: sid,
          teacherId: stu.teacherId, body, sentAt: ts,
          attachmentName: attachment?.name ?? null, attachmentData: attachment?.data ?? null, attachmentPath: null,
        }).then(() => createNotification(
          stu.teacherId, 'student', sid, 'admin',
          user.adminId, user.adminName ?? 'Admin', 'message',
          `${stu.name}, new message from ${user.adminName ?? 'Admin'}`,
          body || (attachment ? `📎 ${attachment.name}` : ''),
        ));
      }));
      toast.push('success', `Message sent to ${recipients.size} student${recipients.size > 1 ? 's' : ''}.`);
      setText(''); setAttachment(null); setShowEmojis(false);
      setRecipients(new Set());
      setMultiSelect(false);
      await refresh();
    } catch {
      toast.push('error', 'Failed to send to some students.');
    } finally {
      setSending(false);
    }
  };

  const toggleRecipient = (id: string) => {
    setRecipients(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const selectAll = () => setRecipients(new Set(filteredStudents.map(s => s.id)));

  const handleFile = async (file: File) => {
    if (file.size > 25 * 1024 * 1024) { toast.push('error', 'File too large (max 25MB).'); return; }
    const data = await fileToDataUrl(file);
    setAttachment({ name: file.name, data });
  };

  const startEdit = (m: AdminStudentMessage) => { setEditingId(m.id); setEditText(m.body); };
  const saveEdit = async () => {
    if (!editingId || !editText.trim()) return;
    await updateAdminStudentMessage(editingId, editText.trim());
    setEditingId(null); setEditText('');
    await refresh();
  };
  const remove = async () => {
    if (!confirmDelete) return;
    await deleteAdminStudentMessage(confirmDelete.id);
    setConfirmDelete(null);
    await refresh();
  };
  const removeForMe = async () => {
    if (!confirmDelete) return;
    await deleteAdminStudentMessageForMe(confirmDelete.id, 'admin');
    setConfirmDelete(null);
    await refresh();
  };
  const removeAll = async () => {
    if (!selected || !user?.adminId) return;
    await deleteAllAdminStudentMessagesForMe(user.adminId, selected.id, 'admin');
    setConfirmDeleteAll(false);
    await refresh();
  };

  const filteredStudents = db.students.filter(s =>
    !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.rollNumber.toLowerCase().includes(search.toLowerCase())
  );

  if (db.students.length === 0) {
    return (
      <div className="card text-center py-12">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--surface-2)' }}>
          <Mail size={28} className="text-muted" />
        </div>
        <p className="font-display font-semibold text-main">No students yet</p>
        <p className="text-sm text-muted mt-1">Students will appear here once teachers add them.</p>
      </div>
    );
  }

  return (
    <div className="card animate-fade-in overflow-hidden !p-0">
      <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] h-[calc(100dvh-5.5rem)] md:h-[calc(100dvh-8.5rem)] min-h-0">
        {/* Student list */}
        <div className={`border-r overflow-y-auto ${selectedId && !multiSelect ? 'hidden md:block' : ''}`} style={{ borderColor: 'var(--border)' }}>
          <div className="p-3 sm:p-4 border-b sticky top-0" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display font-semibold text-main flex items-center gap-2">
                <Mail size={18} className="accent-text" /> Students
              </h3>
              <button
                onClick={() => { setMultiSelect(m => !m); setRecipients(new Set()); setSelectedId(null); }}
                className={`p-1.5 rounded-lg transition-colors ${multiSelect ? 'bg-[var(--accent-soft)] accent-text' : 'hover:bg-[var(--surface-2)] text-muted'}`}
                title="Send to multiple students"
              >
                <Users size={16} />
              </button>
            </div>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input className="input pl-9 text-xs" placeholder="Search students…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            {multiSelect && (
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-muted">Select students to broadcast</p>
                <button onClick={selectAll} className="flex items-center gap-1 text-xs accent-text hover:underline shrink-0">
                  <CheckCheck size={14} /> Select all
                </button>
              </div>
            )}
          </div>
          {filteredStudents.map(s => {
            const lastMsg = db.adminStudentMessages.filter(m => m.studentId === s.id && !m.deletedForAdmin).sort((a, b) => b.sentAt - a.sentAt)[0];
            const isPicked = recipients.has(s.id);
            return (
              <button
                key={s.id}
                onClick={() => multiSelect ? toggleRecipient(s.id) : setSelectedId(s.id)}
                className={`w-full flex items-center gap-3 p-3.5 text-left border-b transition-colors ${multiSelect && isPicked ? 'bg-[var(--accent-soft)]' : !multiSelect && selectedId === s.id ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--surface-2)]'}`}
                style={{ borderColor: 'var(--border)' }}
              >
                {multiSelect && (
                  <div className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border-2 transition-colors ${isPicked ? 'bg-lab-500 border-lab-500' : 'border-[var(--border)]'}`}>
                    {isPicked && <Check size={12} className="text-white" />}
                  </div>
                )}
                <Avatar name={s.name} avatarUrl={s.avatarUrl} size={40} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-main truncate">{s.name}</p>
                  <p className="text-xs text-muted truncate">{lastMsg ? (lastMsg.attachmentName ? `📎 ${lastMsg.attachmentName}` : lastMsg.body) : 'No messages yet'}</p>
                </div>
                {!multiSelect && lastMsg && <span className="text-[10px] text-muted shrink-0">{new Date(lastMsg.sentAt).toLocaleDateString()}</span>}
              </button>
            );
          })}
        </div>

        {/* Right panel */}
        {multiSelect ? (
          <div className="flex flex-col min-h-0 h-full overflow-hidden">
            <div className="p-3 sm:p-4 border-b flex items-center gap-3" style={{ borderColor: 'var(--border)' }}>
              <button onClick={() => setMultiSelect(false)} className="md:hidden p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted"><ArrowLeft size={18} /></button>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--accent-soft)]"><Users size={18} className="accent-text" /></div>
              <div>
                <p className="text-sm font-semibold text-main">Broadcast to Students</p>
                <p className="text-xs text-muted">{recipients.size} student{recipients.size !== 1 ? 's' : ''} selected</p>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4">
              {recipients.size === 0 ? (
                <div className="text-center py-12">
                  <Users size={36} className="mx-auto text-muted mb-3" />
                  <p className="text-sm text-muted">Select students from the list to send one message to many.</p>
                </div>
              ) : (
                <div className="space-y-2 mb-4">
                  <p className="text-xs font-semibold text-muted">Sending to:</p>
                  <div className="flex flex-wrap gap-2">
                    {[...recipients].map(sid => {
                      const s = db.students.find(x => x.id === sid);
                      if (!s) return null;
                      return (
                        <span key={sid} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs" style={{ background: 'var(--surface-2)' }}>
                          {s.name}
                          <button onClick={() => toggleRecipient(sid)} className="text-muted hover:text-rose-500"><X size={12} /></button>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {attachment && (
              <div className="shrink-0 px-3 sm:px-4 py-2 border-t flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
                <span className="text-xs text-muted truncate flex-1">📎 {attachment.name}</span>
                <button onClick={() => setAttachment(null)} className="p-1 rounded hover:bg-[var(--surface-2)] text-muted"><X size={14} /></button>
              </div>
            )}

            {showEmojis && (
              <div className="shrink-0 px-3 sm:px-4 py-2 border-t flex flex-wrap gap-1" style={{ borderColor: 'var(--border)' }}>
                {EMOJIS.map(e => <button key={e} onClick={() => { setText(t => t + e); setShowEmojis(false); }} className="text-xl p-1 rounded hover:bg-[var(--surface-2)]">{e}</button>)}
              </div>
            )}

            <form onSubmit={broadcast} className="shrink-0 p-2 sm:p-3 border-t flex gap-1.5 sm:gap-2 items-end" style={{ borderColor: 'var(--border)' }}>
              <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
              <div className="flex gap-1 shrink-0">
                <button type="button" onClick={() => fileRef.current?.click()} className="p-2 sm:p-2.5 rounded-xl hover:bg-[var(--surface-2)] text-muted transition-colors" title="Attach file"><Paperclip size={18} /></button>
                <button type="button" onClick={() => setShowEmojis(s => !s)} className="p-2 sm:p-2.5 rounded-xl hover:bg-[var(--surface-2)] text-muted transition-colors" title="Emojis"><Smile size={18} /></button>
              </div>
              <input className="input flex-1 min-w-0" value={text} onChange={e => setText(e.target.value)} placeholder="Type a message to broadcast…" />
              <button type="submit" disabled={(!text.trim() && !attachment) || recipients.size === 0 || sending} className="btn-primary disabled:opacity-50 shrink-0 min-w-10 h-10 flex items-center justify-center px-3 gap-1.5">
                {sending ? <Loader2 size={16} className="animate-spin" /> : <><Send size={16} /> <span className="hidden sm:inline text-sm">{recipients.size > 0 ? `Send (${recipients.size})` : 'Send'}</span></>}
              </button>
            </form>
          </div>
        ) : selected ? (
          <div className="flex flex-col min-h-0 h-full overflow-hidden">
            <div className="p-3 sm:p-4 border-b flex items-center gap-3" style={{ borderColor: 'var(--border)' }}>
              <button onClick={() => setSelectedId(null)} className="md:hidden p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted"><ArrowLeft size={18} /></button>
              <Avatar name={selected.name} avatarUrl={selected.avatarUrl} size={36} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-main truncate">{selected.name}</p>
                <p className="text-[11px] text-muted flex items-center gap-1 mt-0.5">
                  {(() => { const ls = formatLastSeen(selected.lastSeen); return (
                    <span className={ls.isOnline ? 'text-emerald-500 font-medium' : ''}>
                      {ls.isOnline ? '● online' : ls.label}
                    </span>
                  ); })()}
                </p>
              </div>
              {messages.length > 0 && (
                <button onClick={() => setConfirmDeleteAll(true)} className="ml-auto p-2 rounded-lg hover:bg-rose-500/10 text-rose-500 transition-colors" title="Delete all messages"><Trash size={18} /></button>
              )}
            </div>

            <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2">
              {messages.length === 0 ? <p className="text-sm text-muted text-center py-8">No messages yet. This is a one-way channel — only you can send messages here.</p> : messages.map(m => (
                <div key={m.id} className="group flex justify-end">
                  <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 sm:px-4 py-2 text-white" style={{ background: 'linear-gradient(135deg,#f43f5e,#e11d48)' }}>
                    {editingId === m.id ? (
                      <div className="flex flex-col gap-2 w-full min-w-[180px] max-w-[70vw]">
                        <textarea value={editText} onChange={e => setEditText(e.target.value)} className="rounded-lg p-2 text-sm text-black resize-y min-h-[60px]" />
                        <div className="flex gap-2 justify-end">
                          <button onClick={() => setEditingId(null)} className="text-xs px-2 py-1 rounded-lg bg-white/20"><X size={12} /></button>
                          <button onClick={saveEdit} className="text-xs px-2 py-1 rounded-lg bg-white/30">Save</button>
                        </div>
                      </div>
                    ) : m.deletedForEveryone ? (
                      <div className="flex items-center gap-2">
                        <p className="text-sm italic opacity-70 select-none flex-1">You deleted this message</p>
                        <button
                          onClick={() => deleteAdminStudentMessageForMe(m.id, 'admin').then(refresh)}
                          className="p-1 rounded hover:bg-white/20 opacity-60 hover:opacity-100 transition-opacity"
                          title="Remove from my chat"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ) : (
                      <>
                        {m.attachmentName && m.attachmentPath && (
                          <div className="mb-2">
                            <AdminStudentAttachmentDisplay id={m.id} name={m.attachmentName} />
                          </div>
                        )}
                        {m.body && <p className="text-sm whitespace-pre-wrap">{m.body}</p>}
                        <div className="flex items-center gap-2 mt-0.5 text-white/60">
                          <span className="text-[10px]">{formatMsgTime(m.sentAt)}</span>
                          {m.editedAt && <span className="text-[9px] italic">edited</span>}
                        </div>
                        <div className="flex gap-1 mt-1 justify-end opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <button onClick={() => startEdit(m)} className="p-1 rounded hover:bg-white/20" title="Edit"><Pencil size={11} /></button>
                          <button onClick={() => setConfirmDelete(m)} className="p-1 rounded hover:bg-rose-500/30" title="Delete"><Trash2 size={11} /></button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {attachment && (
              <div className="shrink-0 px-3 sm:px-4 py-2 border-t flex items-center gap-2" style={{ borderColor: 'var(--border)' }}>
                <span className="text-xs text-muted truncate flex-1">📎 {attachment.name}</span>
                <button onClick={() => setAttachment(null)} className="p-1 rounded hover:bg-[var(--surface-2)] text-muted"><X size={14} /></button>
              </div>
            )}

            {showEmojis && (
              <div className="shrink-0 px-3 sm:px-4 py-2 border-t flex flex-wrap gap-1" style={{ borderColor: 'var(--border)' }}>
                {EMOJIS.map(e => <button key={e} onClick={() => { setText(t => t + e); setShowEmojis(false); }} className="text-xl p-1 rounded hover:bg-[var(--surface-2)]">{e}</button>)}
              </div>
            )}

            <form onSubmit={send} className="shrink-0 p-2 sm:p-3 border-t flex gap-1.5 sm:gap-2 items-end" style={{ borderColor: 'var(--border)' }}>
              <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
              <div className="flex gap-1 shrink-0">
                <button type="button" onClick={() => fileRef.current?.click()} className="p-2 sm:p-2.5 rounded-xl hover:bg-[var(--surface-2)] text-muted transition-colors" title="Attach file"><Paperclip size={18} /></button>
                <button type="button" onClick={() => setShowEmojis(s => !s)} className="p-2 sm:p-2.5 rounded-xl hover:bg-[var(--surface-2)] text-muted transition-colors" title="Emojis"><Smile size={18} /></button>
              </div>
              <input className="input flex-1 min-w-0" value={text} onChange={e => setText(e.target.value)} placeholder="Send a message to this student…" />
              <button type="submit" disabled={!text.trim() && !attachment} className="btn-primary disabled:opacity-50 shrink-0 w-10 h-10 flex items-center justify-center px-0"><Send size={18} /></button>
            </form>
          </div>
        ) : (
          <div className="hidden md:flex items-center justify-center text-center p-8">
            <div>
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--surface-2)' }}><Mail size={28} className="text-muted" /></div>
              <p className="text-sm text-muted">Select a student to start messaging</p>
            </div>
          </div>
        )}
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmDelete(null)} />
          <div className="relative card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-500/15"><Trash2 size={20} className="text-rose-500" /></div>
              <h3 className="font-display font-semibold text-main">Delete message?</h3>
            </div>
            <div className="flex flex-col gap-3">
              <button onClick={removeForMe} className="w-full text-left px-4 py-3 rounded-xl border transition-all hover:bg-[var(--surface-2)]" style={{ borderColor: 'var(--border)' }}>
                <p className="text-sm font-medium text-main">Delete for me</p>
                <p className="text-xs text-muted">Removes this message from your device only</p>
              </button>
              <button onClick={remove} className="w-full text-left px-4 py-3 rounded-xl border border-rose-500/30 transition-all hover:bg-rose-500/10">
                <p className="text-sm font-medium text-rose-500">Delete for everyone</p>
                <p className="text-xs text-muted">Removes this message for both you and the student</p>
              </button>
              <button onClick={() => setConfirmDelete(null)} className="btn-ghost w-full">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteAll && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmDeleteAll(false)} />
          <div className="relative card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-500/15"><Trash size={20} className="text-rose-500" /></div>
              <h3 className="font-display font-semibold text-main">Delete all messages?</h3>
            </div>
            <p className="text-sm text-muted mb-5">This will delete all messages from your side only. The student will still see them.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDeleteAll(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={removeAll} className="btn-danger flex-1">Delete all</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
