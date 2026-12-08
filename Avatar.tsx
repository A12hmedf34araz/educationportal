import { useState } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  name: string;
  avatarUrl?: string | null;
  size?: number;
  color?: string;
  className?: string;
}

export function formatLastSeen(lastSeen?: number | null): { isOnline: boolean; label: string } {
  if (!lastSeen) return { isOnline: false, label: 'offline' };
  const diff = Date.now() - lastSeen;
  if (diff < 2 * 60 * 1000) return { isOnline: true, label: 'online' };
  if (diff < 60 * 60 * 1000) return { isOnline: false, label: `${Math.floor(diff / 60000)}m ago` };
  if (diff < 24 * 60 * 60 * 1000) return { isOnline: false, label: `${Math.floor(diff / 3600000)}h ago` };
  const d = new Date(lastSeen);
  const now = new Date();
  const sameYear = d.getFullYear() === now.getFullYear();
  const opts: Intl.DateTimeFormatOptions = sameYear
    ? { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
  return { isOnline: false, label: d.toLocaleString(undefined, opts) };
}

export default function Avatar({ name, avatarUrl, size = 40, color = '#0798dc', className = '' }: Props) {
  const [zoomed, setZoomed] = useState(false);
  const initial = name?.[0]?.toUpperCase() ?? '?';
  return (
    <>
      <div
        className={`rounded-full flex items-center justify-center text-white font-semibold overflow-hidden shrink-0 ${avatarUrl ? 'cursor-pointer' : ''} ${className}`}
        style={{ width: size, height: size, background: color, fontSize: size * 0.4 }}
        onClick={avatarUrl ? () => setZoomed(true) : undefined}
        title={avatarUrl ? `${name} — click to view` : name}
      >
        {avatarUrl ? <img src={avatarUrl} alt={name} className="w-full h-full object-cover" /> : initial}
      </div>
      {zoomed && avatarUrl && createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 animate-fade-in" onClick={() => setZoomed(false)}>
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative flex flex-col items-center gap-4">
            <img src={avatarUrl} alt={name} className="rounded-2xl max-w-[90vw] max-h-[75vh] object-contain shadow-2xl" />
            <p className="text-white font-display font-semibold text-lg">{name}</p>
            <button onClick={() => setZoomed(false)} className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-white/30 transition-colors">✕</button>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
