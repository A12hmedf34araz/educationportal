import { FileText, ClipboardCheck, HelpCircle, Users, TrendingUp, Clock, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { todayString } from '../lib/db';
import Avatar from '../components/Avatar';

export default function TeacherOverview({ onNavigate }: { onNavigate: (id: string) => void }) {
  const { db } = useAuth();
  const today = todayString();
  const activeTests = db.tests.filter(t => t.active).length;
  const pendingSubs = db.submissions.filter(s => s.status === 'pending').length;
  const todayQuiz = db.quizzes.find(q => q.date === today);
  const presentToday = db.attendance.filter(a => a.date === today && a.status === 'present').length;
  const absentToday = db.attendance.filter(a => a.date === today && a.status === 'absent').length;
  const gradedAvg = db.submissions.filter(s => s.status === 'graded' && s.marksObtained != null && s.marksTotal);
  const avgPct = gradedAvg.length ? Math.round(gradedAvg.reduce((a, s) => a + ((s.marksObtained ?? 0) / (s.marksTotal || 1)) * 100, 0) / gradedAvg.length) : 0;
  const recentAttempts = db.attempts.slice().sort((a, b) => b.takenAt - a.takenAt).slice(0, 5);

  const stats = [
    { label: 'Active Tests', value: activeTests, icon: <FileText size={20} />, color: '#10b981', nav: 'tests' },
    { label: 'Pending Submissions', value: pendingSubs, icon: <ClipboardCheck size={20} />, color: '#f59e0b', nav: 'submissions' },
    { label: "Today's Quiz", value: todayQuiz ? `${todayQuiz.questions.length} Qs` : 'None', icon: <HelpCircle size={20} />, color: '#06b6d4', nav: 'quizzes' },
    { label: 'Total Students', value: db.students.length, icon: <Users size={20} />, color: '#8b5cf6', nav: 'students' },
  ];

  return (
    <div className="space-y-6 animate-page-enter">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger">
        {stats.map(s => (
          <button key={s.label} onClick={() => onNavigate(s.nav)} className="stat-card text-left group">
            <div className="flex items-center justify-between mb-3">
              <div className="icon-container w-11 h-11" style={{ background: `linear-gradient(135deg, ${s.color}, ${s.color}dd)` }}>{s.icon}</div>
            </div>
            <p className="font-display font-bold text-2xl text-main animate-count">{s.value}</p>
            <p className="text-xs text-muted font-medium mt-0.5">{s.label}</p>
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="glass-card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-main">Today's Attendance</h3>
            <button onClick={() => onNavigate('attendance')} className="text-xs font-semibold accent-text hover:underline">View matrix →</button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl p-4" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', boxShadow: '0 0 12px rgba(16,185,129,0.1)' }}>
              <p className="text-3xl font-display font-bold text-emerald-500 neon-text-emerald">{presentToday}</p>
              <p className="text-xs text-muted font-medium mt-1">Present</p>
            </div>
            <div className="rounded-xl p-4" style={{ background: 'rgba(244,63,94,0.1)', border: '1px solid rgba(244,63,94,0.3)', boxShadow: '0 0 12px rgba(244,63,94,0.1)' }}>
              <p className="text-3xl font-display font-bold text-rose-500 neon-text-rose">{absentToday}</p>
              <p className="text-xs text-muted font-medium mt-1">Absent</p>
            </div>
          </div>
          <div className="mt-4 flex h-2 rounded-full overflow-hidden" style={{ background: 'var(--surface-2)' }}>
            <div className="h-full bg-emerald-500 animate-progress" style={{ width: `${(presentToday / (presentToday + absentToday || 1)) * 100}%` }} />
            <div className="h-full bg-rose-500 animate-progress" style={{ width: `${(absentToday / (presentToday + absentToday || 1)) * 100}%` }} />
          </div>
        </div>

        <div className="glass-card">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={18} className="accent-text" />
            <h3 className="font-display font-semibold text-main">Class Average</h3>
          </div>
          <div className="flex items-end gap-2">
            <p className="font-display font-bold text-4xl text-main">{avgPct}</p>
            <p className="text-muted text-sm mb-1.5">%</p>
          </div>
          <p className="text-xs text-muted mt-2">Across {gradedAvg.length} graded submissions</p>
        </div>
      </div>

      <div className="glass-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-semibold text-main">Recent Submissions</h3>
          <button onClick={() => onNavigate('submissions')} className="text-xs font-semibold accent-text hover:underline">Review all →</button>
        </div>
        {db.submissions.length === 0 ? (
          <p className="text-sm text-muted py-6 text-center">No submissions yet.</p>
        ) : (
          <div className="space-y-2">
            {db.submissions.slice().sort((a, b) => b.submittedAt - a.submittedAt).slice(0, 5).map(s => (
              <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'rgba(15,23,42,0.6)', border: '1px solid rgba(99,102,241,0.2)' }}>
                <Avatar name={s.studentName} avatarUrl={db.students.find(st => st.id === s.studentId)?.avatarUrl} size={36} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-main truncate">{s.studentName} · {s.rollNumber}</p>
                  <p className="text-xs text-muted truncate">{s.testTitle}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Clock size={13} className="text-muted" />
                  <span className="text-xs text-muted">{new Date(s.submittedAt).toLocaleDateString()}</span>
                  {s.status === 'graded'
                    ? <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-500">GRADED {s.marksObtained}/{s.marksTotal}</span>
                    : <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-500">PENDING</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent quiz attempts */}
      <div className="glass-card">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Trophy size={18} className="text-amber-500" />
            <h3 className="font-display font-semibold text-main">Recent Quiz Results</h3>
          </div>
          <button onClick={() => onNavigate('quizzes')} className="text-xs font-semibold accent-text hover:underline">View all →</button>
        </div>
        {recentAttempts.length === 0 ? (
          <p className="text-sm text-muted py-6 text-center">No quiz attempts yet.</p>
        ) : (
          <div className="space-y-2">
            {recentAttempts.map(a => {
              const quiz = db.quizzes.find(q => q.id === a.quizId);
              const pct = a.marksTotal ? Math.round((a.marksObtained / a.marksTotal) * 100) : 0;
              return (
                <div key={a.id} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#ffffff', border: '1px solid #dbe3ee' }}>
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${pct >= 75 ? 'bg-emerald-500/15 text-emerald-500' : pct >= 50 ? 'bg-amber-500/15 text-amber-500' : 'bg-rose-500/15 text-rose-500'}`}>
                    {a.marksObtained}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: '#0f172a' }}>{a.studentName} · {a.rollNumber}</p>
                    <p className="text-xs truncate" style={{ color: '#64748b' }}>{quiz?.title ?? 'Quiz'} · {new Date(a.takenAt).toLocaleDateString()}</p>
                  </div>
                  <span className="text-sm font-bold shrink-0" style={{ color: '#0f172a' }}>{a.marksObtained}<span className="text-xs font-normal" style={{ color: '#64748b' }}>/{a.marksTotal}</span></span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
