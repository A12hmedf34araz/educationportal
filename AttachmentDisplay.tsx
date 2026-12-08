import { useState, useEffect } from 'react';
import { FileText, Download, Loader2 } from 'lucide-react';
import { getMessageAttachment, getNoteAttachment, getAdminMessageAttachment, getStudentMessageAttachment, downloadDataUrl } from './db';

function isImage(data: string): boolean {
  return data.startsWith('data:image/');
}

export function AttachmentDisplay({ type, id, name }: { type: 'message' | 'note' | 'admin' | 'student-message'; id: string; name: string }) {
  const [data, setData] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const fn = type === 'message' ? getMessageAttachment : type === 'admin' ? getAdminMessageAttachment : type === 'student-message' ? getStudentMessageAttachment : getNoteAttachment;
    fn(id).then(d => { if (active) { setData(d); setLoading(false); } });
    return () => { active = false; };
  }, [type, id, name]);

  if (loading) {
    return <div className="flex items-center gap-2 text-xs opacity-60 py-1"><Loader2 size={14} className="animate-spin" /> Loading…</div>;
  }
  if (!data) return null;

  if (isImage(data)) {
    return <img src={data} alt={name} className="rounded-lg max-w-full max-h-48 cursor-pointer" onClick={() => downloadDataUrl(data, name)} />;
  }
  return (
    <button onClick={() => downloadDataUrl(data, name)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs" style={{ background: 'rgba(255,255,255,0.15)' }}>
      <FileText size={14} /> {name}
    </button>
  );
}

export function NoteAttachmentDisplay({ id, name, variant }: { id: string; name: string; variant: 'dark' | 'light' }) {
  const [data, setData] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getNoteAttachment(id).then(d => { if (active) { setData(d); setLoading(false); } });
    return () => { active = false; };
  }, [id, name]);

  if (loading) {
    return <div className="flex items-center gap-2 text-xs opacity-60 py-1"><Loader2 size={14} className="animate-spin" /> Loading…</div>;
  }
  if (!data) return null;

  if (isImage(data)) {
    return <img src={data} alt={name} className="rounded-lg max-w-full max-h-48 cursor-pointer" onClick={() => downloadDataUrl(data, name)} />;
  }
  return (
    <button onClick={() => downloadDataUrl(data, name)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm" style={{ background: variant === 'dark' ? 'rgba(13,148,136,0.1)' : 'rgba(255,255,255,0.15)' }}>
      <Download size={14} /> {name}
    </button>
  );
}
