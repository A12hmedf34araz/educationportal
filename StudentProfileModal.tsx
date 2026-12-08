import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X, User, Phone, Calendar, Globe, BookOpen, GraduationCap, Building2,
  Save, Camera, Loader2, Pencil,
} from 'lucide-react';
import { type Student, type StudentProfileUpdate, updateStudentProfile, fileToDataUrl } from '../lib/db';

type Mode = 'edit' | 'view';

interface Props {
  student: Student;
  mode: Mode;
  onClose: () => void;
  onSaved?: (updated: Student) => void;
}

export function StudentProfileModal({ student, mode, onClose, onSaved }: Props) {
  const canEdit = mode === 'edit';
  const [form, setForm] = useState<StudentProfileUpdate>({
    fatherName: student.fatherName ?? '',
    dateOfBirth: student.dateOfBirth ?? '',
    country: student.country ?? '',
    phoneNumber: student.phoneNumber ?? '',
    joiningDate: student.joiningDate ?? '',
    subject: student.subject ?? '',
    className: student.className ?? '',
    board: student.board ?? '',
    profilePhotoUrl: student.profilePhotoUrl ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (key: keyof StudentProfileUpdate, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
  };

  const handlePhoto = async (file: File) => {
    if (file.size > 4 * 1024 * 1024) return;
    setPhotoLoading(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      setForm(prev => ({ ...prev, profilePhotoUrl: dataUrl }));
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    const ok = await updateStudentProfile(student.id, form);
    setSaving(false);
    if (ok && onSaved) {
      onSaved({ ...student, ...form });
    }
    onClose();
  };

  const photo = form.profilePhotoUrl || student.profilePhotoUrl;

  const fields: Array<{ key: keyof StudentProfileUpdate; label: string; icon: typeof User; type?: string; placeholder?: string }> = [
    { key: 'fatherName', label: "Father's Name", icon: User, placeholder: 'e.g. Muhammad Khan' },
    { key: 'dateOfBirth', label: 'Date of Birth', icon: Calendar, type: 'date' },
    { key: 'phoneNumber', label: 'Phone Number', icon: Phone, placeholder: 'e.g. +92 300 1234567' },
    { key: 'country', label: 'Country', icon: Globe, placeholder: 'e.g. Pakistan' },
    { key: 'joiningDate', label: 'Joining Date', icon: Calendar, type: 'date' },
    { key: 'subject', label: 'Subject', icon: BookOpen, placeholder: 'e.g. Chemistry' },
    { key: 'className', label: 'Class', icon: GraduationCap, placeholder: 'e.g. 9th Grade' },
    { key: 'board', label: 'Board', icon: Building2, placeholder: 'e.g. FBISE' },
  ];

  return createPortal(
    <div className="fixed inset-0 z-[180] flex items-start sm:items-center justify-center overflow-y-auto p-3 sm:p-4" style={{ height: '100dvh' }}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={onClose} />

      <div className="relative w-full max-w-lg max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain rounded-2xl animate-scale-in" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        {/* Header with photo */}
        <div className="relative h-24 rounded-t-2xl" style={{ background: 'linear-gradient(135deg, rgba(7,152,220,0.25), rgba(67,217,255,0.1))' }}>
          <button onClick={onClose} className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center bg-black/20 hover:bg-black/40 text-white transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="px-6 pb-6">
          {/* Photo */}
          <div className="flex items-end gap-4 -mt-12 mb-4">
            <div className="relative shrink-0">
              <div className="w-24 h-24 rounded-2xl flex items-center justify-center text-white font-bold text-3xl overflow-hidden shadow-lg" style={{ background: '#0798dc', border: '3px solid var(--surface)' }}>
                {photo ? <img src={photo} alt={student.name} className="w-full h-full object-cover" /> : student.name?.[0]?.toUpperCase() ?? '?'}
              </div>
              {canEdit && (
                <>
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full flex items-center justify-center text-white shadow-md transition-transform hover:scale-110"
                    style={{ background: '#0798dc' }}
                    title="Upload photo"
                  >
                    {photoLoading ? <Loader2 size={15} className="animate-spin" /> : <Camera size={15} />}
                  </button>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handlePhoto(f); }} />
                </>
              )}
            </div>
            <div className="pb-1 min-w-0">
              <h3 className="font-display font-bold text-lg text-main truncate">{student.name}</h3>
              <p className="text-xs text-muted font-mono">Roll No. {student.rollNumber}</p>
            </div>
          </div>

          {/* Fields */}
          <div className="grid sm:grid-cols-2 gap-4">
            {fields.map(f => {
              const Icon = f.icon;
              const val = (form[f.key] as string) ?? '';
              return (
                <div key={f.key}>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-muted mb-1.5">
                    <Icon size={13} className="shrink-0" /> {f.label}
                  </label>
                  {canEdit ? (
                    <input
                      className="input"
                      type={f.type ?? 'text'}
                      value={val}
                      onChange={e => set(f.key, e.target.value)}
                      placeholder={f.placeholder ?? ''}
                    />
                  ) : (
                    <p className="text-sm text-main px-3 py-2.5 rounded-lg" style={{ background: 'var(--surface-2)' }}>
                      {val || <span className="text-muted italic">Not set</span>}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Actions */}
          {canEdit && (
            <button onClick={handleSave} disabled={saving} className="btn-primary w-full mt-5 disabled:opacity-60">
              {saving ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : <><Save size={16} /> Save Profile</>}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

/** Compact trigger button + modal in one, for teacher student cards. */
export function StudentProfileButton({ student, onSaved }: { student: Student; onSaved?: (s: Student) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="p-2 rounded-lg hover:bg-[var(--surface-2)] text-muted hover:text-main transition-colors"
        title="View / Edit Profile"
      >
        <User size={16} />
      </button>
      {open && <StudentProfileModal student={student} mode="edit" onClose={() => setOpen(false)} onSaved={onSaved} />}
    </>
  );
}

/** View-only trigger for admin/student. */
export function StudentProfileViewButton({ student, label }: { student: Student; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={label ? "flex items-center gap-1.5 text-xs font-semibold accent-text hover:underline" : "p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted hover:text-main transition-colors"}
        title="View Profile"
      >
        {label ? <><User size={13} /> {label}</> : <User size={14} />}
      </button>
      {open && <StudentProfileModal student={student} mode="view" onClose={() => setOpen(false)} />}
    </>
  );
}
