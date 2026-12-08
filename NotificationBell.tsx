import { useState, useEffect, useRef } from 'react';
import {
  Bell, MessageSquare, FileText, HelpCircle, Search, StickyNote,
  Camera, CalendarCheck, Upload, CheckCheck, Trash2, X, MessageSquarePlus,
} from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import type { NotificationType } from '../lib/db';

const ICONS: Record<NotificationType, typeof Bell> = {
  message: MessageSquare,
  test: FileText,
  quiz: HelpCircle,
  marks: Search,
  notes: StickyNote,
  status: Camera,
  attendance: CalendarCheck,
  submission: Upload,
  feedback: MessageSquarePlus,
};

const COLORS: Record<NotificationType, string> = {
  message: '#43d9ff',
  test: '#0798dc',
  quiz: '#078bd1',
  marks: '#f59e0b',
  notes: '#eab308',
  status: '#ec4899',
  attendance: '#0798dc',
  submission: '#f43f5e',
  feedback: '#ec4899',
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

export default function NotificationBell() {
  const { notifications, unreadCount, markRead, markAllRead, remove, removeAll } = useNotifications();
  const [open, setOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    setTimeout(() => document.addEventListener('click', handler), 0);
    return () => document.removeEventListener('click', handler);
  }, [open]);

  return (
    <div className="relative" ref={panelRef} onClick={e => e.stopPropagation()}>
      <button
        onClick={() => setOpen(o => !o)}
        className="relative p-2.5 rounded-xl hover:bg-slate-100 text-main transition-all hover:scale-110"
        title="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center text-[10px] font-bold text-white bg-rose-500"
            
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="fixed right-2 top-14 sm:absolute sm:right-0 sm:top-full sm:mt-2 w-[calc(100vw-1rem)] sm:w-96 max-w-[22rem] max-h-[75vh] rounded-2xl overflow-hidden animate-scale-in flex flex-col z-50"
          style={{
            background: 'rgba(255,255,255,0.98)',
            border: '1px solid rgba(203,213,225,0.6)',
            boxShadow: '0 8px 30px rgba(15,23,42,0.12)',
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 shrink-0" style={{ borderBottom: '1px solid rgba(203,213,225,0.5)' }}>
            <div className="flex items-center gap-2">
              <Bell size={16} className="accent-text" />
              <h3 className="font-display font-semibold text-main text-sm">Notifications</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold text-white bg-rose-500">{unreadCount} new</span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  onClick={() => markAllRead()}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold accent-text hover:bg-[var(--accent-soft)] transition-colors"
                  title="Mark all as read"
                >
                  <CheckCheck size={14} /> Mark all
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={() => setConfirmClear(true)}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-rose-600 hover:bg-rose-500/10 transition-colors"
                  title="Delete all notifications"
                >
                  <Trash2 size={13} /> Clear all
                </button>
              )}
              <button onClick={() => setOpen(false)} className="p-1 rounded-lg text-muted hover:bg-slate-100 transition-colors">
                <X size={16} />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4">
                <Bell size={32} className="text-muted opacity-40 mb-3" />
                <p className="text-sm text-muted">No notifications yet</p>
                <p className="text-xs text-muted opacity-60 mt-1">You'll see updates here when something happens</p>
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: 'rgba(203,213,225,0.4)' }}>
                {notifications.map(n => {
                  const Icon = ICONS[n.type] ?? Bell;
                  const color = COLORS[n.type] ?? '#0798dc';
                  return (
                    <div
                      key={n.id}
                      className={`group relative flex items-start gap-3 px-4 py-3 transition-colors ${n.read ? 'hover:bg-slate-50' : 'hover:bg-slate-100'}`}
                      style={{ background: n.read ? 'transparent' : 'rgba(7,152,220,0.04)' }}
                    >
                      {/* Unread dot */}
                      {!n.read && (
                        <span className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full shrink-0" style={{ background: '#43d9ff' }} />
                      )}

                      {/* Icon */}
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{ background: `${color}20`, border: `1px solid ${color}40` }}
                      >
                        <Icon size={16} style={{ color }} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-main leading-tight">{n.title}</p>
                        {n.body && <p className="text-xs text-muted mt-0.5 leading-snug line-clamp-2">{n.body}</p>}
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] text-muted font-medium">{n.actorName}</span>
                          <span className="text-[10px] text-muted opacity-50">·</span>
                          <span className="text-[10px] text-muted opacity-70">{timeAgo(n.createdAt)}</span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                        {!n.read && (
                          <button
                            onClick={() => markRead(n.id)}
                            className="p-1 rounded-md text-muted hover:text-emerald-600 hover:bg-emerald-500/10 transition-colors"
                            title="Mark as read"
                          >
                            <CheckCheck size={14} />
                          </button>
                        )}
                        <button
                          onClick={() => remove(n.id)}
                          className="p-1 rounded-md text-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
      {confirmClear && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-3 sm:p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmClear(false)} />
          <div className="relative card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-500/15">
                <Trash2 size={20} className="text-rose-500" />
              </div>
              <h3 className="font-display font-semibold text-main">Delete all notifications?</h3>
            </div>
            <p className="text-sm text-muted mb-5">This will permanently remove all {notifications.length} notification{notifications.length === 1 ? '' : 's'} from your bell. This cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmClear(false)} className="btn-ghost flex-1">Cancel</button>
              <button
                onClick={async () => { await removeAll(); setConfirmClear(false); }}
                className="btn-danger flex-1"
              >
                Delete all
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
