import { useState, useEffect } from 'react';
import {
  GraduationCap, Users, ArrowRight, Lock, Eye, EyeOff,
  Shield, KeyRound, Mail, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getAdminGmail } from '../lib/db';
import StudentBooksIcon from './StudentBooksIcon';

type Role = 'teacher' | 'student' | 'admin';

export default function LoginScreen({ onClose }: { onClose?: () => void }) {
  const { loginTeacherFn, loginStudentFn, loginAdminFn } = useAuth();
  const toast = useToast();

  const [role, setRole] = useState<Role>('student');
  const [adminGmail, setAdminGmail] = useState('');

  useEffect(() => { getAdminGmail().then(setAdminGmail); }, []);

  // Teacher state
  const [teacherSecureCode, setTeacherSecureCode] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [teacherPassword, setTeacherPassword] = useState('');
  const [showTeacherPw, setShowTeacherPw] = useState(false);
  const [showTeacherCode, setShowTeacherCode] = useState(false);
  const [busy, setBusy] = useState(false);

  // Student state
  const [studentRoll, setStudentRoll] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [showStudentPw, setShowStudentPw] = useState(false);

  // Admin state
  const [adminSecureCode, setAdminSecureCode] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminCode, setShowAdminCode] = useState(false);
  const [showAdminPw, setShowAdminPw] = useState(false);

  const switchRole = (r: Role) => {
    setRole(r);
    setTeacherSecureCode(''); setTeacherName(''); setTeacherPassword('');
    setStudentRoll(''); setStudentPassword('');
    setAdminSecureCode(''); setAdminName(''); setAdminPassword('');
  };

  const doTeacherLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherSecureCode.trim()) { toast.push('error', 'Please enter your secure code.'); return; }
    if (!teacherName.trim()) { toast.push('error', 'Please enter your name.'); return; }
    if (!teacherPassword.trim()) { toast.push('error', 'Please enter your password.'); return; }
    setBusy(true);
    const u = await loginTeacherFn(teacherSecureCode.trim(), teacherName.trim(), teacherPassword);
    setBusy(false);
    if (!u) { toast.push('error', 'Invalid secure code, name, or password. Contact your admin if you need help.'); return; }
    toast.push('success', `Welcome back, ${teacherName.trim()}!`);
    setTeacherSecureCode(''); setTeacherName(''); setTeacherPassword('');
  };

  const doStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentRoll.trim()) { toast.push('error', 'Please enter your roll number.'); return; }
    if (!studentPassword.trim()) { toast.push('error', 'Please enter your password.'); return; }
    setBusy(true);
    const u = await loginStudentFn(studentRoll.trim(), studentPassword);
    setBusy(false);
    if (!u) { toast.push('error', 'Invalid roll number or password. Make sure your teacher has added you.'); return; }
    toast.push('success', `Welcome, ${u.studentName}!`);
  };

  const doAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminSecureCode.trim()) { toast.push('error', 'Please enter your admin secure code.'); return; }
    if (!adminName.trim()) { toast.push('error', 'Please enter your admin name.'); return; }
    if (!adminPassword.trim()) { toast.push('error', 'Please enter your password.'); return; }
    setBusy(true);
    const u = await loginAdminFn(adminSecureCode.trim(), adminName.trim(), adminPassword);
    setBusy(false);
    if (!u) { toast.push('error', 'Invalid secure code, name, or password.'); return; }
    toast.push('success', 'Admin logged in.');
  };

  const roles: { id: Role; label: string; icon: React.ReactNode; badge?: string; badgeColor?: string }[] = [
    { id: 'student', label: 'Student', icon: <GraduationCap size={18} /> },
    { id: 'teacher', label: 'Teacher', icon: <Users size={18} />, badge: 'Secured', badgeColor: '#f59e0b' },
    { id: 'admin', label: 'Admin', icon: <Shield size={18} />, badge: 'Owner', badgeColor: '#f43f5e' },
  ];

  return (
    <div
      className="fixed inset-0 z-[100] overflow-y-auto animate-page-enter"
      style={{ background: 'rgba(2,6,16,0.7)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}
    >
      <div className="min-h-full flex items-start sm:items-center justify-center p-3 sm:p-6">
        <div
          className="w-full max-w-md relative z-10 my-auto"
          onClick={e => e.stopPropagation()}
        >
          {/* Close button */}
          {onClose && (
            <button
              onClick={onClose}
              className="absolute -top-2 -right-2 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-muted hover:text-main transition-all hover:scale-110 z-20"
              style={{ background: 'rgba(255,255,255,0.95)', border: '1px solid rgba(203,213,225,0.6)' }}
            >
              <X size={16} />
            </button>
          )}

        {/* Logo */}
        <div className="flex flex-col items-center mb-5 sm:mb-8 animate-pop-in">
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl flex items-center justify-center mb-3 sm:mb-4" style={{ background: 'rgba(241,245,249,0.8)', border: '1px solid rgba(7,152,220,0.3)' }}>
            <StudentBooksIcon size={32} className="text-main sm:hidden" />
            <StudentBooksIcon size={40} className="hidden sm:block text-main" />
          </div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-shimmer">Education Portal</h1>
          <p className="text-[10px] sm:text-xs text-slate-500 font-medium tracking-wide mt-1">Made by Ahmed Faraz</p>
        </div>

        {/* Role selector — three square cards */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-4 sm:mb-6 animate-slide-up">
          {roles.map(r => {
            const active = role === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => switchRole(r.id)}
                className="group relative flex flex-col items-center justify-center aspect-square rounded-xl sm:rounded-2xl transition-all duration-300 overflow-hidden"
                style={{
                  background: '#ffffff',
                  border: `1.5px solid ${active ? 'rgba(7,152,220,0.4)' : 'rgba(203,213,225,0.5)'}`,
                  boxShadow: active ? '0 2px 8px rgba(7,152,220,0.08)' : 'none',
                  transform: active ? 'scale(1.03)' : 'scale(1)',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = '#f1f5f9'; }}
                onMouseLeave={e => { e.currentTarget.style.background = '#ffffff'; }}
              >
                <div
                  className="flex items-center justify-center w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl mb-1.5 sm:mb-2 transition-transform group-hover:scale-110"
                  style={{
                    background: active ? 'rgba(7,152,220,0.1)' : 'rgba(241,245,249,0.8)',
                    opacity: 1,
                  }}
                >
                  <span style={{ color: active ? '#0369a1' : '#475569' }}>{r.icon}</span>
                </div>
                <span
                  className="text-xs sm:text-base font-display font-semibold transition-colors"
                  style={{ color: active ? '#0369a1' : '#475569' }}
                >
                  {r.label}
                </span>
                {r.badge && (
                  <span
                    className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 text-[7px] sm:text-[9px] font-bold px-1 sm:px-1.5 py-0.5 rounded-md"
                    style={{ background: `${r.badgeColor}22`, color: r.badgeColor, border: `1px solid ${r.badgeColor}44` }}
                  >
                    {r.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ============ TEACHER LOGIN ============ */}
        {role === 'teacher' && (
          <form onSubmit={doTeacherLogin} className="glass-card rounded-2xl p-4 sm:p-6 animate-scale-in">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#43d9ff,#078bd1)' }}>
                <Users size={18} className="text-white" />
              </div>
              <h3 className="font-display font-semibold text-main text-lg neon-text-emerald">Teacher Login</h3>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">Secure Code</label>
                <div className="relative">
                  <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                  <input
                    type={showTeacherCode ? 'text' : 'password'}
                    className="input input-neon"
                    style={{ paddingLeft: '2.5rem', paddingRight: '2.75rem' }}
                    value={teacherSecureCode}
                    onChange={e => setTeacherSecureCode(e.target.value)}
                    placeholder="e.g. TCH-XXXXXXXX"
                    autoComplete="off"
                    autoFocus
                  />
                  <button type="button" onClick={() => setShowTeacherCode(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-main transition-colors p-1" tabIndex={-1}>
                    {showTeacherCode ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="label">Name</label>
                <input className="input input-neon" value={teacherName} onChange={e => setTeacherName(e.target.value)} placeholder="Your registered name" />
              </div>
              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                  <input type={showTeacherPw ? 'text' : 'password'} className="input input-neon" style={{ paddingLeft: '2.5rem', paddingRight: '2.75rem' }} value={teacherPassword} onChange={e => setTeacherPassword(e.target.value)} placeholder="Your password" />
                  <button type="button" onClick={() => setShowTeacherPw(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-main p-1" tabIndex={-1}>
                    {showTeacherPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={busy} className="btn-neon w-full disabled:opacity-60">
                {busy ? 'Signing in…' : <>Sign In <ArrowRight size={16} /></>}
              </button>
              <p className="text-xs text-muted text-center">Your secure code is assigned by the admin. Contact the admin if you don't have yours.</p>
            </div>
          </form>
        )}

        {/* ============ ADMIN LOGIN ============ */}
        {role === 'admin' && (
          <form onSubmit={doAdminLogin} className="glass-card rounded-2xl p-4 sm:p-6 animate-scale-in">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#43d9ff,#078bd1)' }}>
                <Shield size={18} className="text-white" />
              </div>
              <h3 className="font-display font-semibold text-main text-lg neon-text-cyan">Admin Login</h3>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">Admin Secure Code</label>
                <div className="relative">
                  <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                  <input
                    type={showAdminCode ? 'text' : 'password'}
                    className="input input-neon"
                    style={{ paddingLeft: '2.5rem', paddingRight: '2.75rem' }}
                    value={adminSecureCode}
                    onChange={e => setAdminSecureCode(e.target.value)}
                    placeholder="e.g. ADM-XXXXXXXX"
                    autoComplete="off"
                    autoFocus
                  />
                  <button type="button" onClick={() => setShowAdminCode(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-main transition-colors p-1" tabIndex={-1}>
                    {showAdminCode ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="label">Admin Name</label>
                <input className="input input-neon" value={adminName} onChange={e => setAdminName(e.target.value)} placeholder="Admin" />
              </div>
              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                  <input type={showAdminPw ? 'text' : 'password'} className="input input-neon" style={{ paddingLeft: '2.5rem', paddingRight: '2.75rem' }} value={adminPassword} onChange={e => setAdminPassword(e.target.value)} placeholder="Admin password" />
                  <button type="button" onClick={() => setShowAdminPw(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-main p-1" tabIndex={-1}>
                    {showAdminPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={busy} className="btn-neon w-full disabled:opacity-60">
                {busy ? 'Signing in…' : <>Sign In <ArrowRight size={16} /></>}
              </button>
            </div>
          </form>
        )}

        {/* ============ STUDENT LOGIN ============ */}
        {role === 'student' && (
          <form onSubmit={doStudentLogin} className="glass-card rounded-2xl p-4 sm:p-6 animate-scale-in">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#43d9ff,#078bd1)' }}>
                <GraduationCap size={18} className="text-white" />
              </div>
              <h3 className="font-display font-semibold text-main text-lg neon-text-emerald">Student Login</h3>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">Roll Number</label>
                <div className="relative">
                  <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                  <input className="input input-neon" style={{ paddingLeft: '2.5rem' }} value={studentRoll} onChange={e => setStudentRoll(e.target.value)} placeholder="e.g. CH9-01" autoFocus />
                </div>
              </div>
              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
                  <input type={showStudentPw ? 'text' : 'password'} className="input input-neon" style={{ paddingLeft: '2.5rem', paddingRight: '2.75rem' }} value={studentPassword} onChange={e => setStudentPassword(e.target.value)} placeholder="Your password (set by teacher)" />
                  <button type="button" onClick={() => setShowStudentPw(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-main p-1" tabIndex={-1}>
                    {showStudentPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={busy} className="btn-neon w-full disabled:opacity-60">
                {busy ? 'Signing in…' : <>Enter Portal <ArrowRight size={16} /></>}
              </button>
              <p className="text-xs text-muted text-center mt-2">Ask your teacher if you don't have your login details.</p>
            </div>
          </form>
        )}


        {adminGmail && (
          <a
            href={`mailto:${adminGmail}`}
            className="mt-4 flex items-center justify-center gap-2 text-xs text-muted hover:text-main transition-colors"
          >
            <Mail size={13} className="text-rose-500" />
            <span>Contact Admin: <span className="font-medium underline">{adminGmail}</span></span>
          </a>
        )}
        </div>
      </div>
    </div>
  );
}
