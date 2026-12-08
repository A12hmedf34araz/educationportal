import { useState, useRef, useEffect } from 'react';
import { Shield, Send, Paperclip, Pencil, Trash2, X, Smile, Trash } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  uid, insertAdminMessage, updateAdminMessage, deleteAdminMessage,
  deleteAdminMessageForMe, deleteAllAdminMessagesForMe,
  fileToDataUrl, formatMsgTime, createNotification,
  type AdminMessage,
} from '../lib/db';
import { AttachmentDisplay } from '../lib/AttachmentDisplay';
import Avatar from '../components/Avatar';

const EMOJIS = ['😀','😂','😍','👍','👏','🎉','🔥','💯','🤔','😢','😮','🙌','✅','❌','📝','📚','🧪','🔬','💡','⭐','🙏','💪','🎯','✨'];

export default function TeacherAdminMessages() {
  const { db, user, refresh } = useAuth();
  const toast = useToast();
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState<{ name: string; data: string } | null>(null);
  const [showEmojis, setShowEmojis] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<AdminMessage | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const adminId = db.adminMessages.length > 0 ? db.adminMessages[0].adminId : null;
  const messages = db.adminMessages.filter(m => !m.deletedForTeacher).sort((a, b) => a.sentAt - b.sentAt);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !attachment) return;
    if (!adminId || !user?.teacherId) return;
    try {
      await insertAdminMessage({
        id: uid('amsg'), adminId, teacherId: user.teacherId,
        senderRole: 'teacher', body: text.trim(), sentAt: Date.now(),
        attachmentName: attachment?.name ?? null, attachmentData: attachment?.data ?? null,
      });
      await createNotification(
        adminId, 'admin', adminId, 'teacher',
        user.teacherId, user.teacherName, 'message',
        `Admin, new message from ${user.teacherName}`,
        text.trim() || (attachment ? `📎 ${attachment.name}` : ''),
      );
      setText(''); setAttachment(null); setShowEmojis(false);
      await refresh();
    } catch {
      toast.push('error', 'Failed to send message.');
    }
  };

  const handleFile = async (file: File) => {
    if (file.size > 25 * 1024 * 1024) { toast.push('error', 'File too large (max 25MB).'); return; }
    const data = await fileToDataUrl(file);
    setAttachment({ name: file.name, data });
  };

  const startEdit = (m: AdminMessage) => { setEditingId(m.id); setEditText(m.body); };
  const saveEdit = async () => {
    if (!editingId || !editText.trim()) return;
    await updateAdminMessage(editingId, editText.trim());
    setEditingId(null); setEditText('');
    await refresh();
  };
  const remove = async () => {
    if (!confirmDelete) return;
    await deleteAdminMessage(confirmDelete.id);
    setConfirmDelete(null);
    await refresh();
  };
  const removeForMe = async () => {
    if (!confirmDelete) return;
    await deleteAdminMessageForMe(confirmDelete.id, 'teacher');
    setConfirmDelete(null);
    await refresh();
  };
  const removeAll = async () => {
    if (!adminId || !user?.teacherId) return;
    await deleteAllAdminMessagesForMe(adminId, user.teacherId, 'teacher');
    setConfirmDeleteAll(false);
    await refresh();
  };

  if (!adminId) {
    return (
      <div className="card text-center py-12">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--surface-2)' }}>
          <Shield size={28} className="text-muted" />
        </div>
        <p className="font-display font-semibold text-main">No admin messages yet</p>
        <p className="text-sm text-muted mt-1">When the admin sends you a message, it will appear here.</p>
      </div>
    );
  }

  return (
    <div className="card animate-fade-in overflow-hidden !p-0">
      <div className="flex flex-col h-[calc(100dvh-5.5rem)] md:h-[calc(100dvh-8.5rem)] min-h-0">
        {/* Header */}
        <div className="p-3 sm:p-4 border-b flex items-center gap-3" style={{ borderColor: 'var(--border)' }}>
          <Avatar name="Admin" size={36} color="#e11d48" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-main truncate">Admin</p>
            <p className="text-xs text-muted">Direct conversation with admin</p>
          </div>
          {messages.length > 0 && (
            <button onClick={() => setConfirmDeleteAll(true)} className="p-2 rounded-lg hover:bg-rose-500/10 text-rose-500 transition-colors shrink-0" title="Delete all messages"><Trash size={18} /></button>
          )}
        </div>

        <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2">
          {messages.length === 0 ? <p className="text-sm text-muted text-center py-8">No messages yet. Say hello!</p> : messages.map(m => (
            <div key={m.id} className={`group flex ${m.senderRole === 'teacher' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 sm:px-4 py-2 ${m.senderRole === 'teacher' ? 'text-white' : ''}`} style={m.senderRole === 'teacher' ? { background: 'linear-gradient(135deg,#43d9ff,#078bd1)' } : { background: 'var(--surface-2)' }}>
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
                    <p className="text-sm italic opacity-70 select-none flex-1">
                      {m.senderRole === 'teacher' ? 'You deleted this message' : 'This message was deleted'}
                    </p>
                    <button
                      onClick={() => deleteAdminMessageForMe(m.id, 'teacher').then(refresh)}
                      className="p-1 rounded hover:bg-white/20 opacity-60 hover:opacity-100 transition-opacity"
                      title="Remove from my chat"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ) : (
                  <>
                    {m.attachmentName && (
                      <div className="mb-2">
                        <AttachmentDisplay type="admin" id={m.id} name={m.attachmentName} />
                      </div>
                    )}
                    {m.body && <p className="text-sm whitespace-pre-wrap">{m.body}</p>}
                    <div className={`flex items-center gap-2 mt-0.5 ${m.senderRole === 'teacher' ? 'text-white/60' : 'text-muted'}`}>
                      <span className="text-[10px]">{formatMsgTime(m.sentAt)}</span>
                      {m.editedAt && <span className="text-[9px] italic">edited</span>}
                    </div>
                    {m.senderRole === 'teacher' && (
                      <div className="flex gap-1 mt-1 justify-end opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                        <button onClick={() => startEdit(m)} className="p-1 rounded hover:bg-white/20" title="Edit"><Pencil size={11} /></button>
                        <button onClick={() => setConfirmDelete(m)} className="p-1 rounded hover:bg-rose-500/30" title="Delete"><Trash2 size={11} /></button>
                      </div>
                    )}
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
          <input className="input flex-1 min-w-0" value={text} onChange={e => setText(e.target.value)} placeholder="Type a message…" />
          <button type="submit" disabled={!text.trim() && !attachment} className="btn-primary disabled:opacity-50 shrink-0 w-10 h-10 flex items-center justify-center px-0"><Send size={18} /></button>
        </form>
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
                <p className="text-xs text-muted">Removes this message for everyone in this chat</p>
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
            <p className="text-sm text-muted mb-5">This will delete all messages from your side only. The admin will still see them.</p>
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
