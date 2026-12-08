import { useState } from 'react';
import { Search, Download, Award, FileText, MessageSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { downloadDataUrl, getSubmissionFileData, getSubmissionFeedbackFileData } from '../lib/db';

export default function StudentMarks() {
  const { db, user } = useAuth();
  const toast = useToast();
  const [searched, setSearched] = useState(false);

  const results = db.submissions.filter(s => s.studentId === user?.studentId);

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    setSearched(true);
    if (results.length === 0) toast.push('info', 'No records found for your account.');
    else toast.push('success', `Found ${results.length} record(s).`);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <form onSubmit={search} className="card max-w-2xl mx-auto">
        <div className="flex items-center gap-2 mb-4">
          <Search size={20} className="accent-text" />
          <h3 className="font-display font-semibold text-main text-lg">Marks Lookup</h3>
        </div>
        <div className="flex gap-3">
          <input className="input flex-1" value={`${user?.studentName} (${user?.rollNumber})`} readOnly />
          <button type="submit" className="btn-primary shrink-0"><Search size={16} /> Search</button>
        </div>
        <p className="text-xs text-muted mt-2">Showing results for your account only.</p>
      </form>

      {searched && (
        <div className="space-y-3 max-w-2xl mx-auto">
          {results.length === 0 ? (
            <div className="card text-center py-10">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: 'var(--surface-2)' }}>
                <Search size={26} className="text-muted" />
              </div>
              <p className="font-display font-semibold text-main">No results</p>
              <p className="text-sm text-muted mt-1">No submissions found for your account.</p>
            </div>
          ) : (
            results.map(s => {
              const pct = s.marksTotal ? ((s.marksObtained ?? 0) / s.marksTotal) * 100 : 0;
              return (
                <div key={s.id} className="card card-hover">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-main">{s.testTitle}</p>
                      <p className="text-xs text-muted mt-0.5">Submitted {new Date(s.submittedAt).toLocaleDateString()}</p>
                    </div>
                    {s.status === 'graded' ? (
                      <div className="flex items-center gap-2">
                        <div className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center font-bold ${pct >= 75 ? 'bg-emerald-500/15 text-emerald-500' : pct >= 50 ? 'bg-amber-500/15 text-amber-500' : 'bg-rose-500/15 text-rose-500'}`}>
                          <span className="text-lg leading-none">{s.marksObtained}</span>
                          <span className="text-[9px] font-medium opacity-70">/{s.marksTotal}</span>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-500">
                          <Award size={11} /> Graded
                        </span>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-500">Awaiting review</span>
                    )}
                  </div>

                  {s.status === 'graded' && (
                    <div className="mt-4 pt-4 border-t space-y-3" style={{ borderColor: 'var(--border)' }}>
                      {s.feedbackNote && (
                        <div className="flex gap-2.5 p-3 rounded-xl" style={{ background: 'var(--surface-2)' }}>
                          <MessageSquare size={16} className="accent-text shrink-0 mt-0.5" />
                          <p className="text-sm text-main">{s.feedbackNote}</p>
                        </div>
                      )}
                      {s.feedbackFileName && (
                        <button onClick={async () => { const data = await getSubmissionFeedbackFileData(s.id); if (data) downloadDataUrl(data, s.feedbackFileName!); }} className="btn-primary w-full">
                          <Download size={16} /> Download Checked / Feedback Sheet
                        </button>
                      )}
                    </div>
                  )}

                  <div className="mt-3 flex gap-2">
                    <button onClick={async () => { const data = await getSubmissionFileData(s.id); if (data) downloadDataUrl(data, s.fileName); }} className="btn-ghost text-xs">
                      <FileText size={14} /> Your submission
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
