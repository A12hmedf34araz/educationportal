import { createContext, useContext, useEffect, useState, useCallback, useRef, type ReactNode } from 'react';
import {
  loadDB, loadAdminDB, loginStudent,
  updateTeacherAvatar, updateStudentAvatar, removeTeacherAvatar, removeStudentAvatar,
  updateTeacherLastSeen, updateStudentLastSeen, getTeacherById, cleanupExpiredStatuses,
  loadAllStatusesForUser, supabase, loginTeacherWithSecureCode, loginAdminWithSecureCode,
  updateTeacherEmail, resetTeacherEmail, getEnrolledTeachers,
  type DBState, type SessionUser,
} from '../lib/db';

interface AuthCtx {
  user: SessionUser | null;
  login: (user: SessionUser) => void;
  logout: () => void;
  db: DBState;
  refresh: () => Promise<void>;
  loading: boolean;
  loginTeacherFn: (secureCode: string, name: string, password: string) => Promise<SessionUser | null>;
  loginStudentFn: (rollNumber: string, password: string) => Promise<SessionUser | null>;
  loginAdminFn: (secureCode: string, name: string, password: string) => Promise<SessionUser | null>;
  setAvatar: (avatarUrl: string) => Promise<void>;
  removeAvatar: () => Promise<void>;
  setTeacherEmail: (email: string) => Promise<void>;
  resetTeacherEmailFn: () => Promise<void>;
  switchTeacher: (teacherId: string) => void;
}

const Ctx = createContext<AuthCtx | null>(null);

const AUTH_KEY = 'chemlab_auth_v3';

const EMPTY_DB: DBState = {
  students: [], tests: [], submissions: [], quizzes: [], attempts: [], attendance: [], messages: [], notes: [],
  quizAssignments: [], testAssignments: [],
  statuses: [], statusViews: [], statusVisibility: [], statusVisibilityTeachers: [],
  statusVisibilityStudents: [], statusVisibilityTeachersFromTeacher: [],
  adminMessages: [], adminStudentMessages: [], studentMessages: [], blockedUsers: [], teachers: [], teacher: null,
};

