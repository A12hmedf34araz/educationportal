import { useState, useEffect, useRef } from 'react';
import { UserPlus, Trash2, Users, AlertTriangle, X, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { addStudent, deleteStudent as dbDeleteStudent, searchStudentsGlobal, type Student, type EnrolledTeacher } from '../lib/db';
import Avatar from '../components/Avatar';
import { StudentProfileButton } from '../components/StudentProfileModal';

export default function TeacherStudents() {
  const { db, user, refresh } = useAuth();
  const toast = useToast();
  const [name, setName] = useState('');
  const [roll, setRoll] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [selectedExisting, setSelectedExisting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Student | null>(null);
  const [suggestions, setSuggestions] = useState<Array<{ id: string; name: string; rollNumber: string; teachers: EnrolledTeacher[] }>>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const q = (lastTypedField.current === 'name' ? name.trim() : roll.trim()) || name.trim() || roll.trim();
    if (q.length < 2) { setSuggestions([]); setShowSuggestions(false); return; }
    let cancelled = false;
    const t = setTimeout(async () => {
      const results = await searchStudentsGlobal(q, 5);
      if (!cancelled) { setSuggestions(results); setShowSuggestions(true); }
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [name, roll]);

  // Track which field the user is actively typing in for better suggestions
  const lastTypedField = useRef<'name' | 'roll'>('name');

  const [search, setSearch] = useState('');

  // Auto-detect existing student by exact roll number match → disable password
  useEffect(() => {
    const norm = roll.trim();
    if (!norm) { setSelectedExisting(false); return; }
    const match = suggestions.find(s => s.rollNumber.toLowerCase() === norm.toLowerCase());
    if (match) {
      setSelectedExisting(true);
      setName(match.name);
      setPassword('');
    } else {
      setSelectedExisting(false);
    }
  }, [roll, suggestions]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { toast.push('error', 'Student name is required.'); return; }
    if (!roll.trim()) { toast.push('error', 'Roll number is required.'); return; }
    if (!selectedExisting && !password.trim()) { toast.push('error', 'Password is required for a new student.'); return; }
    setSaving(true);
    const result = await addStudent(user!.teacherId, name.trim(), roll.trim(), password || 'existing');
    setSaving(false);
    if (!result) { toast.push('error', 'Failed to add student. Please try again.'); return; }
    await refresh();
    if (result.enrolled) {
      toast.push('success', `Enrolled ${result.student.name} (${result.student.rollNumber}). Student can now log in.`);
    } else {
      toast.push('info', `${result.student.name} (${result.student.rollNumber}) is already enrolled with you.`);
    }
    setName(''); setRoll(''); setPassword(''); setSelectedExisting(false);
  };

  const remove = async (s: Student) => {
    await dbDeleteStudent(s.id, user!.teacherId);
    await refresh();
    setConfirmDelete(null);
    toast.push('success', `Removed ${s.name} and all their data.`);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Add form */}
      <form onSubmit={add} className="card">
        <div className="flex items-center gap-2 mb-5">
          <UserPlus size={20} className="accent-text" />
          <h3 className="font-display font-semibold text-main text-lg">Add Student</h3>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="label">Full Name</label>
            <input className="input" value={name} onChange={e => { setName(e.target.value); lastTypedField.current = 'name'; }} placeholder="e.g. Ahmed Khan" />
          </div>
          <div>
            <label className="label">Roll Number</label>
            <input className="input" value={roll} onChange={e => { setRoll(e.target.value); lastTypedField.current = 'roll'; }} placeholder="e.g. CH9-01" />
          </div>
          <div>
            <label className="label">Password {selectedExisting && <span className="text-muted font-normal">(existing student — not needed)</span>}</label>
            <input className="input" value={password} onChange={e => setPassword(e.target.value)} placeholder={selectedExisting ? 'Existing password kept' : 'Set a password'} disabled={selectedExisting} style={selectedExisting ? { opacity: 0.5, cursor: 'not-allowed' } : undefined} />
          </div>
        </div>
        <button type="submit" disabled={saving} className="btn-primary mt-5 disabled:opacity-60">
          <UserPlus size={16} /> {saving ? 'Adding…' : selectedExisting ? 'Enroll Student' : 'Add Student'}
        </button>
        <p className="text-xs text-muted mt-3">
          {selectedExisting
            ? 'This student already has an account. They will be enrolled with you using their existing password. No new password needed.'
            : 'If the roll number matches an existing student, the password field will disable automatically and the student will be enrolled. Otherwise, set a password for the new student.'}
        </p>
        {showSuggestions && suggestions.length > 0 && (
          <div className="mt-4 rounded-xl border" style={{ borderColor: 'var(--border)' }}>
            <p className="text-xs font-semibold text-muted uppercase tracking-wide px-4 pt-3 pb-2">Existing students — enroll instead of creating a duplicate</p>
            <div className="space-y-1 px-2 pb-2">
              {suggestions.map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => { setName(s.name); setRoll(s.rollNumber); setSelectedExisting(true); setShowSuggestions(false); }}
                  className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-[var(--surface-2)] transition-colors text-left"
                >
                  <Avatar name={s.name} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-main truncate">{s.name}</p>
                    <p className="text-xs text-muted font-mono">{s.rollNumber}</p>
                  </div>
                  <div className="flex flex-wrap gap-1 justify-end max-w-[40%]">
                    {s.teachers.map(t => (
                      <span key={t.teacherId} className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                        {t.teacherName}
                      </span>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </form>

      {/* Student list */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Users size={20} className="accent-text" />
          <h3 className="font-display font-semibold text-main text-lg">My Students ({db.students.length})</h3>
        </div>
        {db.students.length === 0 ? (
          <p className="text-sm text-muted py-8 text-center">No students added yet. Add students above so they can log in.</p>
        ) : (
          <>
          <div className="relative mb-4">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search by name or roll number…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {db.students.filter(s => !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.rollNumber.toLowerCase().includes(search.toLowerCase())).map(s => {
              const subs = db.submissions.filter(sub => sub.studentId === s.id).length;
              const att = db.attendance.filter(a => a.studentId === s.id).length;
              return (
                <div key={s.id} className="rounded-xl p-4 card-hover" style={{ background: 'var(--surface-2)' }}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={s.name} avatarUrl={s.avatarUrl} size={40} />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-main truncate">{s.name}</p>
                        <p className="text-xs text-muted font-mono">{s.rollNumber}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <StudentProfileButton student={s} onSaved={() => refresh()} />
                      <button onClick={() => setConfirmDelete(s)} className="p-2 rounded-lg hover:bg-rose-500/10 text-muted hover:text-rose-500 transition-colors" title="Delete">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-4 mt-3 text-xs text-muted">
                    <span>{subs} submissions</span>
                    <span>{att} attendance marks</span>
                  </div>
                </div>
              );
            })}
          </div>
          </>
        )}
      </div>

      {/* Delete confirm */}
      {confirmDelete && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmDelete(null)} />
          <div className="relative card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-500/15">
                <AlertTriangle size={20} className="text-rose-500" />
              </div>
              <h3 className="font-display font-semibold text-main">Remove student?</h3>
            </div>
            <p className="text-sm text-muted mb-2">
              <span className="font-semibold text-main">{confirmDelete.name}</span> ({confirmDelete.rollNumber}) will be permanently removed along with all their submissions, attendance, quiz attempts, and messages.
            </p>
            <p className="text-xs text-muted mb-5">This cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={() => remove(confirmDelete)} className="btn-danger flex-1">Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
