import { useEffect, useRef, useState } from 'react';
import { Shield, Mail, FileText, Loader2, Trash2, Trash } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  listAdminStudentMessagesForStudent,
  deleteAdminStudentMessageForMe,
  deleteAllAdminStudentMessagesForMe,
  getAdminStudentMessageAttachment,
  downloadDataUrl,
  formatMsgTime,
  type AdminStudentMessage,
} from '../lib/db';

function Attachment({ id, name }: { id: string; name: string }) {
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

export default function StudentAdminMessages() {
  const { user } = useAuth();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<AdminStudentMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState<AdminStudentMessage | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  const load = async () => {
    if (!user?.studentId) return;
    const msgs = await listAdminStudentMessagesForStudent(user.studentId);
    setMessages(msgs.filter(m => !m.deletedForStudent && !m.deletedForEveryone));
    setLoading(false);
  };

  useEffect(() => {
    if (!user?.studentId) return;
    let active = true;
    listAdminStudentMessagesForStudent(user.studentId).then(msgs => {
      if (active) {
        setMessages(msgs.filter(m => !m.deletedForStudent && !m.deletedForEveryone));
        setLoading(false);
      }
    }).catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.studentId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  const removeForMe = async () => {
    if (!confirmDelete || !user?.studentId) return;
    await deleteAdminStudentMessageForMe(confirmDelete.id, 'student');
    setConfirmDelete(null);
    await load();
  };

  const removeAll = async () => {
    if (!user?.studentId) return;
    const adminIds = [...new Set(messages.map(m => m.adminId))];
    await Promise.all(adminIds.map(aid => deleteAllAdminStudentMessagesForMe(aid, user.studentId!, 'student')));
    setConfirmDeleteAll(false);
    await load();
  };

  return (
    <>
      <div className="card animate-fade-in overflow-hidden !p-0">
        <div className="p-3 sm:p-4 border-b flex items-center gap-3" style={{ borderColor: 'var(--border)' }}>
          <div className="icon-container w-10 h-10" style={{ background: 'linear-gradient(135deg,#f43f5e,#e11d48)' }}>
            <Shield size={18} />
          </div>
          <div className="flex-1">
            <h3 className="font-display font-semibold text-main">Admin Messages</h3>
            <p className="text-xs text-muted">Messages from the admin. Reply through your teacher.</p>
          </div>
          {messages.length > 0 && (
            <button onClick={() => setConfirmDeleteAll(true)} className="p-2 rounded-lg hover:bg-rose-500/10 text-rose-500 transition-colors" title="Delete all messages"><Trash size={18} /></button>
          )}
        </div>

        <div ref={scrollRef} className="p-3 sm:p-4 space-y-2 max-h-[calc(100dvh-10rem)] md:max-h-[calc(100dvh-13rem)] overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 size={28} className="animate-spin text-muted" />
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-12">
              <Mail size={36} className="mx-auto text-muted mb-3" />
              <p className="text-sm text-muted">No messages from admin yet.</p>
            </div>
          ) : messages.map(m => (
            <div key={m.id} className="group flex justify-start">
              <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 sm:px-4 py-2 text-white" style={{ background: 'linear-gradient(135deg,#475569,#334155)' }}>
                {m.attachmentName && m.attachmentPath && (
                  <div className="mb-2">
                    <Attachment id={m.id} name={m.attachmentName} />
                  </div>
                )}
                {m.body && <p className="text-sm whitespace-pre-wrap">{m.body}</p>}
                <div className="flex items-center gap-2 mt-0.5 text-white/50">
                  <span className="text-[10px]">{formatMsgTime(m.sentAt)}</span>
                  <button
                    onClick={() => setConfirmDelete(m)}
                    className="p-0.5 rounded hover:bg-white/20 opacity-60 hover:opacity-100 transition-opacity"
                    title="Delete for me"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {confirmDelete && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmDelete(null)} />
          <div className="relative card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-500/15"><Trash2 size={20} className="text-rose-500" /></div>
              <h3 className="font-display font-semibold text-main">Delete message?</h3>
            </div>
            <p className="text-sm text-muted mb-5">This will remove the message from your view only. The admin will still see it.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={removeForMe} className="btn-danger flex-1">Delete for me</button>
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
            <p className="text-sm text-muted mb-5">This will remove all admin messages from your view only. The admin will still see them.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDeleteAll(false)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={removeAll} className="btn-danger flex-1">Delete all</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
