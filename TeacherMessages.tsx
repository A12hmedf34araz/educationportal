import { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, ArrowLeft, Paperclip, Pencil, Trash2, X, Smile, Trash, Users, Check, CheckCheck, Loader2, Search, Ban, ShieldOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { uid, insertMessage, updateMessage, deleteMessage, deleteMessageForMe, deleteAllMessagesForMe, fileToDataUrl, formatMsgTime, createNotification, blockUser, unblockUser, isBlocked, type Message } from '../lib/db';
import { AttachmentDisplay } from '../lib/AttachmentDisplay';
import Avatar, { formatLastSeen } from '../components/Avatar';

const EMOJIS = ['😀','😂','😍','👍','👏','🎉','🔥','💯','🤔','😢','😮','🙌','✅','❌','📝','📚','🧪','🔬','💡','⭐','🙏','💪','🎯','✨'];

export default function TeacherMessages() {
  const { db, user, refresh } = useAuth();
  const toast = useToast();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [attachment, setAttachment] = useState<{ name: string; data: string } | null>(null);
  const [showEmojis, setShowEmojis] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<Message | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [multiSelect, setMultiSelect] = useState(false);
  const [recipients, setRecipients] = useState<Set<string>>(new Set());
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState('');
  const [confirmBlock, setConfirmBlock] = useState<{ id: string; name: string; block: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const selected = db.students.find(s => s.id === selectedId) ?? null;
  const messages = selectedId ? db.messages.filter(m => m.studentId === selectedId && !m.deletedForTeacher).sort((a, b) => a.sentAt - b.sentAt) : [];
  const iBlockedSelected = selectedId ? isBlocked(db, user!.teacherId, user!.teacherId, selectedId) : false;
  const selectedBlockedMe = selectedId ? isBlocked(db, user!.teacherId, selectedId, user!.teacherId) : false;
  const isChatBlocked = iBlockedSelected || selectedBlockedMe;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !attachment) return;
    if (!selected) return;
    if (isChatBlocked) { toast.push('error', iBlockedSelected ? 'You blocked this student. Unblock to send messages.' : 'You cannot send messages to this student.'); return; }
    try {
      await insertMessage({
        id: uid('msg'), teacherId: user!.teacherId, studentId: selected.id,
        senderRole: 'teacher', body: text.trim(), sentAt: Date.now(),
        attachmentName: attachment?.name ?? null, attachmentData: attachment?.data ?? null,
      });
      await createNotification(user!.teacherId, 'student', selected.id, 'teacher', user!.teacherId, user!.teacherName, 'message', `${selected.name}, new message from ${user!.teacherName}`, text.trim() || (attachment ? `📎 ${attachment.name}` : ''));
      setText(''); setAttachment(null); setShowEmojis(false);
      await refresh();
    } catch {
      toast.push('error', 'Failed to send message.');
    }
  };

  const broadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !attachment) return;
    if (recipients.size === 0) return;
    setSending(true);
    const body = text.trim();
    const ts = Date.now();
    try {
      await Promise.all([...recipients].map(sid => {
        const stu = db.students.find(s => s.id === sid);
        return insertMessage({
          id: uid('msg'), teacherId: user!.teacherId, studentId: sid,
          senderRole: 'teacher', body, sentAt: ts,
          attachmentName: attachment?.name ?? null, attachmentData: attachment?.data ?? null,
        }).then(() => stu && createNotification(user!.teacherId, 'student', sid, 'teacher', user!.teacherId, user!.teacherName, 'message', `${stu.name}, new message from ${user!.teacherName}`, body || (attachment ? `📎 ${attachment.name}` : '')));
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
  const selectAll = () => setRecipients(new Set(db.students.map(s => s.id)));

  const handleFile = async (file: File) => {
    if (file.size > 25 * 1024 * 1024) { toast.push('error', 'File too large (max 25MB).'); return; }
    const data = await fileToDataUrl(file);
    setAttachment({ name: file.name, data });
  };

  const startEdit = (m: Message) => { setEditingId(m.id); setEditText(m.body); };
  const saveEdit = async () => {
    if (!editingId || !editText.trim()) return;
    await updateMessage(editingId, editText.trim());
    setEditingId(null); setEditText('');
    await refresh();
  };
  const remove = async () => {
    if (!confirmDelete) return;
    await deleteMessage(confirmDelete.id);
    setConfirmDelete(null);
    await refresh();
  };
  const removeForMe = async () => {
    if (!confirmDelete) return;
    await deleteMessageForMe(confirmDelete.id, 'teacher');
    setConfirmDelete(null);
    await refresh();
  };
  const removeAll = async () => {
    if (!selected) return;
    await deleteAllMessagesForMe(selected.id, user!.teacherId, 'teacher');
    setConfirmDeleteAll(false);
    await refresh();
  };

  const toggleBlock = async () => {
    if (!confirmBlock || !user?.teacherId) return;
    if (confirmBlock.block) {
      await blockUser(user.teacherId, user.teacherId, 'teacher', confirmBlock.id, 'student');
      toast.push('success', `${confirmBlock.name} blocked.`);
    } else {
      await unblockUser(user.teacherId, user.teacherId, confirmBlock.id);
      toast.push('success', `${confirmBlock.name} unblocked.`);
    }
    setConfirmBlock(null);
    await refresh();
  };

  if (db.students.length === 0) {
    return (
      <div className="card text-center py-12">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--surface-2)' }}>
          <MessageSquare size={28} className="text-muted" />
        </div>
        <p className="font-display font-semibold text-main">No students yet</p>
        <p className="text-sm text-muted mt-1">Add students first to start messaging them.</p>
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
                <MessageSquare size={18} className="accent-text" /> Conversations
              </h3>
              <button
                onClick={() => { setMultiSelect(m => !m); setRecipients(new Set()); setSelectedId(null); }}
                className={`p-1.5 rounded-lg transition-colors ${multiSelect ? 'bg-[var(--accent-soft)] accent-text' : 'hover:bg-[var(--surface-2)] text-muted'}`}
                title="Send to multiple students"
              >
                <Users size={16} />
              </button>
            </div>
            {multiSelect && (
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted">Select students to broadcast</p>
                <button onClick={selectAll} className="flex items-center gap-1 text-xs accent-text hover:underline shrink-0">
                  <CheckCheck size={14} /> Select all
                </button>
              </div>
            )}
            <div className="relative mt-2">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input className="input pl-9 text-xs" placeholder="Search students…" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
          </div>
          {db.students.filter(s => !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.rollNumber.toLowerCase().includes(search.toLowerCase())).map(s => {
            const lastMsg = db.messages.filter(m => m.studentId === s.id && !m.deletedForTeacher).sort((a, b) => b.sentAt - a.sentAt)[0];
            const isPicked = recipients.has(s.id);
            const blocked = isBlocked(db, user!.teacherId, user!.teacherId, s.id) || isBlocked(db, user!.teacherId, s.id, user!.teacherId);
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
                  <p className="text-sm font-semibold text-main truncate flex items-center gap-1.5">
                    {s.name}
                    {blocked && <Ban size={11} className="text-rose-500 shrink-0" />}
                  </p>
                  <p className="text-xs text-muted truncate">{blocked ? 'Blocked' : lastMsg ? (lastMsg.attachmentName ? `📎 ${lastMsg.attachmentName}` : lastMsg.body) : `Roll: ${s.rollNumber}`}</p>
                </div>
                {!multiSelect && lastMsg && !blocked && <span className="text-[10px] text-muted shrink-0">{new Date(lastMsg.sentAt).toLocaleDateString()}</span>}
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
                <p className="text-sm font-semibold text-main">Broadcast Message</p>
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
                <p className="text-sm font-semibold text-main truncate flex items-center gap-1.5">
                  {selected.name}
                  {isChatBlocked && <Ban size={12} className="text-rose-500 shrink-0" />}
                </p>
                <p className="text-xs text-muted font-mono truncate">{selected.rollNumber}</p>
                <p className="text-[11px] text-muted flex items-center gap-1 mt-0.5">
                  {isChatBlocked ? (
                    <span className="text-rose-500 font-medium">{iBlockedSelected ? 'You blocked this student' : 'You are blocked'}</span>
                  ) : (() => { const ls = formatLastSeen(selected.lastSeen); return (
                    <span className={ls.isOnline ? 'text-emerald-500 font-medium' : ''}>
                      {ls.isOnline ? '● online' : ls.label}
                    </span>
                  ); })()}
                </p>
              </div>
              <button
                onClick={() => setConfirmBlock({ id: selected.id, name: selected.name, block: !iBlockedSelected })}
                className="ml-auto p-2 rounded-lg hover:bg-rose-500/10 text-rose-500 transition-colors"
                title={iBlockedSelected ? 'Unblock student' : 'Block student'}
              >
                {iBlockedSelected ? <ShieldOff size={18} /> : <Ban size={18} />}
              </button>
              {messages.length > 0 && !isChatBlocked && (
                <button onClick={() => setConfirmDeleteAll(true)} className="p-2 rounded-lg hover:bg-rose-500/10 text-rose-500 transition-colors" title="Delete all messages"><Trash size={18} /></button>
              )}
            </div>

            <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-2">
              {messages.length === 0 ? <p className="text-sm text-muted text-center py-8">{isChatBlocked ? 'Messaging is blocked. Unblock to start chatting.' : 'No messages yet. Say hello!'}</p> : messages.map(m => (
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
                          onClick={() => deleteMessageForMe(m.id, 'teacher').then(refresh)}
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
                            <AttachmentDisplay type="message" id={m.id} name={m.attachmentName} />
                          </div>
                        )}
                        {m.body && <p className="text-sm whitespace-pre-wrap">{m.body}</p>}
                        <div className={`flex items-center gap-2 mt-0.5 ${m.senderRole === 'teacher' ? 'text-white/60' : 'text-muted'}`}>
                          <span className="text-[10px]">{formatMsgTime(m.sentAt)}</span>
                          {m.editedAt && <span className="text-[9px] italic">edited</span>}
                        </div>
                        <div className={`flex gap-1 mt-1 ${m.senderRole === 'teacher' ? 'justify-end' : ''} opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity`}>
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

            {isChatBlocked ? (
              <div className="shrink-0 p-3 border-t text-center" style={{ borderColor: 'var(--border)' }}>
                <p className="text-sm text-muted">
                  {iBlockedSelected ? (
                    <button onClick={() => setConfirmBlock({ id: selected.id, name: selected.name, block: false })} className="accent-text font-medium hover:underline">
                      Unblock {selected.name} to send messages
                    </button>
                  ) : 'You cannot send messages to this student.'}
                </p>
              </div>
            ) : (
              <>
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
              </>
            )}
          </div>
        ) : (
          <div className="hidden md:flex items-center justify-center text-center p-8">
            <div>
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'var(--surface-2)' }}><MessageSquare size={28} className="text-muted" /></div>
              <p className="text-sm text-muted">Select a student to start chatting</p>
            </div>
          </div>
        )}
      </div>

      {/* Delete confirm */}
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

      {/* Delete all confirm */}
      {confirmDeleteAll && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmDeleteAll(false)} />
          <div className="relative card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-500/15"><Trash size={20} className="text-rose-500" /></div>
              <h3 className="font-display font-semibold text-main">Delete all messages?</h3>
            </div>
            <p className="text-sm text-muted mb-5">This will delete all messages from your side only. The other person will still see them.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDeleteAll(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={removeAll} className="btn-danger flex-1">Delete all</button>
            </div>
          </div>
        </div>
      )}

      {/* Block / Unblock confirm */}
      {confirmBlock && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmBlock(null)} />
          <div className="relative card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-500/15">
                {confirmBlock.block ? <Ban size={20} className="text-rose-500" /> : <ShieldOff size={20} className="text-emerald-500" />}
              </div>
              <h3 className="font-display font-semibold text-main">{confirmBlock.block ? 'Block' : 'Unblock'} {confirmBlock.name}?</h3>
            </div>
            <p className="text-sm text-muted mb-5">
              {confirmBlock.block
                ? 'Blocked students cannot send you messages, and you cannot send them messages. Their last seen status will be hidden from you. You can unblock anytime.'
                : 'Once unblocked, you and this student can send messages to each other again.'}
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmBlock(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={toggleBlock} className={confirmBlock.block ? 'btn-danger flex-1' : 'btn-primary flex-1'}>{confirmBlock.block ? 'Block' : 'Unblock'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
