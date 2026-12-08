import { useRef, useState, type ReactNode } from 'react';
import { Upload, FileText, X, Loader2, CheckCircle2 } from 'lucide-react';
import { fileToDataUrl } from '../lib/db';
import { useToast } from '../context/ToastContext';

interface Props {
  accept: string; // e.g. 'application/pdf' or 'application/pdf,image/*'
  acceptLabel: string; // human description
  onUploaded: (file: File, dataUrl: string) => void;
  label?: string;
  currentFileName?: string;
}

export default function FileUpload({ accept, acceptLabel, onUploaded, label = 'Upload File', currentFileName }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState<string | undefined>(currentFileName);
  const toast = useToast();

  const acceptList = accept.split(',').map(a => a.trim());

  const validate = (file: File): string | null => {
    const isPdf = file.type === 'application/pdf';
    const isImage = file.type.startsWith('image/');
    if (acceptList.includes('application/pdf') && acceptList.some(a => a.startsWith('image/'))) {
      if (!isPdf && !isImage) return `Only ${acceptLabel} are allowed.`;
    } else if (acceptList.includes('application/pdf')) {
      if (!isPdf) return 'Only PDF files are allowed.';
    } else if (acceptList.some(a => a.startsWith('image/'))) {
      if (!isImage) return 'Only image files are allowed.';
    }
    if (file.size > 25 * 1024 * 1024) return 'File must be under 25 MB.';
    return null;
  };

  const handleFile = async (file: File) => {
    const err = validate(file);
    if (err) { toast.push('error', err); return; }

    setUploading(true);
    setProgress(0);
    // Simulate progress
    const interval = setInterval(() => {
      setProgress(p => {
        if (p >= 90) { clearInterval(interval); return 90; }
        return p + Math.random() * 18;
      });
    }, 120);

    try {
      const dataUrl = await fileToDataUrl(file);
      await new Promise(r => setTimeout(r, 400));
      clearInterval(interval);
      setProgress(100);
      setTimeout(() => {
        setFileName(file.name);
        setUploading(false);
        setProgress(0);
        onUploaded(file, dataUrl);
        toast.push('success', `${file.name} uploaded successfully.`);
      }, 300);
    } catch {
      clearInterval(interval);
      setUploading(false);
      setProgress(0);
      toast.push('error', 'Failed to read file. Please try again.');
    }
  };

  return (
    <div>
      <label className="label">{label}</label>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="w-full rounded-xl border-2 border-dashed p-6 flex flex-col items-center gap-2 transition-all duration-200 hover:border-lab-500 disabled:opacity-60"
        style={{ borderColor: 'var(--border)' }}
      >
        {uploading ? (
          <>
            <Loader2 size={28} className="text-lab-500 animate-spin" />
            <span className="text-sm font-medium text-main">Uploading… {Math.round(progress)}%</span>
            <div className="w-full max-w-[200px] h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
              <div className="h-full rounded-full transition-all duration-150" style={{ width: `${progress}%`, background: 'linear-gradient(90deg,#0798dc,#43d9ff)' }} />
            </div>
          </>
        ) : fileName ? (
          <>
            <CheckCircle2 size={26} style={{ color: '#0798dc' }} />
            <span className="text-sm font-semibold text-main">{fileName}</span>
            <span className="text-xs text-muted">Click to replace</span>
          </>
        ) : (
          <>
            <Upload size={26} className="text-lab-500" />
            <span className="text-sm font-semibold text-main">Click to browse</span>
            <span className="text-xs text-muted">{acceptLabel} · max 25 MB</span>
          </>
        )}
      </button>
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4" style={{ height: '100dvh' }}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className={`relative w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} card animate-scale-in max-h-[90dvh] overflow-y-auto overflow-x-hidden`}>
        <div className="flex items-center justify-between mb-4 pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
          <h3 className="font-display font-semibold text-lg text-main">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] transition-colors text-muted hover:text-main">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, subtitle }: { icon: ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'var(--surface-2)' }}>
        {icon}
      </div>
      <p className="font-display font-semibold text-main">{title}</p>
      {subtitle && <p className="text-sm text-muted mt-1">{subtitle}</p>}
    </div>
  );
}

export { FileText };
