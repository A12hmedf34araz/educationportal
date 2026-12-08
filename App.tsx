import { useState, useEffect, lazy, Suspense } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { NotificationProvider } from './context/NotificationContext';
import LoginScreen from './components/LoginScreen';
import LandingPage from './components/LandingPage';
import DashboardShell from './components/DashboardShell';
import { AnnouncementQueue } from './components/AnnouncementPopup';
import { listAnnouncements, isAnnouncementForUser, type Announcement } from './lib/db';

// Lazy-load dashboard views to keep initial bundle small → faster first paint
const TeacherOverview = lazy(() => import('./teacher/TeacherOverview'));
const TeacherTests = lazy(() => import('./teacher/TeacherTests'));
const TeacherSubmissions = lazy(() => import('./teacher/TeacherSubmissions'));
const TeacherQuizzes = lazy(() => import('./teacher/TeacherQuizzes'));
const TeacherAttendance = lazy(() => import('./teacher/TeacherAttendance'));
const TeacherStudents = lazy(() => import('./teacher/TeacherStudents'));
const TeacherMessages = lazy(() => import('./teacher/TeacherMessages'));
const TeacherAdminMessages = lazy(() => import('./teacher/TeacherAdminMessages'));
const TeacherNotes = lazy(() => import('./teacher/TeacherNotes'));
const AdminPanel = lazy(() => import('./teacher/AdminPanel'));
const AnnouncementManager = lazy(() => import('./teacher/AnnouncementManager'));
const AdminMessages = lazy(() => import('./teacher/AdminMessages'));
const AdminFeedback = lazy(() => import('./teacher/AdminFeedback'));
const AdminStudentMessages = lazy(() => import('./teacher/AdminStudentMessages'));

const StudentOverview = lazy(() => import('./student/StudentOverview'));
const StudentTests = lazy(() => import('./student/StudentTests'));
const StudentSubmit = lazy(() => import('./student/StudentSubmit'));
const StudentMarks = lazy(() => import('./student/StudentMarks'));
const StudentQuiz = lazy(() => import('./student/StudentQuiz'));
const StudentAttendance = lazy(() => import('./student/StudentAttendance'));
const StudentMessages = lazy(() => import('./student/StudentMessages'));
const StudentNotes = lazy(() => import('./student/StudentNotes'));
const StudentFeedback = lazy(() => import('./student/StudentFeedback'));
const StudentAdminMessages = lazy(() => import('./student/StudentAdminMessages'));

function ViewFallback() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="w-6 h-6 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--accent)' }} />
    </div>
  );
}

function Portal() {
  const { user, loading } = useAuth();
  const [active, setActive] = useState('overview');
  const [showLogin, setShowLogin] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [quizInProgress, setQuizInProgress] = useState(false);

  useEffect(() => {
    if (!user) { setAnnouncements([]); return; }
    let cancelled = false;
    (async () => {
      const all = await listAnnouncements();
      if (cancelled) return;
      const mine = all.filter(a => isAnnouncementForUser(a, {
        role: user.role,
        teacherId: user.teacherId,
        studentId: user.studentId,
      }));
      setAnnouncements(mine);
    })();
    return () => { cancelled = true; };
  }, [user?.role, user?.teacherId, user?.studentId]);

  if (!user) return (
    <>
      <LandingPage onLogin={() => setShowLogin(true)} />
      {showLogin && <LoginScreen onClose={() => setShowLogin(false)} />}
    </>
  );
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--accent)' }} />
      </div>
    );
  }

  const renderView = () => {
    if (user.role === 'admin') {
      if (active === 'announcements') return <AnnouncementManager />;
      if (active === 'messages') return <AdminMessages />;
      if (active === 'student-messages') return <AdminStudentMessages />;
      if (active === 'feedback') return <AdminFeedback />;
      return <AdminPanel />;
    }
    if (user.role === 'teacher') {
      switch (active) {
        case 'overview': return <TeacherOverview onNavigate={setActive} />;
        case 'tests': return <TeacherTests />;
        case 'submissions': return <TeacherSubmissions />;
        case 'quizzes': return <TeacherQuizzes />;
        case 'attendance': return <TeacherAttendance />;
        case 'students': return <TeacherStudents />;
        case 'messages': return <TeacherMessages />;
        case 'admin-chat': return <TeacherAdminMessages />;
        case 'notes': return <TeacherNotes />;
        default: return <TeacherOverview onNavigate={setActive} />;
      }
    }
    switch (active) {
      case 'overview': return <StudentOverview onNavigate={setActive} />;
      case 'tests': return <StudentTests />;
      case 'submit': return <StudentSubmit />;
      case 'marks': return <StudentMarks />;
      case 'quiz': return <StudentQuiz onQuizStateChange={setQuizInProgress} />;
      case 'attendance': return <StudentAttendance />;
      case 'messages': return <StudentMessages />;
      case 'notes': return <StudentNotes />;
      case 'feedback': return <StudentFeedback />;
      case 'admin-messages': return <StudentAdminMessages />;
      default: return <StudentOverview onNavigate={setActive} />;
    }
  };

  return (
    <>
      <DashboardShell active={active} onNavigate={setActive} quizLock={quizInProgress && user?.role === 'student'}>
        <Suspense fallback={<ViewFallback />}>{renderView()}</Suspense>
      </DashboardShell>
      <AnnouncementQueue announcements={announcements} enabled={true} />
    </>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <NotificationProvider>
            <Portal />
          </NotificationProvider>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
