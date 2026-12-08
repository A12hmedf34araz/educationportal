import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Sparkles, Laugh, Gift, Megaphone, Box, Download } from 'lucide-react';
import type { Announcement } from '../lib/db';
import { AnnouncementContentDisplay } from './AnnouncementContent';

function Confetti() {
  const pieces = Array.from({ length: 24 });
  const colors = ['#0798dc', '#f59e0b', '#e11d48', '#0ea5e9', '#43d9ff', '#078bd1'];
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {pieces.map((_, i) => (
        <div
          key={i}
          className="absolute animate-confetti"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 30}%`,
            width: '8px',
            height: '8px',
            background: colors[i % colors.length],
            borderRadius: i % 2 === 0 ? '50%' : '2px',
            animationDelay: `${Math.random() * 0.8}s`,
            animationDuration: `${1.5 + Math.random() * 1.5}s`,
          }}
        />
      ))}
    </div>
  );
}

export function AnnouncementPopup({ announcement, onClose }: { announcement: Announcement; onClose: () => void }) {
  const isJoke = announcement.type === 'joke';
  const isEgg = announcement.type === 'easter_egg';
  const isAnnouncement = announcement.type === 'announcement';
  const [revealed, setRevealed] = useState(false);
  const [bursting, setBursting] = useState(false);

  const accentColor = isJoke ? '#f59e0b' : isEgg ? '#0798dc' : '#0ea5e9';
  const iconBg = isJoke ? 'rgba(245,158,11,0.12)' : isEgg ? 'rgba(7,152,220,0.12)' : 'rgba(14,165,233,0.12)';

  const handleBoxClick = () => {
    setBursting(true);
    setTimeout(() => setRevealed(true), 500);
  };

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-start sm:items-center justify-center overflow-y-auto p-3 sm:p-4" style={{ height: '100dvh' }}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={onClose} />

      <div
        className={`relative flex flex-col w-full max-w-md min-h-0 max-h-[calc(100dvh-1.5rem)] overflow-y-auto overflow-x-hidden overscroll-contain overscroll-contain rounded-3xl p-6 sm:p-8 animate-egg-bounce my-auto ${isEgg && !revealed ? 'animate-glow' : ''}`}
        style={{ background: '#ffffff', border: `2px solid ${accentColor}` }}
      >
        {revealed && isEgg && <Confetti />}

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full flex items-center justify-center bg-black/5 hover:bg-black/10 text-gray-700 transition-all hover:scale-110"
        >
          <X size={18} />
        </button>

        {/* === EASTER EGG: Mystery Box === */}
        {isEgg && !revealed && (
          <div className="flex flex-col items-center py-6 relative z-[1]">
            <p className="text-gray-500 text-xs uppercase tracking-wider mb-1">Easter Egg</p>
            <h3 className="text-center text-xl font-bold text-black mb-6 w-full max-h-[20vh] overflow-y-auto overflow-x-hidden break-words whitespace-pre-wrap">
              {announcement.emoji && <span className="mr-1.5 text-2xl">{announcement.emoji}</span>}
              {announcement.title}
            </h3>
            <button
              onClick={handleBoxClick}
              className={`relative w-28 h-28 rounded-2xl flex items-center justify-center transition-all hover:scale-105 ${bursting ? 'animate-box-burst' : 'animate-glow-ring'}`}
              style={{ cursor: bursting ? 'default' : 'pointer', background: iconBg }}
            >
              {!bursting && (
                <div className="flex flex-col items-center gap-1">
                  <Box size={52} className="text-[#0798dc] animate-egg-float" />
                  <span className="text-gray-600 text-[10px] font-bold uppercase tracking-wider">Tap to Open</span>
                </div>
              )}
            </button>
            <p className="text-gray-500 text-xs mt-6">Click the mystery box to reveal your surprise!</p>
          </div>
        )}

        {/* === EASTER EGG: Revealed content === */}
        {isEgg && revealed && (
          <>
            <div className="flex justify-center mb-4 relative z-[1]">
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center animate-reveal-pop" style={{ background: iconBg }}>
                <Gift size={44} className="text-[#0798dc]" />
              </div>
            </div>
            <div className="flex justify-center mb-3 relative z-[1]">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider" style={{ background: iconBg, color: '#0798dc' }}>
                Easter Egg Revealed!
              </span>
            </div>
            <h3 className="text-center text-xl font-bold text-black mb-3 relative z-[1] max-h-[20vh] overflow-y-auto break-words">
              {announcement.emoji && <span className="mr-1.5 text-2xl">{announcement.emoji}</span>}
              {announcement.title}
            </h3>
            <div className="rounded-2xl p-4 text-center relative z-[1] max-h-[min(40vh,22rem)] min-h-0 overflow-y-auto overscroll-contain" style={{ background: '#f6f8fa' }}>
              <AnnouncementContentDisplay content={announcement.content} className="text-black text-sm leading-relaxed" />
            </div>
            <div className="absolute inset-0 pointer-events-none">
              {[...Array(6)].map((_, i) => (
                <Sparkles key={i} size={16} className="absolute text-[#0798dc]/60 animate-sparkle" style={{ left: `${10 + i * 15}%`, top: `${15 + (i % 3) * 25}%`, animationDelay: `${i * 0.3}s` }} />
              ))}
            </div>
            <p className="text-center text-xs text-gray-500 mt-4 relative z-[1]">A special surprise from your admin</p>
          </>
        )}

        {/* === JOKE === */}
        {isJoke && (
          <>
            <div className="flex justify-center mb-4 relative z-[1]">
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center animate-egg-float" style={{ background: iconBg }}>
                <Laugh size={44} className="text-amber-500" />
              </div>
            </div>
            <div className="flex justify-center mb-3 relative z-[1]">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider" style={{ background: iconBg, color: '#d97706' }}>Daily Joke</span>
            </div>
            <h3 className="text-center text-xl font-bold text-black mb-3 relative z-[1] max-h-[20vh] overflow-y-auto break-words">
              {announcement.emoji && <span className="mr-1.5 text-2xl">{announcement.emoji}</span>}
              {announcement.title}
            </h3>
            <div className="rounded-2xl p-4 text-center relative z-[1] max-h-[min(40vh,22rem)] min-h-0 overflow-y-auto overscroll-contain" style={{ background: '#f6f8fa' }}>
              <AnnouncementContentDisplay content={announcement.content} className="text-black text-sm leading-relaxed" />
            </div>
            <p className="text-center text-xs text-gray-500 mt-4 relative z-[1]">A little laugh from your admin</p>
          </>
        )}

        {/* === ANNOUNCEMENT (text + optional image) === */}
        {isAnnouncement && (
          <>
            <div className="flex justify-center mb-4 relative z-[1]">
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center animate-egg-float" style={{ background: iconBg }}>
                <Megaphone size={44} className="text-[#0ea5e9]" />
              </div>
            </div>
            <div className="flex justify-center mb-3 relative z-[1]">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider" style={{ background: iconBg, color: '#0284c7' }}>Announcement</span>
            </div>
            <h3 className="text-center text-xl font-bold text-black mb-3 relative z-[1] max-h-[20vh] overflow-y-auto break-words">
              {announcement.emoji && <span className="mr-1.5 text-2xl">{announcement.emoji}</span>}
              {announcement.title}
            </h3>
            <div className="rounded-2xl p-4 text-center relative z-[1] max-h-[min(40vh,22rem)] min-h-0 overflow-y-auto overscroll-contain" style={{ background: '#f6f8fa' }}>
              <AnnouncementContentDisplay content={announcement.content} className="text-black text-sm leading-relaxed" />
            </div>
            {announcement.imageData && (
              <div className="mt-4 flex flex-col items-center gap-2 relative z-[1]">
                <img src={announcement.imageData} alt="Announcement" className="w-full h-auto max-w-full rounded-2xl max-h-[min(35vh,20rem)] object-contain" />
                <a
                  href={announcement.imageData}
                  download={`announcement-${announcement.title.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 30) || 'image'}.png`}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-gray-800 hover:bg-black transition-all hover:scale-105"
                >
                  <Download size={14} /> Download
                </a>
              </div>
            )}
            <p className="text-center text-xs text-gray-500 mt-4 relative z-[1]">Important message from your admin</p>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}

// Session-only queue: shows all announcements every login, one at a time.
// No localStorage persistence — fresh login = fresh popups.
export function AnnouncementQueue({ announcements, enabled }: { announcements: Announcement[]; enabled: boolean }) {
  const [queue, setQueue] = useState<Announcement[]>([]);
  const [current, setCurrent] = useState<Announcement | null>(null);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (!enabled || announcements.length === 0) {
      loadedRef.current = false;
      setCurrent(null);
      setQueue([]);
      return;
    }
    if (loadedRef.current) return;
    loadedRef.current = true;
    const sorted = [...announcements].sort((a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    setQueue(sorted);
    setCurrent(sorted[0] ?? null);
  }, [announcements, enabled]);

  const dismiss = () => {
    setQueue(prev => {
      const next = prev.slice(1);
      setCurrent(next[0] ?? null);
      return next;
    });
  };

  if (!current) return null;
  return <AnnouncementPopup announcement={current} onClose={dismiss} />;
}
