import { useState } from 'react';
import { CalendarCheck, CheckCircle2, Clock, Calendar, XCircle, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { uid, upsertAttendance, todayString, createNotification, type AttendanceRecord } from '../lib/db';

export default function StudentAttendance() {
  const { db, user, refresh } = useAuth();
  const toast = useToast();
  const today = todayString();
  const myRecords = db.attendance.filter(a => a.studentId === user?.studentId).sort((a, b) => b.date.localeCompare(a.date));
  const todayRecord = myRecords.find(a => a.date === today);
  const [marked, setMarked] = useState(!!todayRecord);
  const [search, setSearch] = useState('');
  const filteredRecords = myRecords.filter(r => {
    if (!search) return true;
    const d = new Date(r.date + 'T00:00:00');
    const dateStr = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).toLowerCase();
    const dayStr = d.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    return dateStr.includes(search.toLowerCase()) || dayStr.includes(search.toLowerCase());
  });

  const markPresent = async () => {
    if (marked) { toast.push('info', 'You have already marked attendance today.'); return; }
    const rec: AttendanceRecord = {
      id: uid('att'), teacherId: user!.teacherId, studentId: user!.studentId!,
      rollNumber: user!.rollNumber!, studentName: user!.studentName!,
      date: today, status: 'present', markedAt: Date.now(),
    };
    try {
      await upsertAttendance(rec);
      await createNotification(user!.teacherId, 'teacher', user!.teacherId, 'student', user!.studentId!, user!.studentName ?? 'Student', 'attendance', `${user!.teacherName}, attendance marked by ${user!.studentName ?? 'Student'}`, `Present on ${today}`);
      await refresh();
      setMarked(true);
      toast.push('success', `Attendance marked present at ${new Date().toLocaleTimeString()}.`);
    } catch {
      toast.push('error', 'Failed to mark attendance. Please try again.');
    }
  };

  const presentCount = myRecords.filter(a => a.status === 'present').length;
  const rate = myRecords.length ? Math.round((presentCount / myRecords.length) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl mx-auto">
      {/* Mark card */}
      <div className="card relative overflow-hidden" style={{ background: marked ? 'rgba(7,152,220,0.08)' : 'linear-gradient(135deg, rgba(7,152,220,0.12), rgba(67,217,255,0.04))' }}>
        <div className="absolute -right-6 -top-6 w-32 h-32 rounded-full opacity-10" style={{ background: 'radial-gradient(circle,#43d9ff,transparent)' }} />
        <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center" style={{ background: marked ? 'rgba(7,152,220,0.15)' : 'linear-gradient(135deg,#0798dc,#0878b5)' }}>
              {marked ? <CheckCircle2 size={28} style={{ color: '#0798dc' }} /> : <CalendarCheck size={28} className="text-white" />}
            </div>
            <div>
              <h3 className="font-display font-semibold text-main text-lg">{marked ? 'Marked Present Today' : 'Mark Your Attendance'}</h3>
              <p className="text-sm text-muted">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
              {todayRecord && <p className="text-xs accent-text mt-0.5 inline-flex items-center gap-1"><Clock size={11} /> {new Date(todayRecord.markedAt).toLocaleTimeString()}</p>}
            </div>
          </div>
          <button onClick={markPresent} disabled={marked} className="btn-primary disabled:opacity-60">
            {marked ? <><CheckCircle2 size={16} /> Done for today</> : <><CalendarCheck size={16} /> Mark Present</>}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 stagger">
        <div className="card text-center">
          <p className="font-display font-bold text-2xl" style={{ color: '#0798dc' }}>{presentCount}</p>
          <p className="text-xs text-muted mt-0.5">Present</p>
        </div>
        <div className="card text-center">
          <p className="font-display font-bold text-2xl text-rose-500">{myRecords.length - presentCount}</p>
          <p className="text-xs text-muted mt-0.5">Absent</p>
        </div>
        <div className="card text-center">
          <p className="font-display font-bold text-2xl text-main">{rate}%</p>
          <p className="text-xs text-muted mt-0.5">Rate</p>
        </div>
      </div>

      {/* Log */}
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Calendar size={20} className="accent-text" />
          <h3 className="font-display font-semibold text-main">Attendance History</h3>
        </div>
        {myRecords.length > 0 && (
          <div className="relative mb-4">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search by date or day…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        )}
        {myRecords.length === 0 ? (
          <p className="text-sm text-muted py-6 text-center">No attendance records yet.</p>
        ) : (
          <div className="space-y-2 max-h-[400px] overflow-y-auto">
            {filteredRecords.map(r => {
              const d = new Date(r.date + 'T00:00:00');
              return (
                <div key={r.id} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'var(--surface-2)' }}>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${r.status === 'present' ? '' : 'bg-rose-500/15'}`} style={r.status === 'present' ? { background: 'rgba(7,152,220,0.15)' } : {}}>
                    {r.status === 'present' ? <CheckCircle2 size={20} style={{ color: '#0798dc' }} /> : <XCircle size={20} className="text-rose-500" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-main">{d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                    <p className="text-xs text-muted">{new Date(r.markedAt).toLocaleTimeString()}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${r.status === 'present' ? '' : 'bg-rose-500/15 text-rose-500'}`} style={r.status === 'present' ? { background: 'rgba(7,152,220,0.15)', color: '#0798dc' } : undefined}>
                    {r.status.toUpperCase()}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
