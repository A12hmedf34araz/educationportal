import { FileText, HelpCircle, CheckCircle2, Upload, Search, ArrowRight, CalendarCheck, MessageSquare } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { todayString, listAllFeedbackFormsForStudent, hasStudentResponded, getStudentById, type Student } from '../lib/db';
import { StudentProfileViewButton } from '../components/StudentProfileModal';

export default function StudentOverview({ onNavigate }: { onNavigate: (id: string) => void }) {
  const { db, user } = useAuth();
  const today = todayString();
  const myQuizIds = new Set(db.quizAssignments.filter(a => a.studentId === user?.studentId).map(a => a.quizId));
  const myTestIds = new Set(db.testAssignments.filter(a => a.studentId === user?.studentId).map(a => a.testId));
  const now = Date.now();
  const activeTests = db.tests.filter(t => t.active && myTestIds.has(t.id) && (!t.availableFrom || now >= t.availableFrom));
  const mySubs = db.submissions.filter(s => s.studentId === user?.studentId);
  const myGraded = mySubs.filter(s => s.status === 'graded');
  const myQuizzes = db.quizzes.filter(q => myQuizIds.has(q.id) && (!q.availableFrom || now >= q.availableFrom));
  const myQuizAttempts = db.attempts.filter(a => a.studentId === user?.studentId);
  const pendingQuizCount = myQuizzes.filter(q => !myQuizAttempts.some(a => a.quizId === q.id) && (!q.deadline || now < q.deadline)).length;
  const myAttendanceToday = db.attendance.find(a => a.studentId === user?.studentId && a.date === today);

  const [pendingFeedback, setPendingFeedback] = useState(0);
  const [profileStudent, setProfileStudent] = useState<Student | null>(null);
  const loadFeedback = useCallback(async () => {
    if (!user?.studentId) return;
    const forms = await listAllFeedbackFormsForStudent(user.studentId);
    let pending = 0;
    for (const f of forms) {
      if (!(await hasStudentResponded(f.id, user.studentId))) pending++;
    }
    setPendingFeedback(pending);
  }, [user?.studentId]);
  useEffect(() => { loadFeedback(); }, [loadFeedback]);
  useEffect(() => {
    if (!user?.studentId) return;
    getStudentById(user.studentId).then(s => { if (s) setProfileStudent(s); });
  }, [user?.studentId]);

  const cards = [
    { label: 'Active Tests', value: activeTests.length, icon: <FileText size={20} />, color: '#10b981', nav: 'tests', cta: 'Download papers' },
    { label: 'My Submissions', value: mySubs.length, icon: <Upload size={20} />, color: '#f59e0b', nav: 'submit', cta: 'Submit a solved test' },
    { label: 'Graded Results', value: myGraded.length, icon: <Search size={20} />, color: '#06b6d4', nav: 'marks', cta: 'Check your marks' },
    { label: 'Pending Quizzes', value: pendingQuizCount, icon: <HelpCircle size={20} />, color: '#0798dc', nav: 'quiz', cta: pendingQuizCount > 0 ? 'Take a quiz' : 'All done' },
    { label: 'Feedback Forms', value: pendingFeedback, icon: <MessageSquare size={20} />, color: '#ec4899', nav: 'feedback', cta: pendingFeedback > 0 ? 'Share feedback' : 'All done' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="glass-card relative overflow-hidden" style={{ background: 'linear-gradient(135deg, rgba(7,152,220,0.18), rgba(67,217,255,0.06))' }}>
        <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full opacity-15" style={{ background: 'radial-gradient(circle,#0798dc,transparent)' }} />
        <div className="relative">
          <p className="text-xs font-semibold uppercase tracking-wider accent-text mb-1">Welcome back</p>
          <h2 className="font-display font-bold text-2xl text-main">{user?.studentName}</h2>
          <p className="text-sm text-muted mt-1">Roll No. {user?.rollNumber}</p>
          <div className="flex flex-wrap gap-3 mt-4">
            <button onClick={() => onNavigate('attendance')} className="btn-primary">
              {myAttendanceToday ? <><CheckCircle2 size={16} /> Marked Present Today</> : <><CalendarCheck size={16} /> Mark Today's Attendance</>}
            </button>
            {pendingQuizCount > 0 && (
              <button onClick={() => onNavigate('quiz')} className="btn-ghost">
                <HelpCircle size={16} /> Take Today's Quiz <ArrowRight size={14} />
              </button>
            )}
            {profileStudent && (
              <StudentProfileViewButton student={profileStudent} label="My Profile" />
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger">
        {cards.map(c => (
          <button key={c.label} onClick={() => onNavigate(c.nav)} className="stat-card text-left group">
            <div className="icon-container w-11 h-11 mb-3" style={{ background: `linear-gradient(135deg, ${c.color}, ${c.color}dd)` }}>{c.icon}</div>
            <p className="font-display font-bold text-2xl text-main animate-count">{c.value}</p>
            <p className="text-xs text-muted font-medium mt-0.5">{c.label}</p>
            <p className="text-xs accent-text font-semibold mt-2 flex items-center gap-1 group-hover:gap-2 transition-all">{c.cta} <ArrowRight size={11} /></p>
          </button>
        ))}
      </div>

      <div className="glass-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-semibold text-main">Recent Results</h3>
          <button onClick={() => onNavigate('marks')} className="text-xs font-semibold accent-text hover:underline">View all →</button>
        </div>
        {myGraded.length === 0 ? (
          <p className="text-sm text-muted py-6 text-center">No graded results yet.</p>
        ) : (
          <div className="space-y-2 stagger">
            {myGraded.slice().sort((a, b) => (b.gradedAt ?? 0) - (a.gradedAt ?? 0)).slice(0, 4).map(s => {
              const pct = s.marksTotal ? ((s.marksObtained ?? 0) / s.marksTotal) * 100 : 0;
              return (
                <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl card-hover" style={{ background: 'rgba(8,36,58,0.6)', border: '1px solid rgba(43,143,189,0.25)' }}>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm ${pct >= 75 ? '' : pct >= 50 ? 'text-amber-500' : 'text-rose-500'}`} style={{ background: pct >= 75 ? 'rgba(7,152,220,0.15)' : pct >= 50 ? 'rgba(245,158,11,0.15)' : 'rgba(244,63,94,0.15)', border: `1px solid ${pct >= 75 ? 'rgba(7,152,220,0.4)' : pct >= 50 ? 'rgba(245,158,11,0.4)' : 'rgba(244,63,94,0.4)'}`, boxShadow: `0 0 8px ${pct >= 75 ? 'rgba(7,152,220,0.2)' : pct >= 50 ? 'rgba(245,158,11,0.2)' : 'rgba(244,63,94,0.2)'}`, color: pct >= 75 ? '#0798dc' : undefined }}>
                    {s.marksObtained}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-main truncate">{s.testTitle}</p>
                    <p className="text-xs text-muted">Graded {new Date(s.gradedAt!).toLocaleDateString()} · {s.marksObtained}/{s.marksTotal}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
