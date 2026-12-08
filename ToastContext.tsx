import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';
interface Toast { id: string; type: ToastType; message: string; }
interface ToastCtx { push: (type: ToastType, message: string) => void; }

const Ctx = createContext<ToastCtx | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((type: ToastType, message: string) => {
    const id = `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }, []);
  const remove = (id: string) => setToasts(prev => prev.filter(t => t.id !== id));
  return (
    <Ctx.Provider value={{ push }}>
      {children}
      <div className="fixed top-4 right-4 z-[200] flex flex-col gap-2 w-[min(92vw,360px)]">
        {toasts.map(t => (
          <div key={t.id} className="animate-slide-in-right glass rounded-xl border p-3.5 flex items-start gap-3 shadow-xl" style={{ borderColor: 'var(--border)' }}>
            {t.type === 'success' && <CheckCircle2 size={20} className="text-emerald-500 shrink-0 mt-0.5" />}
            {t.type === 'error' && <XCircle size={20} className="text-rose-500 shrink-0 mt-0.5" />}
            {t.type === 'info' && <Info size={20} className="text-sky-500 shrink-0 mt-0.5" />}
            <p className="text-sm flex-1 text-main leading-snug">{t.message}</p>
            <button onClick={() => remove(t.id)} className="text-muted hover:text-main transition-colors"><X size={16} /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
export function useToast() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useToast must be inside ToastProvider');
  return ctx;
}