const COLORS = ['#0d9488', '#0ea5e9', '#f59e0b', '#e11d48', '#8b5cf6', '#10b981'];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(() => {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      return raw ? JSON.parse(raw) as SessionUser : null;
    } catch { return null; }
  });
  const [db, setDb] = useState<DBState>(EMPTY_DB);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    if (user.role === 'admin' && user.adminId) {
      try {
        const data = await loadAdminDB(user.adminId);
        setDb(data);
      } catch (e) {
        console.error('Failed to load admin DB:', e);
      } finally {
        setLoading(false);
      }
      return;
    }
    if (!user?.teacherId) { setLoading(false); return; }
    try {
      const [data, statusData] = await Promise.all([
        loadDB(user.teacherId),
        loadAllStatusesForUser(user),
      ]);
      setDb({
        ...data,
        statuses: statusData.statuses,
        statusViews: statusData.statusViews,
        statusVisibility: statusData.statusVisibility,
        statusVisibilityTeachers: statusData.statusVisibilityTeachers,
        statusVisibilityStudents: statusData.statusVisibilityStudents ?? [],
        statusVisibilityTeachersFromTeacher: statusData.statusVisibilityTeachersFromTeacher ?? [],
      });
      await cleanupExpiredStatuses(user.teacherId);
    } catch (e) {
      console.error('Failed to load DB:', e);
    } finally {
      setLoading(false);
    }
  }, [user?.teacherId, user?.role, user?.studentId, user?.adminId]);

  useEffect(() => { refresh(); }, [refresh]);

  // Update last_seen on login and periodically while session is active
  useEffect(() => {
    if (!user?.teacherId || user.role === 'admin') return;
    if (user.role === 'teacher') updateTeacherLastSeen(user.teacherId);
    else if (user.role === 'student' && user.studentId) updateStudentLastSeen(user.studentId);
    const interval = setInterval(() => {
      if (user.role === 'teacher') updateTeacherLastSeen(user.teacherId);
      else if (user.role === 'student' && user.studentId) updateStudentLastSeen(user.studentId);
    }, 30_000);
    return () => clearInterval(interval);
  }, [user?.teacherId, user?.studentId, user?.role]);

  useEffect(() => {
    if (!user) return;
    if (user.role !== 'admin' && !user?.teacherId) return;
    const interval = setInterval(() => { refresh(); }, 15_000);
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    const onFocus = () => refresh();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onFocus);
    };
  }, [user?.teacherId, user?.role, refresh]);

  // Real-time: instant refresh when messages change (send/edit/delete)
  const rtDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!user?.teacherId || user.role === 'admin') return;
    const channel = supabase
      .channel('messages-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages', filter: `teacher_id=eq.${user.teacherId}` }, () => {
        if (rtDebounce.current) clearTimeout(rtDebounce.current);
        rtDebounce.current = setTimeout(() => refresh(), 300);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'student_messages', filter: `teacher_id=eq.${user.teacherId}` }, () => {
        if (rtDebounce.current) clearTimeout(rtDebounce.current);
        rtDebounce.current = setTimeout(() => refresh(), 300);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'blocked_users', filter: `teacher_id=eq.${user.teacherId}` }, () => {
        if (rtDebounce.current) clearTimeout(rtDebounce.current);
        rtDebounce.current = setTimeout(() => refresh(), 300);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); if (rtDebounce.current) clearTimeout(rtDebounce.current); };
  }, [user?.teacherId, user?.role, refresh]);

  const login = (u: SessionUser) => {
    setUser(u);
    localStorage.setItem(AUTH_KEY, JSON.stringify(u));
  };

  const logout = () => {
    setUser(null);
    setDb(EMPTY_DB);
    localStorage.removeItem(AUTH_KEY);
  };

  const loginTeacherFn = async (secureCode: string, name: string, password: string): Promise<SessionUser | null> => {
    const teacher = await loginTeacherWithSecureCode(secureCode, name, password);
    if (!teacher) return null;
    await updateTeacherLastSeen(teacher.id);
    const u: SessionUser = {
      role: 'teacher', teacherId: teacher.id, teacherName: teacher.name,
      avatarColor: COLORS[Math.floor(Math.random() * COLORS.length)],
      avatarUrl: teacher.avatarUrl,
      teacherCountry: teacher.country ?? null,
      teacherEmail: teacher.email ?? null,
    };
    login(u);
    return u;
  };

  const loginStudentFn = async (rollNumber: string, password: string): Promise<SessionUser | null> => {
    const student = await loginStudent(rollNumber, password);
    if (!student) return null;
    const teacher = await getTeacherById(student.teacherId);
    const enrolledTeachers = await getEnrolledTeachers(student.id);
    await updateStudentLastSeen(student.id);
    const u: SessionUser = {
      role: 'student', teacherId: student.teacherId,
      teacherName: teacher?.name ?? '', teacherAvatarUrl: teacher?.avatarUrl ?? null,
      studentId: student.id, studentName: student.name, rollNumber: student.rollNumber,
      avatarColor: COLORS[Math.floor(Math.random() * COLORS.length)],
      avatarUrl: student.avatarUrl,
      enrolledTeachers,
    };
    login(u);
    return u;
  };

  const loginAdminFn = async (secureCode: string, name: string, password: string): Promise<SessionUser | null> => {
    const admin = await loginAdminWithSecureCode(secureCode, name, password);
    if (!admin) return null;
    const u: SessionUser = {
      role: 'admin', teacherId: '', teacherName: name,
      adminId: admin.id, adminName: admin.name,
      avatarColor: '#e11d48',
    };
    login(u);
    return u;
  };

  const setAvatar = async (avatarUrl: string) => {
    if (!user) return;
    if (user.role === 'teacher') {
      await updateTeacherAvatar(user.teacherId, avatarUrl);
    } else if (user.role === 'student' && user.studentId) {
      await updateStudentAvatar(user.studentId, avatarUrl);
    }
    const updated = { ...user, avatarUrl };
    setUser(updated);
    localStorage.setItem(AUTH_KEY, JSON.stringify(updated));
    await refresh();
  };

  const removeAvatar = async () => {
    if (!user) return;
    if (user.role === 'teacher') {
      await removeTeacherAvatar(user.teacherId);
    } else if (user.role === 'student' && user.studentId) {
      await removeStudentAvatar(user.studentId);
    }
    const updated = { ...user, avatarUrl: undefined };
    setUser(updated);
    localStorage.setItem(AUTH_KEY, JSON.stringify(updated));
    await refresh();
  };

  const setTeacherEmail = async (email: string) => {
    if (!user || user.role !== 'teacher') return;
    await updateTeacherEmail(user.teacherId, email);
    const updated = { ...user, teacherEmail: email || null };
    setUser(updated);
    localStorage.setItem(AUTH_KEY, JSON.stringify(updated));
    await refresh();
  };

  const resetTeacherEmailFn = async () => {
    if (!user || user.role !== 'teacher') return;
    await resetTeacherEmail(user.teacherId);
    const updated = { ...user, teacherEmail: null };
    setUser(updated);
    localStorage.setItem(AUTH_KEY, JSON.stringify(updated));
    await refresh();
  };

  const switchTeacher: (teacherId: string) => void = (teacherId: string) => {
    if (!user) return;
    const enrolled = user.enrolledTeachers ?? [];
    const t = enrolled.find(e => e.teacherId === teacherId);
    if (!t) return;
    const updated: SessionUser = {
      ...user,
      teacherId: t.teacherId,
      teacherName: t.teacherName,
      teacherAvatarUrl: t.avatarUrl,
    };
    setUser(updated);
    localStorage.setItem(AUTH_KEY, JSON.stringify(updated));
  };

  return (
    <Ctx.Provider value={{
      user, login, logout, db, refresh, loading,
      loginTeacherFn, loginStudentFn, loginAdminFn, setAvatar, removeAvatar,
      setTeacherEmail, resetTeacherEmailFn, switchTeacher,
    }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
