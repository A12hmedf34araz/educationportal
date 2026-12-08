import { type ReactNode, useState, useRef, useEffect } from 'react';
import {
  LogOut, Menu,
  LayoutDashboard, FileText, ClipboardCheck, HelpCircle, CalendarCheck,
  Download, Upload, Search, CheckCircle2, Users, MessageSquare,
  StickyNote, Shield, Camera, Trash2, PartyPopper, Mail, MessageSquarePlus, Globe,
  Pencil, X, RotateCcw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fileToDataUrl, getAdminGmail } from '../lib/db';
import Avatar from './Avatar';
import StudentBooksIcon from './StudentBooksIcon';
import StatusFeature from './StatusFeature';
import NotificationBell from './NotificationBell';
import DashboardBackground from './DashboardBackground';

export interface NavItem { id: string; label: string; icon: ReactNode; }

const teacherNav: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={18} /> },
  { id: 'tests', label: 'Publish Tests', icon: <FileText size={18} /> },
  { id: 'submissions', label: 'Submissions', icon: <ClipboardCheck size={18} /> },
  { id: 'quizzes', label: 'Daily Quizzes', icon: <HelpCircle size={18} /> },
  { id: 'attendance', label: 'Attendance', icon: <CalendarCheck size={18} /> },
  { id: 'students', label: 'Students', icon: <Users size={18} /> },
  { id: 'messages', label: 'Messages', icon: <MessageSquare size={18} /> },
  { id: 'admin-chat', label: 'Admin Chat', icon: <Shield size={18} /> },
  { id: 'notes', label: 'Notes', icon: <StickyNote size={18} /> },
];

