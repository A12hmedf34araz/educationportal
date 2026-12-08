import { Download, FileText, Calendar, BookOpen, Clock, AlertCircle, Search, CalendarClock } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { downloadDataUrl, getTestFileData } from '../lib/db';

function formatDeadline(ms: number): string {
  return new Date(ms).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function StudentTests() {
  const { db, user } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState('');

  // Only tests assigned to this student
  const myTestIds = new Set(db.testAssignments.filter(a => a.studentId === user?.studentId).map(a => a.testId));
  const now = Date.now();
  const myTests = db.tests.filter(t => t.active && myTestIds.has(t.id) && (!t.availableFrom || now >= t.availableFrom));
  const filteredTests = myTests.filter(t =>
    !search || t.title.toLowerCase().includes(search.toLowerCase()) || String(t.chapterNumber).toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="card">
        <div className="flex items-center gap-2 mb-4">
          <Download size={20} className="accent-text" />
          <h3 className="font-display font-semibold text-main text-lg">Your Active Test Papers</h3>
        </div>
        {myTests.length > 0 && (
          <div className="relative mb-4">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-9" placeholder="Search by title or chapter…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        )}
        {myTests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'var(--surface-2)' }}>
              <FileText size={28} className="text-muted" />
            </div>
            <p className="font-display font-semibold text-main">No tests assigned</p>
            <p className="text-sm text-muted mt-1">Your teacher hasn't assigned you any test papers yet. Check back later!</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {filteredTests.map(t => {
              const isExpired = t.deadline ? now > t.deadline : false;
              return (
                <div key={t.id} className="rounded-xl p-4 card-hover" style={{ background: 'var(--surface-2)' }}>
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(13,148,136,0.12)' }}>
                      <FileText size={24} className="accent-text" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-main leading-snug">{t.title}</p>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                          <BookOpen size={10} /> Ch {t.chapterNumber}
                        </span>
                        <span className="text-[10px] text-muted inline-flex items-center gap-1"><Calendar size={10} /> {new Date(t.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  {t.deadline && (
                    <div className={`flex items-center gap-1.5 text-xs mb-3 px-3 py-2 rounded-lg ${isExpired ? 'bg-rose-500/10 text-rose-500' : 'bg-amber-500/10 text-amber-500'}`}>
                      {isExpired ? <AlertCircle size={13} /> : <Clock size={13} />}
                      {isExpired ? 'Deadline passed — submission closed' : `Submit before ${formatDeadline(t.deadline)}`}
                    </div>
                  )}
                  <button
                    onClick={async () => { const data = await getTestFileData(t.id); if (data) { downloadDataUrl(data, t.fileName); toast.push('success', `Downloading ${t.fileName}…`); } else { toast.push('error', 'Could not load file.'); } }}
                    className="btn-primary w-full"
                  >
                    <Download size={16} /> Download Question Paper
                  </button>
                </div>
              );
            })}
          </div>
        )}
        {myTests.length > 0 && filteredTests.length === 0 && (
          <p className="text-sm text-muted py-6 text-center">No tests match your search.</p>
        )}
      </div>
    </div>
  );
}
