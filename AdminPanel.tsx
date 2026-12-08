import { useState, useEffect } from 'react';
import {
  Shield, Trash2, AlertTriangle, RefreshCw, ChevronDown, ChevronRight,
  Users, KeyRound, Eye, EyeOff, Plus, Pencil, X, Copy, Check, Lock,
  Mail, Globe, Inbox, CheckCircle2, XCircle, Clock, Search,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import {
  listAllTeachers, deleteTeacher, listAllStudents, listAllEnrollments, deleteStudentAdmin,
  adminRegisterTeacher, adminUpdateTeacher, updateStudent,
  listAllAdmins, adminUpdateAdmin,
  generateTeacherSecureCode, generateAdminSecureCode,
  fetchTeacherPortalRequests, updateTeacherPortalRequestStatus, deleteTeacherPortalRequest,
  type Teacher, type Student, type Admin, type TeacherPortalRequest,
} from '../lib/db';
import { StudentProfileViewButton } from '../components/StudentProfileModal';

export default function AdminPanel() {
  const toast = useToast();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [enrollments, setEnrollments] = useState<Array<{ studentId: string; teacherId: string }>>([]);
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [showPw, setShowPw] = useState<Set<string>>(new Set());
  const [showCode, setShowCode] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Teacher registration/edit modal
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [tName, setTName] = useState('');
  const [tPassword, setTPassword] = useState('');
  const [tSecureCode, setTSecureCode] = useState('');
  const [tCountry, setTCountry] = useState('');
  const [tEmail, setTEmail] = useState('');

  // Admin edit modal
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<Admin | null>(null);
  const [aName, setAName] = useState('');
  const [aPassword, setAPassword] = useState('');
  const [aSecureCode, setASecureCode] = useState('');
  const [aGmail, setAGmail] = useState('');

  // Delete confirmations
  const [confirmDeleteTeacher, setConfirmDeleteTeacher] = useState<Teacher | null>(null);
  const [confirmDeleteStudent, setConfirmDeleteStudent] = useState<{ student: Student; teacherId: string; teacherName: string } | null>(null);

  // Student edit modal
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [sEditName, setSEditName] = useState('');
  const [sEditRoll, setSEditRoll] = useState('');
  const [sEditPassword, setSEditPassword] = useState('');
  const [savingStudent, setSavingStudent] = useState(false);

  // Teacher portal requests
  const [portalRequests, setPortalRequests] = useState<TeacherPortalRequest[]>([]);
  const [requestFilter, setRequestFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');

  const load = async () => {
    setLoading(true);
    const [t, s, e, a, r] = await Promise.all([listAllTeachers(), listAllStudents(), listAllEnrollments(), listAllAdmins(), fetchTeacherPortalRequests()]);
    setTeachers(t); setStudents(s); setEnrollments(e); setAdmins(a); setPortalRequests(r);
    setLoading(false);
  };

  useEffect(() => {
    load();
    // No auto-refresh interval — admin refreshes manually via the button
  }, []);

  const toggleExpand = (id: string) => setExpanded(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const togglePw = (id: string) => setShowPw(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleCode = (id: string) => setShowCode(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
    toast.push('success', 'Copied to clipboard.');
  };

  const approveRequest = async (r: TeacherPortalRequest) => {
    await updateTeacherPortalRequestStatus(r.id, 'approved');
    await load();
    toast.push('success', `Request from ${r.name} marked as approved.`);
  };

  const rejectRequest = async (r: TeacherPortalRequest) => {
    await updateTeacherPortalRequestStatus(r.id, 'rejected');
    await load();
    toast.push('success', `Request from ${r.name} marked as rejected.`);
  };

  const removeRequest = async (r: TeacherPortalRequest) => {
    await deleteTeacherPortalRequest(r.id);
    await load();
    toast.push('success', 'Request deleted.');
  };

  const filteredRequests = portalRequests.filter(r => requestFilter === 'all' ? true : r.status === requestFilter);
  const pendingCount = portalRequests.filter(r => r.status === 'pending').length;

  const removeTeacher = async (t: Teacher) => {
    await deleteTeacher(t.id);
    setConfirmDeleteTeacher(null);
    await load();
    toast.push('success', `Teacher "${t.name}" and all their data deleted.`);
  };

  const removeStudent = async (studentId: string, teacherId: string) => {
    await deleteStudentAdmin(studentId, teacherId);
    setConfirmDeleteStudent(null);
    await load();
    toast.push('success', 'Student removed from class.');
  };

  const openEditStudent = (s: Student) => {
    setEditingStudent(s);
    setSEditName(s.name);
    setSEditRoll(s.rollNumber);
    setSEditPassword('');
  };

  const saveStudent = async () => {
    if (!editingStudent) return;
    if (!sEditName.trim()) { toast.push('error', 'Name cannot be empty.'); return; }
    if (!sEditRoll.trim()) { toast.push('error', 'Roll number cannot be empty.'); return; }
    if (students.some(s => s.id !== editingStudent.id && s.rollNumber.toLowerCase() === sEditRoll.trim().toLowerCase())) {
      toast.push('error', `Roll number "${sEditRoll.trim()}" already exists.`); return;
    }
    setSavingStudent(true);
    try {
      await updateStudent(editingStudent.id, {
        name: sEditName.trim(),
        rollNumber: sEditRoll.trim(),
        ...(sEditPassword.trim() ? { password: sEditPassword.trim() } : {}),
      });
      setEditingStudent(null);
      await load();
      toast.push('success', 'Student updated successfully.');
    } catch {
      toast.push('error', 'Failed to update student.');
    } finally {
      setSavingStudent(false);
    }
  };

  // ── Teacher modal handlers ──
  const openAddTeacher = () => {
    setEditingTeacher(null);
    setTName(''); setTPassword(''); setTSecureCode(generateTeacherSecureCode()); setTCountry(''); setTEmail('');
    setShowTeacherModal(true);
  };

  const openEditTeacher = (t: Teacher) => {
    setEditingTeacher(t);
    setTName(t.name); setTPassword(t.passwordPlain ?? ''); setTSecureCode(t.secureCode ?? ''); setTCountry(t.country ?? ''); setTEmail(t.email ?? '');
    setShowTeacherModal(true);
  };

  const saveTeacher = async () => {
    if (!tName.trim()) { toast.push('error', 'Teacher name is required.'); return; }
    if (!tPassword.trim()) { toast.push('error', 'Password is required.'); return; }
    if (!tSecureCode.trim()) { toast.push('error', 'Secure code is required.'); return; }
    if (editingTeacher) {
      await adminUpdateTeacher(editingTeacher.id, {
        name: tName.trim(),
        password: tPassword,
        secureCode: tSecureCode.trim(),
        country: tCountry.trim(),
        email: tEmail.trim(),
      });
      toast.push('success', 'Teacher updated.');
    } else {
      const t = await adminRegisterTeacher(tName.trim(), tPassword, tSecureCode.trim(), tCountry.trim(), tEmail.trim());
      if (!t) { toast.push('error', 'Failed to register teacher.'); return; }
      toast.push('success', `Teacher "${tName.trim()}" registered with secure code ${tSecureCode.trim()}.`);
    }
    setShowTeacherModal(false);
    await load();
  };

  // ── Admin modal handlers ──
  const openEditAdmin = (a: Admin) => {
    setEditingAdmin(a);
    setAName(a.name); setAPassword(a.passwordPlain ?? ''); setASecureCode(a.secureCode ?? ''); setAGmail(a.gmail ?? '');
    setShowAdminModal(true);
  };

  const saveAdmin = async () => {
    if (!editingAdmin) return;
    if (!aName.trim()) { toast.push('error', 'Admin name is required.'); return; }
    if (!aPassword.trim()) { toast.push('error', 'Password is required.'); return; }
    if (!aSecureCode.trim()) { toast.push('error', 'Secure code is required.'); return; }
    await adminUpdateAdmin(editingAdmin.id, {
      name: aName.trim(),
      password: aPassword,
      secureCode: aSecureCode.trim(),
      gmail: aGmail.trim(),
    });
    toast.push('success', 'Admin credentials updated.');
    setShowAdminModal(false);
    await load();
  };

  return (
    <div className="space-y-6 animate-page-enter">
      {/* ============ TEACHER PORTAL REQUESTS ============ */}
      <div className="card card-hover">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Inbox size={20} className="accent-text" />
            <h3 className="font-display font-semibold text-main text-lg">Teacher Portal Requests</h3>
            {pendingCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-bold text-white" style={{ background: '#f59e0b' }}>{pendingCount} pending</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid var(--border)' }}>
              {(['pending', 'approved', 'rejected', 'all'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setRequestFilter(f)}
                  className={`px-3 py-1.5 text-xs font-medium capitalize transition-colors ${requestFilter === f ? 'text-white' : 'text-muted hover:bg-[var(--surface-2)]'}`}
                  style={requestFilter === f ? { background: '#0798dc' } : {}}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-muted py-8 text-center">Loading…</p>
        ) : filteredRequests.length === 0 ? (
          <p className="text-sm text-muted py-8 text-center">No {requestFilter} requests.</p>
        ) : (
          <div className="space-y-3 stagger">
            {filteredRequests.map(r => (
              <div key={r.id} className="rounded-xl border p-4" style={{ borderColor: r.status === 'pending' ? 'rgba(245,158,11,0.3)' : r.status === 'approved' ? 'rgba(34,197,94,0.3)' : 'rgba(244,63,94,0.3)', background: 'rgba(241,245,249,0.6)' }}>
                <div className="flex items-start gap-3 flex-wrap">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold shrink-0" style={{ background: r.status === 'pending' ? '#f59e0b' : r.status === 'approved' ? '#22c55e' : '#f43f5e' }}>
                    {r.status === 'pending' ? <Clock size={18} /> : r.status === 'approved' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-main">{r.name}</p>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${r.status === 'pending' ? 'text-amber-600' : r.status === 'approved' ? 'text-emerald-600' : 'text-rose-600'}`} style={{ background: r.status === 'pending' ? 'rgba(245,158,11,0.1)' : r.status === 'approved' ? 'rgba(34,197,94,0.1)' : 'rgba(244,63,94,0.1)' }}>
                        {r.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      <span className="flex items-center gap-1 text-xs text-muted"><Mail size={11} /> {r.email}</span>
                      <span className="flex items-center gap-1 text-xs text-muted"><Globe size={11} /> {r.country}</span>
                    </div>
                    {r.message && <p className="text-xs text-muted mt-2 italic">"{r.message}"</p>}
                    <p className="text-[10px] text-muted mt-1.5">{new Date(r.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {r.status === 'pending' && (
                      <>
                        <button onClick={() => approveRequest(r)} className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-emerald-600 hover:bg-emerald-500/10 transition-colors" title="Mark approved">
                          <CheckCircle2 size={15} />
                        </button>
                        <button onClick={() => rejectRequest(r)} className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-500/10 transition-colors" title="Mark rejected">
                          <XCircle size={15} />
                        </button>
                      </>
                    )}
                    <button onClick={() => copyToClipboard(r.email, r.id)} className="p-1.5 rounded-lg text-muted hover:bg-[var(--surface-2)] transition-colors" title="Copy email">
                      {copiedId === r.id ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                    </button>
                    <button onClick={() => removeRequest(r)} className="p-1.5 rounded-lg text-muted hover:bg-rose-500/10 hover:text-rose-500 transition-colors" title="Delete request">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-muted mt-3">Teachers submit the request form from the landing page. Review their details, create their account, then email them their login credentials.</p>
      </div>

      {/* ============ ADMIN SELF-MANAGEMENT ============ */}
      <div className="card card-hover">
        <div className="flex items-center gap-2 mb-5">
          <Shield size={20} className="text-rose-500" />
          <h3 className="font-display font-semibold text-main text-lg">Admin Account</h3>
        </div>
        {admins.length === 0 ? (
          <p className="text-sm text-muted py-4 text-center">No admin accounts found.</p>
        ) : (
          <div className="space-y-3">
            {admins.map(a => (
              <div key={a.id} className="rounded-xl p-4 border" style={{ borderColor: 'rgba(99,102,241,0.3)', background: 'rgba(241,245,249,0.6)' }}>
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold shrink-0" style={{ background: '#e11d48' }}>
                    <Shield size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-main">{a.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <KeyRound size={11} className="text-muted" />
                      <p className="text-xs text-muted font-mono">
                        {showCode.has(a.id) ? (a.secureCode ?? '—') : '••••••••••'}
                      </p>
                      <button onClick={() => toggleCode(a.id)} className="p-0.5 rounded hover:bg-[var(--surface-2)] text-muted">
                        {showCode.has(a.id) ? <EyeOff size={11} /> : <Eye size={11} />}
                      </button>
                      {a.secureCode && (
                        <button onClick={() => copyToClipboard(a.secureCode!, a.id)} className="p-0.5 rounded hover:bg-[var(--surface-2)] text-muted" title="Copy">
                          {copiedId === a.id ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <Lock size={11} className="text-muted" />
                      <p className="text-xs text-muted font-mono">
                        {showPw.has(a.id) ? (a.passwordPlain ?? a.passwordHash) : '••••••••'}
                      </p>
                      <button onClick={() => togglePw(a.id)} className="p-0.5 rounded hover:bg-[var(--surface-2)] text-muted">
                        {showPw.has(a.id) ? <EyeOff size={11} /> : <Eye size={11} />}
                      </button>
                    </div>
                  </div>
                  <span className="text-xs text-muted shrink-0 hidden sm:block">Since {new Date(a.createdAt).toLocaleDateString()}</span>
                  <button onClick={() => openEditAdmin(a)} className="btn-ghost !px-3 !py-2 shrink-0">
                    <Pencil size={15} /> <span className="hidden sm:inline">Edit</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-muted mt-3">Admin accounts can be edited but not deleted.</p>
      </div>

      {/* ============ TEACHER MANAGEMENT ============ */}
      <div className="card card-hover">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Users size={20} className="accent-text" />
            <h3 className="font-display font-semibold text-main text-lg">Teachers & Students</h3>
          </div>
          <div className="flex gap-2">
            <button onClick={openAddTeacher} className="btn-primary !text-xs"><Plus size={14} /> Register Teacher</button>
            <button onClick={load} className="btn-ghost text-xs"><RefreshCw size={14} /> Refresh</button>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-muted py-8 text-center">Loading…</p>
        ) : teachers.length === 0 ? (
          <p className="text-sm text-muted py-8 text-center">No teachers registered yet. Click "Register Teacher" to add one.</p>
        ) : (
          <>
          <div className="relative mb-4">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9 text-sm" placeholder="Search teachers by name or students by name / roll number…" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>
          {(() => {
            const q = searchQuery.trim().toLowerCase();
            const filteredTeachers = q
              ? teachers.filter(t => {
                  if (t.name.toLowerCase().includes(q)) return true;
                  const tStudentIds = new Set(enrollments.filter(e => e.teacherId === t.id).map(e => e.studentId));
                  const hasMatchingStudent = students.some(s => tStudentIds.has(s.id) && (s.name.toLowerCase().includes(q) || s.rollNumber.toLowerCase().includes(q)));
                  return hasMatchingStudent;
                })
              : teachers;
            if (filteredTeachers.length === 0) {
              return <p className="text-sm text-muted py-8 text-center">No results for "{searchQuery}".</p>;
            }
            return (
          <div className="space-y-3 stagger">
            {filteredTeachers.map(t => {
              const teacherStudentIds = new Set(enrollments.filter(e => e.teacherId === t.id).map(e => e.studentId));
              const teacherStudents = students.filter(s => teacherStudentIds.has(s.id));
              const q2 = searchQuery.trim().toLowerCase();
              const filteredStudents = q2
                ? teacherStudents.filter(s => s.name.toLowerCase().includes(q2) || s.rollNumber.toLowerCase().includes(q2))
                : teacherStudents;
              const isOpen = expanded.has(t.id);
              return (
                <div key={t.id} className="rounded-xl border card-hover" style={{ borderColor: 'rgba(99,102,241,0.3)', background: 'rgba(241,245,249,0.6)' }}>
                  {/* Teacher row */}
                  <div className="flex items-center gap-3 p-4">
                    <button onClick={() => toggleExpand(t.id)} className="p-1 rounded hover:bg-[var(--surface-2)] text-muted shrink-0">
                      {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                    </button>
                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold shrink-0 overflow-hidden" style={{ background: '#0798dc' }}>
                      {t.avatarUrl ? <img src={t.avatarUrl} alt={t.name} className="w-full h-full object-cover" /> : t.name[0]?.toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-main truncate">{t.name}</p>
                      {t.country && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <Globe size={11} className="text-muted" />
                          <p className="text-xs text-muted truncate">{t.country}</p>
                        </div>
                      )}
                      {t.email && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <Mail size={11} className="text-muted" />
                          <p className="text-xs text-muted truncate">{t.email}</p>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <KeyRound size={11} className="text-muted" />
                        <p className="text-xs text-muted font-mono truncate">
                          {showCode.has(t.id) ? (t.secureCode ?? '—') : '••••••••••'}
                        </p>
                        <button onClick={() => toggleCode(t.id)} className="p-0.5 rounded hover:bg-[var(--surface-2)] text-muted">
                          {showCode.has(t.id) ? <EyeOff size={11} /> : <Eye size={11} />}
                        </button>
                        {t.secureCode && (
                          <button onClick={() => copyToClipboard(t.secureCode!, t.id)} className="p-0.5 rounded hover:bg-[var(--surface-2)] text-muted" title="Copy">
                            {copiedId === t.id ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
                          </button>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Lock size={11} className="text-muted" />
                        <p className="text-xs text-muted font-mono truncate">
                          {showPw.has(t.id) ? (t.passwordPlain ?? t.passwordHash) : '••••••••'}
                        </p>
                        <button onClick={() => togglePw(t.id)} className="p-0.5 rounded hover:bg-[var(--surface-2)] text-muted">
                          {showPw.has(t.id) ? <EyeOff size={11} /> : <Eye size={11} />}
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => openEditTeacher(t)} className="btn-ghost !px-3 !py-2" title="Edit teacher">
                        <Pencil size={15} /> <span className="hidden sm:inline">Edit</span>
                      </button>
                      <button onClick={() => setConfirmDeleteTeacher(t)} className="btn-ghost !px-3 !py-2 hover:!border-rose-500 hover:!text-rose-500" title="Delete teacher">
                        <Trash2 size={15} /> <span className="hidden sm:inline">Delete</span>
                      </button>
                    </div>
                  </div>

                  {/* Students under this teacher */}
                  {isOpen && (
                    <div className="border-t px-4 pb-3" style={{ borderColor: 'var(--border)' }}>
                      <div className="flex items-center gap-2 py-3">
                        <Users size={14} className="text-muted" />
                        <p className="text-xs font-semibold text-muted uppercase tracking-wider">
                          {teacherStudents.length} Student{teacherStudents.length === 1 ? '' : 's'}
                        </p>
                      </div>
                      {teacherStudents.length === 0 ? (
                        <p className="text-xs text-muted py-2 pl-6">No students added.</p>
                      ) : (
                        <div className="space-y-2">
                          {filteredStudents.map(s => (
                            <div key={s.id} className="flex items-center gap-3 p-2.5 rounded-lg" style={{ background: 'rgba(241,245,249,0.7)', border: '1px solid rgba(203,213,225,0.4)' }}>
                              <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold text-xs shrink-0 overflow-hidden" style={{ background: '#0ea5e9' }}>
                                {s.avatarUrl ? <img src={s.avatarUrl} alt={s.name} className="w-full h-full object-cover" /> : s.name[0]?.toUpperCase()}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-main truncate">{s.name}</p>
                                <p className="text-xs text-muted font-mono">{s.rollNumber}</p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <StudentProfileViewButton student={s} />
                                <KeyRound size={11} className="text-muted" />
                                <p className="text-xs text-muted font-mono truncate max-w-[120px]">
                                  {showPw.has(s.id) ? (s.passwordPlain ?? s.passwordHash) : '••••••'}
                                </p>
                                <button onClick={() => togglePw(s.id)} className="p-0.5 rounded hover:bg-[var(--surface)] text-muted">
                                  {showPw.has(s.id) ? <EyeOff size={11} /> : <Eye size={11} />}
                                </button>
                              </div>
                              <button onClick={() => openEditStudent(s)} className="p-1.5 rounded-lg hover:bg-[var(--surface)] text-muted hover:text-main transition-colors shrink-0" title="Edit student">
                                <Pencil size={13} />
                              </button>
                              <button onClick={() => setConfirmDeleteStudent({ student: s, teacherId: t.id, teacherName: t.name })} className="p-1.5 rounded-lg hover:bg-rose-500/10 text-muted hover:text-rose-500 transition-colors shrink-0">
                                <Trash2 size={13} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
            );
          })()}
          </>
        )}
        <p className="text-xs text-muted mt-4">
          Register teachers with a unique secure code. Teachers use their secure code + name + password to log in. Edit or delete teachers anytime.
        </p>
      </div>

      {/* ============ TEACHER MODAL ============ */}
      {showTeacherModal && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowTeacherModal(false)} />
          <div className="relative card max-w-md w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Users size={20} className="accent-text" />
                <h3 className="font-display font-semibold text-main text-lg">{editingTeacher ? 'Edit Teacher' : 'Register Teacher'}</h3>
              </div>
              <button onClick={() => setShowTeacherModal(false)} className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">Teacher Name</label>
                <input className="input" value={tName} onChange={e => setTName(e.target.value)} placeholder="e.g. Ahmed Faraz" autoFocus />
              </div>
              <div>
                <label className="label">Country</label>
                <input className="input" value={tCountry} onChange={e => setTCountry(e.target.value)} placeholder="e.g. Pakistan" />
              </div>
              <div>
                <label className="label">Email</label>
                <input className="input" type="email" value={tEmail} onChange={e => setTEmail(e.target.value)} placeholder="teacher@email.com" />
              </div>
              <div>
                <label className="label">Login Password</label>
                <input className="input" value={tPassword} onChange={e => setTPassword(e.target.value)} placeholder="Set a password for the teacher" />
              </div>
              <div>
                <label className="label">Secure Code (for teacher login)</label>
                <div className="flex gap-2">
                  <input className="input font-mono" value={tSecureCode} onChange={e => setTSecureCode(e.target.value)} placeholder="Auto-generated" />
                  <button type="button" onClick={() => setTSecureCode(generateTeacherSecureCode())} className="btn-ghost shrink-0 !text-xs" title="Generate new code">
                    <RefreshCw size={14} />
                  </button>
                </div>
                <p className="text-xs text-muted mt-1">The teacher will use this code along with their name and password to log in.</p>
              </div>
              <button onClick={saveTeacher} className="btn-primary w-full">
                {editingTeacher ? 'Save Changes' : 'Register Teacher'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ ADMIN MODAL ============ */}
      {showAdminModal && editingAdmin && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowAdminModal(false)} />
          <div className="relative card max-w-md w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Shield size={20} className="text-rose-500" />
                <h3 className="font-display font-semibold text-main text-lg">Edit Admin Account</h3>
              </div>
              <button onClick={() => setShowAdminModal(false)} className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">Admin Name</label>
                <input className="input" value={aName} onChange={e => setAName(e.target.value)} placeholder="Admin name" autoFocus />
              </div>
              <div>
                <label className="label">Password</label>
                <input className="input" value={aPassword} onChange={e => setAPassword(e.target.value)} placeholder="Admin password" />
              </div>
              <div>
                <label className="label">Admin Secure Code</label>
                <div className="flex gap-2">
                  <input className="input font-mono" value={aSecureCode} onChange={e => setASecureCode(e.target.value)} placeholder="Admin secure code" />
                  <button type="button" onClick={() => setASecureCode(generateAdminSecureCode())} className="btn-ghost shrink-0 !text-xs" title="Generate new code">
                    <RefreshCw size={14} />
                  </button>
                </div>
                <p className="text-xs text-muted mt-1">This code is required for admin login. Keep it safe.</p>
              </div>
              <div>
                <label className="label">Admin Gmail (visible to teachers & students)</label>
                <input className="input" type="email" value={aGmail} onChange={e => setAGmail(e.target.value)} placeholder="admin@gmail.com" />
                <p className="text-xs text-muted mt-1">This gmail will be shown to teachers and students so they can contact you.</p>
              </div>
              <button onClick={saveAdmin} className="btn-primary w-full" style={{ background: '#e11d48' }}>
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete teacher confirm */}
      {confirmDeleteTeacher && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmDeleteTeacher(null)} />
          <div className="relative card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-500/15"><AlertTriangle size={20} className="text-rose-500" /></div>
              <h3 className="font-display font-semibold text-main">Delete teacher?</h3>
            </div>
            <p className="text-sm text-muted mb-2 break-words">
              <span className="font-semibold text-main">{confirmDeleteTeacher.name}</span> and all their students, tests, submissions, quizzes, attendance, messages, and notes will be permanently deleted.
            </p>
            <p className="text-xs text-muted mb-5">This cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDeleteTeacher(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={() => removeTeacher(confirmDeleteTeacher)} className="btn-danger flex-1">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* ============ STUDENT EDIT MODAL ============ */}
      {editingStudent && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setEditingStudent(null)} />
          <div className="relative card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Pencil size={18} className="accent-text" />
                <h3 className="font-display font-semibold text-main text-lg">Edit Student</h3>
              </div>
              <button onClick={() => setEditingStudent(null)} className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">Full Name</label>
                <input className="input" value={sEditName} onChange={e => setSEditName(e.target.value)} autoFocus />
              </div>
              <div>
                <label className="label">Roll Number</label>
                <input className="input font-mono" value={sEditRoll} onChange={e => setSEditRoll(e.target.value)} />
              </div>
              <div>
                <label className="label">New Password (leave blank to keep current)</label>
                <input className="input" value={sEditPassword} onChange={e => setSEditPassword(e.target.value)} placeholder="Enter new password…" />
              </div>
              <button onClick={saveStudent} disabled={savingStudent} className="btn-primary w-full disabled:opacity-60">
                {savingStudent ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete student confirm */}
      {confirmDeleteStudent && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmDeleteStudent(null)} />
          <div className="relative card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-500/15"><AlertTriangle size={20} className="text-rose-500" /></div>
              <h3 className="font-display font-semibold text-main">Delete student?</h3>
            </div>
            <p className="text-sm text-muted mb-2 break-words">
              <span className="font-semibold text-main">{confirmDeleteStudent.student.name}</span> ({confirmDeleteStudent.student.rollNumber}) will be removed from <span className="font-semibold text-main">{confirmDeleteStudent.teacherName}</span>'s class. Their notes, messages, attendance, and submissions for this teacher will be deleted.
            </p>
            <p className="text-xs text-muted mb-5">
              {enrollments.filter(e => e.studentId === confirmDeleteStudent.student.id).length > 1
                ? 'This student is also enrolled with other teachers — their data with those teachers will be preserved.'
                : 'This student is only enrolled with this teacher — their account will be fully deleted.'}
              {' '}This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDeleteStudent(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={() => removeStudent(confirmDeleteStudent.student.id, confirmDeleteStudent.teacherId)} className="btn-danger flex-1">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