const studentNav: NavItem[] = [
  { id: 'overview', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { id: 'tests', label: 'Active Tests', icon: <Download size={18} /> },
  { id: 'submit', label: 'Submit Solved', icon: <Upload size={18} /> },
  { id: 'marks', label: 'Marks Lookup', icon: <Search size={18} /> },
  { id: 'quiz', label: 'Daily Quiz', icon: <HelpCircle size={18} /> },
  { id: 'attendance', label: 'Attendance', icon: <CheckCircle2 size={18} /> },
  { id: 'messages', label: 'Messages', icon: <MessageSquare size={18} /> },
  { id: 'notes', label: 'Notes', icon: <StickyNote size={18} /> },
  { id: 'feedback', label: 'Feedback', icon: <MessageSquarePlus size={18} /> },
  { id: 'admin-messages', label: 'Admin Messages', icon: <Shield size={18} /> },
];

const adminNav: NavItem[] = [
  { id: 'admin', label: 'Manage Teachers', icon: <Shield size={18} /> },
  { id: 'messages', label: 'Teacher Chat', icon: <MessageSquare size={18} /> },
  { id: 'student-messages', label: 'Student Chat', icon: <Mail size={18} /> },
  { id: 'feedback', label: 'Feedback', icon: <MessageSquarePlus size={18} /> },
  { id: 'announcements', label: 'Jokes & Eggs', icon: <PartyPopper size={18} /> },
];

export default function DashboardShell({
  active, onNavigate, children, quizLock,
}: { active: string; onNavigate: (id: string) => void; children: ReactNode; quizLock?: boolean }) {
  const { user, logout, setAvatar, removeAvatar, setTeacherEmail, resetTeacherEmailFn, switchTeacher } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [adminGmail, setAdminGmail] = useState('');
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailInput, setEmailInput] = useState('');

  const fileRef = useRef<HTMLInputElement>(null);

  const nav = user?.role === 'teacher' ? teacherNav : user?.role === 'admin' ? adminNav : studentNav;
  const displayName = user?.studentName ?? user?.teacherName ?? 'User';
  const activeLabel = nav.find(n => n.id === active)?.label ?? 'Dashboard';

  useEffect(() => {
    if (user?.role === 'teacher' || user?.role === 'student') {
      getAdminGmail().then(setAdminGmail);
    }
  }, [user?.role]);

  const handleAvatar = async (file: File) => {
    if (file.size > 25 * 1024 * 1024) return;
    const data = await fileToDataUrl(file);
    await setAvatar(data);
  };

  return (
    <div className="min-h-screen flex relative w-full max-w-full overflow-x-hidden">
      {/* Ambient background: indigo grid + floating molecules */}
      <DashboardBackground />

      {/* Sidebar — ultra glass panel with neon border */}
      <aside
        className={`fixed lg:sticky top-0 left-0 h-[100dvh] w-64 z-40 flex flex-col overflow-hidden transition-transform duration-300 ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        style={{ background: 'rgba(248,250,252,0.92)', borderRight: '1px solid rgba(203,213,225,0.6)' }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-5 h-16 shrink-0 z-10" style={{ borderBottom: '1px solid rgba(203,213,225,0.5)', background: 'rgba(248,250,252,0.95)' }}>
          <div className="relative w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg,#43d9ff,#078bd1)' }}>
            <StudentBooksIcon size={20} className="text-white" />
            
          </div>
          <div>
            <p className="font-display font-bold text-main leading-tight">Education Portal</p>
            <p className="text-[10px] text-muted font-medium uppercase tracking-wider">{user?.role} Portal</p>
          </div>
        </div>

        {/* Profile card with pulsing status dot */}
        <div className="px-4 pt-4">
          <div className="rounded-xl p-3 flex items-center gap-3" style={{ background: 'rgba(241,245,249,0.6)', border: '1px solid rgba(203,213,225,0.5)' }}>
            <div className="relative shrink-0">
              <Avatar name={displayName} avatarUrl={user?.avatarUrl} size={40} color={user?.avatarColor} />
              {user?.role !== 'admin' && (
                <>
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-white shadow-md transition-transform hover:scale-110"
                    style={{ background: '#0798dc' }}
                    title="Change profile picture"
                  >
                    <Camera size={10} />
                  </button>
                  {user?.avatarUrl && (
                    <button
                      onClick={() => removeAvatar()}
                      className="absolute -top-2 -left-1 w-5 h-5 rounded-full flex items-center justify-center text-white shadow-md transition-transform hover:scale-110"
                      style={{ background: '#f43f5e' }}
                      title="Remove profile picture"
                    >
                      <Trash2 size={10} />
                    </button>
                  )}
                </>
              )}
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleAvatar(f); e.target.value = ''; }} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-main truncate">{displayName}</p>
              <p className="text-xs text-muted capitalize">
                {user?.role}{user?.rollNumber ? ` ${user.rollNumber}` : ''}
              </p>
              {user?.role === 'teacher' && user.teacherCountry && (
                <p className="text-[10px] text-muted flex items-center gap-1 mt-0.5">
                  <Globe size={9} /> {user.teacherCountry}
                </p>
              )}
              {user?.role === 'teacher' && (
                <div className="flex items-center gap-1 mt-0.5 group">
                  <Mail size={9} className="text-muted shrink-0" />
                  <p className="text-[10px] text-muted truncate flex-1 min-w-0">
                    {user.teacherEmail || 'No email set'}
                  </p>
                  <button
                    onClick={() => { setEmailInput(user.teacherEmail ?? ''); setShowEmailModal(true); }}
                    className="p-0.5 rounded hover:bg-[var(--surface-2)] text-muted hover:text-main opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                    title="Edit email"
                  >
                    <Pencil size={9} />
                  </button>
                  {user.teacherEmail && (
                    <button
                      onClick={() => resetTeacherEmailFn()}
                      className="p-0.5 rounded hover:bg-[var(--surface-2)] text-muted hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                      title="Reset email"
                    >
                      <RotateCcw size={9} />
                    </button>
                  )}
                </div>
              )}
              {user?.role === 'student' && user.enrolledTeachers && user.enrolledTeachers.length > 1 && (
                <div className="mt-2">
                  <p className="text-[10px] text-muted mb-1">Enrolled Teachers</p>
                  <div className="flex flex-wrap gap-1">
                    {user.enrolledTeachers.map(t => (
                      <button
                        key={t.teacherId}
                        onClick={() => switchTeacher(t.teacherId)}
                        className={`text-[10px] px-2 py-1 rounded-lg transition-all ${t.teacherId === user.teacherId ? 'text-white' : 'text-muted hover:text-main'}`}
                        style={t.teacherId === user.teacherId
                          ? { background: 'linear-gradient(135deg,#43d9ff,#078bd1)' }
                          : { background: 'rgba(203,213,225,0.2)', border: '1px solid rgba(203,213,225,0.4)' }}
                        title={t.teacherName}
                      >
                        {t.teacherName.length > 14 ? t.teacherName.slice(0, 12) + '…' : t.teacherName}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Nav — glowing emerald pill for active item */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto overflow-x-hidden min-h-0 lg:scrollbar-default scrollbar-hide lg:[scrollbar-width:thin]">
          {nav.map((item, i) => {
            const locked = quizLock && item.id !== 'quiz';
            return (
            <div key={item.id} className="tooltip-host relative">
              <button
                onClick={() => { if (locked) return; onNavigate(item.id); setMobileOpen(false); }}
                disabled={locked}
                className={`group w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 animate-list-slide ${active === item.id ? 'text-white nav-item-active' : locked ? 'text-muted opacity-40 cursor-not-allowed' : 'text-muted hover:text-main hover:translate-x-1'}`}
                style={{ ...(active === item.id
                  ? { background: 'linear-gradient(135deg,#43d9ff,#078bd1)' }
                  : { background: 'transparent' }
                ) }}
              >
                <span className="icon-wiggle transition-transform group-hover:scale-110">{item.icon}</span>
                {item.label}
              </button>
              <span className="tooltip hidden lg:block">{item.label}</span>
            </div>
            );
          })}
        </nav>

        {/* Footer — sticky at bottom */}
        <div className="shrink-0 p-3 space-y-2" style={{ borderTop: '1px solid rgba(203,213,225,0.5)', background: 'rgba(248,250,252,0.97)' }}>
          {adminGmail && (user?.role === 'teacher' || user?.role === 'student') && (
            <a
              href={`mailto:${adminGmail}`}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all hover:scale-[1.02]"
              style={{ background: 'rgba(241,245,249,0.6)', border: '1px solid rgba(203,213,225,0.4)' }}
            >
              <Mail size={18} className="shrink-0 text-rose-500" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Admin Gmail</p>
                <p className="text-xs font-medium text-main truncate">{adminGmail}</p>
              </div>
            </a>
          )}
          <button onClick={logout} disabled={quizLock} className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${quizLock ? 'text-rose-500/40 cursor-not-allowed' : 'text-rose-500 hover:bg-rose-500/10'}`} style={{ border: '1px solid transparent' }}>
            <LogOut size={18} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 lg:hidden" onClick={() => setMobileOpen(false)} />}

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col w-full max-w-full overflow-x-hidden">
        {/* Topbar */}
        <header className="sticky top-0 z-20 h-14 flex items-center px-3 sm:px-5 lg:px-8 gap-3" style={{ background: 'rgba(248,250,252,0.95)', borderBottom: '1px solid rgba(203,213,225,0.5)' }}>

          {/* Hamburger — mobile only */}
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-white/5 text-main transition-colors shrink-0"
          >
            <Menu size={20} />
          </button>

          {/* Page title — fills remaining space */}
          <div className="flex-1 min-w-0">
            <h2 className="font-display font-semibold text-main text-sm sm:text-base leading-tight truncate">{activeLabel}</h2>
          </div>

          {/* Right controls */}
          <div className="flex items-center gap-1 shrink-0">

            {/* Status circles — scrollable on mobile so they never overflow */}
            {user?.role !== 'admin' && (
              <div className="flex items-center max-w-[28vw] sm:max-w-[35vw] lg:max-w-none overflow-x-auto scrollbar-hide mr-0.5">
                <StatusFeature />
              </div>
            )}

            {/* Notification bell */}
            <NotificationBell />

          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto relative z-10 min-w-0 overflow-x-hidden">
          <div key={active} className="animate-page-enter">
            {children}
          </div>
        </main>
      </div>

      {/* Teacher email edit modal */}
      {showEmailModal && user?.role === 'teacher' && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowEmailModal(false)} />
          <div className="relative card max-w-sm w-full animate-scale-in">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Mail size={18} className="accent-text" />
                <h3 className="font-display font-semibold text-main">Edit Email</h3>
              </div>
              <button onClick={() => setShowEmailModal(false)} className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted"><X size={16} /></button>
            </div>
            <div className="space-y-4">
              <input
                className="input"
                type="email"
                value={emailInput}
                onChange={e => setEmailInput(e.target.value)}
                placeholder="teacher@email.com"
                autoFocus
n              />
              <div className="flex gap-3">
                <button onClick={() => setShowEmailModal(false)} className="btn-ghost flex-1">Cancel</button>
                <button
                  onClick={async () => { await setTeacherEmail(emailInput.trim()); setShowEmailModal(false); }}
                  className="btn-primary flex-1"
                >
                  Save Email
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
