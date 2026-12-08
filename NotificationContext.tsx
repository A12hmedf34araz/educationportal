import { createContext, useContext, useState, useEffect, useRef, useCallback, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import {
  listNotifications, markNotificationRead, markAllNotificationsRead, deleteNotification, deleteAllNotifications,
  getUnreadNotificationCount, supabase,
  type AppNotification,
} from '../lib/db';

interface NotificationCtx {
  notifications: AppNotification[];
  unreadCount: number;
  refresh: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  remove: (id: string) => Promise<void>;
  removeAll: () => Promise<void>;
}

const Ctx = createContext<NotificationCtx | null>(null);

// Shared AudioContext — created lazily, resumed on user interaction.
let sharedCtx: AudioContext | null = null;
let userInteracted = false;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) sharedCtx = new AudioCtx();
  return sharedCtx;
}

if (typeof window !== 'undefined') {
  const unlock = () => {
    userInteracted = true;
    const ctx = getAudioCtx();
    if (ctx && ctx.state === 'suspended') ctx.resume();
  };
  window.addEventListener('click', unlock, { once: true });
  window.addEventListener('touchstart', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
}

function playBellSound() {
  if (!userInteracted) return; // browser will block us anyway
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();

    const playTone = (freq: number, start: number, duration: number, gain: number) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.frequency.value = freq;
      osc.type = 'sine';
      gainNode.gain.setValueAtTime(0, ctx.currentTime + start);
      gainNode.gain.linearRampToValueAtTime(gain, ctx.currentTime + start + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + duration);
    };

    // Two-tone bell: high then low
    playTone(880, 0, 0.5, 0.3);
    playTone(659, 0.15, 0.6, 0.25);
  } catch {
    // Audio not supported or blocked
  }
}

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const prevCountRef = useRef(0);
  const initializedRef = useRef(false);

  const recipientRole: 'teacher' | 'student' | 'admin' | null =
    user?.role === 'teacher' ? 'teacher' : user?.role === 'student' ? 'student' : user?.role === 'admin' ? 'admin' : null;
  const recipientId =
    user?.role === 'teacher' ? user.teacherId
    : user?.role === 'student' ? user.studentId ?? ''
    : user?.role === 'admin' ? user.adminId ?? '' : '';
  const teacherId = user?.teacherId ?? '';

  const refresh = useCallback(async () => {
    if (!recipientRole || !recipientId) return;
    // For admin, teacherId filter doesn't apply — use empty string to match all
    const tId = recipientRole === 'admin' ? recipientId : teacherId;
    if (!tId) return;
    const [notifs, count] = await Promise.all([
      listNotifications(recipientRole, recipientId, tId, 30),
      getUnreadNotificationCount(recipientRole, recipientId, tId),
    ]);
    setNotifications(notifs);
    setUnreadCount(count);
  }, [recipientRole, recipientId, teacherId]);

  // Initial load — seed seen IDs so existing notifications don't play sound
  useEffect(() => {
    if (!recipientRole || !recipientId) return;
    const tId = recipientRole === 'admin' ? recipientId : teacherId;
    if (!tId) return;
    refresh().then(() => {
      listNotifications(recipientRole, recipientId, tId, 30).then(notifs => {
        notifs.forEach(n => seenIdsRef.current.add(n.id));
        getUnreadNotificationCount(recipientRole, recipientId, tId).then(c => {
          prevCountRef.current = c;
          initializedRef.current = true;
        });
      });
    });
  }, [recipientRole, recipientId, teacherId, refresh]);

  // Play sound when a genuinely new notification arrives (by ID, not just count)
  useEffect(() => {
    if (!initializedRef.current) return;
    const newOnes = notifications.filter(n => !seenIdsRef.current.has(n.id) && !n.read);
    if (newOnes.length > 0) {
      newOnes.forEach(n => seenIdsRef.current.add(n.id));
      playBellSound();
    }
    prevCountRef.current = unreadCount;
  }, [notifications, unreadCount]);

  // Track seen notification IDs so we only play sound for genuinely new ones
  const seenIdsRef = useRef<Set<string>>(new Set());

  // Realtime subscription — filter by recipient so other users' notifications
  // don't trigger refreshes and duplicate sounds.
  useEffect(() => {
    if (!recipientRole || !recipientId) return;
    const channel = supabase
      .channel('notifications-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `recipient_id=eq.${recipientId}` }, () => {
        refresh();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [recipientRole, recipientId, refresh]);

  // Poll every 20s as fallback
  useEffect(() => {
    if (!recipientRole || !recipientId) return;
    const interval = setInterval(refresh, 20_000);
    return () => clearInterval(interval);
  }, [recipientRole, recipientId, refresh]);

  const markRead = useCallback(async (id: string) => {
    await markNotificationRead(id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
  }, []);

  const markAllRead = useCallback(async () => {
    if (!recipientRole || !recipientId) return;
    const tId = recipientRole === 'admin' ? recipientId : teacherId;
    if (!tId) return;
    await markAllNotificationsRead(recipientRole, recipientId, tId);
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  }, [recipientRole, recipientId, teacherId]);

  const remove = useCallback(async (id: string) => {
    await deleteNotification(id);
    setNotifications(prev => prev.filter(n => n.id !== id));
    setUnreadCount(prev => Math.max(0, prev - 1));
  }, []);

  const removeAll = useCallback(async () => {
    if (!recipientRole || !recipientId) return;
    const tId = recipientRole === 'admin' ? recipientId : teacherId;
    if (!tId) return;
    await deleteAllNotifications(recipientRole, recipientId, tId);
    setNotifications([]);
    setUnreadCount(0);
  }, [recipientRole, recipientId, teacherId]);

  return (
    <Ctx.Provider value={{ notifications, unreadCount, refresh, markRead, markAllRead, remove, removeAll }}>
      {children}
    </Ctx.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useNotifications must be inside NotificationProvider');
  return ctx;
}
