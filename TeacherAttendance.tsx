import { useMemo, useState } from 'react';
import { CalendarCheck, Check, X as XIcon, ChevronLeft, ChevronRight, Trash2, UserMinus, AlertTriangle, X, CalendarRange, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { upsertAttendance, deleteAttendance, resetStudentAttendance, uid, createNotification, type Student } from '../lib/db';
import Avatar from '../components/Avatar';

export default function TeacherAttendance() {
  const { db, user, refresh } = useAuth();
  const toast = useToast();
  const [offset, setOffset] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState<Student | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [customRange, setCustomRange] = useState<{ student: Student; start: string; end: string } | null>(null);
  const [search, setSearch] = useState('');

  const days = useMemo(() => {
    const arr: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i + offset * 7);
      arr.push(d.toISOString().slice(0, 10));
    }
    return arr;
  }, [offset]);

  const toggle = async (student: Student, date: string) => {
    const existing = db.attendance.find(a => a.studentId === student.id && a.date === date);
    if (!existing) {
      await upsertAttendance({
        id: uid('att'), teacherId: user!.teacherId, studentId: student.id,
        rollNumber: student.rollNumber, studentName: student.name,
        date, status: 'present', markedAt: Date.now(),
      });
      await createNotification(user!.teacherId, 'student', student.id, 'teacher', user!.teacherId, user!.teacherName, 'attendance', `${student.name}, marked present`, `By ${user!.teacherName} · ${date}`);
    } else if (existing.status === 'present') {
      await upsertAttendance({ ...existing, status: 'absent' });
      await createNotification(user!.teacherId, 'student', student.id, 'teacher', user!.teacherId, user!.teacherName, 'attendance', `${student.name}, marked absent`, `By ${user!.teacherName} · ${date}`);
    } else {
      await deleteAttendance(student.id, date);
    }
    refresh();
  };

  const resetAttendance = async (s: Student) => {
    await resetStudentAttendance(s.id);
    await refresh();
    setConfirmDelete(null);
  };

  const downloadReport = async (
    s: Student,
    period: 'weekly' | 'monthly' | 'yearly' | 'custom',
    customStart?: string,
    customEnd?: string,
  ) => {
    try {
      const now = new Date();
      let startStr: string;
      let endStr: string;
      let periodLabel: string;
      if (period === 'custom') {
        if (!customStart || !customEnd) return;
        startStr = customStart;
        endStr = customEnd;
        periodLabel = 'Custom Range';
      } else {
        let startDate = new Date(now);
        if (period === 'weekly') { startDate.setDate(now.getDate() - 7); periodLabel = 'Weekly'; }
        else if (period === 'monthly') { startDate.setMonth(now.getMonth() - 1); periodLabel = 'Monthly'; }
        else { startDate.setFullYear(now.getFullYear() - 1); periodLabel = 'Yearly'; }
        startStr = startDate.toISOString().slice(0, 10);
        endStr = now.toISOString().slice(0, 10);
      }

      const records = db.attendance
        .filter(a => a.studentId === s.id && a.date >= startStr && a.date <= endStr)
        .sort((a, b) => a.date.localeCompare(b.date))
        .filter((r, i, arr) => i === 0 || r.date !== arr[i - 1].date);

      const present = records.filter(r => r.status === 'present').length;
      const absent = records.filter(r => r.status === 'absent').length;
      const total = records.length;
      const rate = total ? ((present / total) * 100).toFixed(1) : '0';
      const teacherName = user?.teacherName ?? 'Unknown Teacher';

      const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable'),
      ]);
      const doc = new jsPDF();
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();

      // ── Header band ──
      doc.setFillColor(7, 152, 209);
      doc.rect(0, 0, pageW, 38, 'F');
      doc.setTextColor(255);
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.text('Education Portal', 14, 20);
      doc.setFontSize(13);
      doc.setFont('helvetica', 'normal');
      doc.text('Attendance Report', 14, 30);
      doc.setFontSize(10);
      doc.text(`${periodLabel} Report`, pageW - 14, 20, { align: 'right' });
      doc.text(now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), pageW - 14, 30, { align: 'right' });

      // ── Info card ──
      let y = 48;
      doc.setTextColor(60);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('Student:', 14, y); doc.text('Roll Number:', 14, y + 7);
      doc.text('Teacher:', pageW / 2, y); doc.text('Period:', pageW / 2, y + 7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100);
      doc.text(s.name, 50, y); doc.text(s.rollNumber, 50, y + 7);
      doc.text(teacherName, pageW / 2 + 36, y); doc.text(`${startStr} to ${endStr}`, pageW / 2 + 36, y + 7);

      // ── Summary cards ──
      y = 68;
      const cardW = (pageW - 28 - 12) / 4;
      const cardH = 22;
      const stats = [
        { label: 'Present', value: String(present), color: [16, 185, 129] as const },
        { label: 'Absent', value: String(absent), color: [244, 63, 94] as const },
        { label: 'Total Days', value: String(total), color: [99, 102, 241] as const },
        { label: 'Rate', value: `${rate}%`, color: [7, 152, 209] as const },
      ];
      stats.forEach((stat, i) => {
        const x = 14 + i * (cardW + 4);
        doc.setFillColor(248, 250, 252);
        doc.roundedRect(x, y, cardW, cardH, 3, 3, 'F');
        doc.setFillColor(...stat.color);
        doc.roundedRect(x, y, cardW, 3, 1.5, 1.5, 'F');
        doc.setTextColor(...stat.color);
        doc.setFontSize(18);
        doc.setFont('helvetica', 'bold');
        doc.text(stat.value, x + cardW / 2, y + 14, { align: 'center' });
        doc.setTextColor(120);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text(stat.label, x + cardW / 2, y + 20, { align: 'center' });
      });

      // ── Attendance table ──
      autoTable(doc, {
        startY: y + cardH + 6,
        head: [['#', 'Date', 'Day', 'Status']],
        body: records.length > 0
          ? records.map((r, i) => {
              const d = new Date(r.date + 'T00:00:00');
              return [String(i + 1), r.date, d.toLocaleDateString('en-US', { weekday: 'short' }), r.status === 'present' ? 'Present' : 'Absent'];
            })
          : [['—', 'No records', '—', 'N/A']],
        headStyles: { fillColor: [7, 152, 209], fontSize: 9, fontStyle: 'bold', halign: 'center' },
        styles: { fontSize: 9, cellPadding: 3 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: { 0: { cellWidth: 14, halign: 'center' }, 1: { halign: 'center' }, 2: { halign: 'center' }, 3: { halign: 'center' } },
        margin: { bottom: 24 },
        didDrawPage: (data) => {
          // Footer on every page
          const ph = doc.internal.pageSize.getHeight();
          const pw = doc.internal.pageSize.getWidth();
          doc.setDrawColor(7, 152, 209);
          doc.setLineWidth(0.5);
          doc.line(14, ph - 16, pw - 14, ph - 16);
          doc.setTextColor(120);
          doc.setFontSize(8);
          doc.setFont('helvetica', 'normal');
          doc.text(`Generated by Education Portal on ${now.toLocaleString()}`, 14, ph - 10);
          doc.text(`Teacher: ${teacherName}`, pw - 14, ph - 10, { align: 'right' });
          // Page number
          const pageStr = `Page ${data.pageNumber}`;
          doc.text(pageStr, pw / 2, ph - 10, { align: 'center' });
        },
        didParseCell: (data) => {
          if (data.section === 'body' && data.column.index === 3) {
            if (data.cell.raw === 'Present') { data.cell.styles.textColor = [16, 185, 129]; data.cell.styles.fontStyle = 'bold'; }
            else if (data.cell.raw === 'Absent') { data.cell.styles.textColor = [244, 63, 94]; data.cell.styles.fontStyle = 'bold'; }
          }
        },
      });

      const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

      // ── Pie chart (present vs absent) ──
      if (records.length > 0) {
        const pageH = doc.internal.pageSize.getHeight();
        const needsNewPage = finalY + 90 > pageH - 24;
        if (needsNewPage) doc.addPage();
        const pieX = pageW / 2;
        const pieY = needsNewPage ? 70 : finalY + 48;
        const pieR = 25;
        const segments = 120;
        const presentRatio = present / total;

        doc.setTextColor(60);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('Attendance Distribution', 14, pieY - pieR - 6);

        // Draw pie as filled triangle slices
        for (let i = 0; i < segments; i++) {
          const a1 = (i / segments) * 2 * Math.PI - Math.PI / 2;
          const a2 = ((i + 1) / segments) * 2 * Math.PI - Math.PI / 2;
          const x1 = pieX + Math.cos(a1) * pieR;
          const y1 = pieY + Math.sin(a1) * pieR;
          const x2 = pieX + Math.cos(a2) * pieR;
          const y2 = pieY + Math.sin(a2) * pieR;
          doc.setFillColor(i / segments < presentRatio ? 7 : 244, i / segments < presentRatio ? 152 : 63, i / segments < presentRatio ? 209 : 94);
          doc.triangle(pieX, pieY, x1, y1, x2, y2, 'F');
        }
        // White center for donut effect
        doc.setFillColor(255, 255, 255);
        doc.circle(pieX, pieY, pieR * 0.5, 'F');
        // Outline
        doc.setDrawColor(255, 255, 255);
        doc.setLineWidth(0.5);
        doc.circle(pieX, pieY, pieR, 'S');

        // Center text
        doc.setTextColor(60);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text(`${rate}%`, pieX, pieY - 1, { align: 'center' });
        doc.setFontSize(7);
        doc.setFont('helvetica', 'normal');
        doc.text('Present', pieX, pieY + 5, { align: 'center' });

        // Legend
        const legX = pieX + pieR + 14;
        const legY = pieY - 8;
        doc.setFillColor(7, 152, 209);
        doc.roundedRect(legX, legY, 6, 6, 1, 1, 'F');
        doc.setTextColor(60);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.text(`Present (${present})`, legX + 9, legY + 5);
        doc.setFillColor(244, 63, 94);
        doc.roundedRect(legX, legY + 12, 6, 6, 1, 1, 'F');
        doc.text(`Absent (${absent})`, legX + 9, legY + 17);
      }

      doc.save(`attendance_${s.name}_${period}_${startStr}_to_${endStr}.pdf`);
    } catch (err) {
      console.error('PDF generation failed:', err);
      toast.push('error', 'Failed to generate PDF report.');
    }
  };

  const statusFor = (studentId: string, date: string) =>
    db.attendance.find(a => a.studentId === studentId && a.date === date)?.status;

  const presentCount = (date: string) => db.attendance.filter(a => a.date === date && a.status === 'present').length;

  const fmtDay = (date: string) => {
    const d = new Date(date + 'T00:00:00');
    return { dow: d.toLocaleDateString('en-US', { weekday: 'short' }), dom: d.getDate(), isToday: date === new Date().toISOString().slice(0, 10) };
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="card">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <CalendarCheck size={20} className="accent-text" />
            <h3 className="font-display font-semibold text-main text-base sm:text-lg">Attendance Matrix</h3>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button onClick={() => setOffset(o => o - 1)} className="btn-ghost !px-2.5 !py-2"><ChevronLeft size={16} /></button>
            <span className="text-xs sm:text-sm font-semibold text-main px-1 sm:px-2 whitespace-nowrap">
              {offset === 0 ? 'This Week' : offset === -1 ? 'Last Week' : `${offset} weeks ago`}
            </span>
            <button onClick={() => setOffset(o => o + 1)} disabled={offset >= 0} className="btn-ghost !px-2.5 !py-2 disabled:opacity-40"><ChevronRight size={16} /></button>
            <button onClick={() => setManageOpen(o => !o)} className={`btn-ghost !py-2 !px-2.5 sm:!px-3 text-xs flex items-center gap-1.5 ${manageOpen ? '!border-rose-400 !text-rose-500' : ''}`}>
              <UserMinus size={14} /> <span className="hidden sm:inline">{manageOpen ? 'Done' : 'Manage'}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4 mb-3 text-xs flex-wrap">
          <span className="flex items-center gap-1.5 text-muted"><span className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded bg-emerald-500/20 border border-emerald-500" /> Present</span>
          <span className="flex items-center gap-1.5 text-muted"><span className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded bg-rose-500/20 border border-rose-500" /> Absent</span>
          <span className="flex items-center gap-1.5 text-muted"><span className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded bg-[var(--surface-2)] border border-[var(--border)]" /> N/A</span>
          {manageOpen && <span className="flex items-center gap-1.5 text-rose-500 font-medium"><Trash2 size={12} /> Tap trash to remove</span>}
        </div>

        <div className="relative mb-3">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input pl-9 text-xs" placeholder="Search students by name or roll number…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>

        {db.students.length === 0 ? (
          <p className="text-sm text-muted py-8 text-center">No students added yet. Go to the Students page to add them.</p>
        ) : (
          <div className="overflow-x-auto -mx-3 sm:-mx-5 px-3 sm:px-5 pb-2">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr>
                  <th className="text-left py-2 pr-2 sm:pr-4 text-xs text-muted uppercase tracking-wider font-semibold sticky left-0 z-[1]" style={{ background: 'var(--surface)' }}>Student</th>
                  {days.map(d => {
                    const info = fmtDay(d);
                    return (
                      <th key={d} className="py-2 px-0.5 sm:px-1 text-center min-w-[42px] sm:min-w-[52px]">
                        <div className={`flex flex-col items-center ${info.isToday ? 'text-lab-500' : 'text-muted'}`}>
                          <span className="text-[9px] sm:text-[10px] font-bold uppercase">{info.dow}</span>
                          <span className={`text-xs sm:text-sm font-bold ${info.isToday ? 'accent-text' : 'text-main'}`}>{info.dom}</span>
                        </div>
                        <p className="text-[9px] sm:text-[10px] text-muted mt-0.5">{presentCount(d)}/{db.students.length}</p>
                      </th>
                    );
                  })}
                  <th className="py-2 px-1 sm:px-2 text-center text-[10px] sm:text-xs text-muted uppercase tracking-wider font-semibold">Rate</th>
                  <th className="py-2 px-1 sm:px-2 text-center text-[10px] sm:text-xs text-muted uppercase tracking-wider font-semibold">Report</th>
                  {manageOpen && <th className="py-2 px-2 text-center text-xs text-muted uppercase tracking-wider font-semibold">Remove</th>}
                </tr>
              </thead>
              <tbody>
                {db.students.filter(s => !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.rollNumber.toLowerCase().includes(search.toLowerCase())).map(s => {
                  const present = days.filter(d => statusFor(s.id, d) === 'present').length;
                  const marked = days.filter(d => statusFor(s.id, d)).length;
                  const rate = marked ? Math.round((present / marked) * 100) : 0;
                  return (
                    <tr key={s.id} className="border-t" style={{ borderColor: 'var(--border)' }}>
                      <td className="py-2 pr-2 sm:pr-4 sticky left-0 z-[1]" style={{ background: 'var(--surface)' }}>
                        <div className="flex items-center gap-2 sm:gap-2.5">
                          <Avatar name={s.name} avatarUrl={s.avatarUrl} size={28} />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-main whitespace-nowrap truncate max-w-[90px] sm:max-w-none">{s.name}</p>
                            <p className="text-[9px] sm:text-[10px] text-muted font-mono">{s.rollNumber}</p>
                          </div>
                        </div>
                      </td>
                      {days.map(d => {
                        const st = statusFor(s.id, d);
                        return (
                          <td key={d} className="py-2 px-0.5 sm:px-1 text-center">
                            <button
                              onClick={() => toggle(s, d)}
                              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition-all hover:scale-110 ${
                                st === 'present' ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500' :
                                st === 'absent' ? 'bg-rose-500/20 text-rose-500 border border-rose-500' :
                                'bg-[var(--surface-2)] text-muted border border-[var(--border)]'
                              }`}
                              title={st ?? 'Not marked'}
                            >
                              {st === 'present' ? <Check size={14} /> : st === 'absent' ? <XIcon size={14} /> : ''}
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-2 px-1 sm:px-2 text-center">
                        <span className={`text-[10px] sm:text-xs font-bold ${rate >= 75 ? 'text-emerald-500' : rate >= 50 ? 'text-amber-500' : 'text-rose-500'}`}>{rate}%</span>
                      </td>
                      <td className="py-2 px-1 sm:px-2 text-center">
                        <div className="flex items-center justify-center gap-0.5 sm:gap-1">
                          <button onClick={() => downloadReport(s, 'weekly')} className="px-1.5 sm:px-2 py-1 rounded-md text-[9px] sm:text-[10px] font-semibold border border-[var(--border)] hover:bg-[var(--surface-2)] text-muted hover:text-main transition-colors" title="Download weekly PDF">W</button>
                          <button onClick={() => downloadReport(s, 'monthly')} className="px-1.5 sm:px-2 py-1 rounded-md text-[9px] sm:text-[10px] font-semibold border border-[var(--border)] hover:bg-[var(--surface-2)] text-muted hover:text-main transition-colors" title="Download monthly PDF">M</button>
                          <button onClick={() => downloadReport(s, 'yearly')} className="px-1.5 sm:px-2 py-1 rounded-md text-[9px] sm:text-[10px] font-semibold border border-[var(--border)] hover:bg-[var(--surface-2)] text-muted hover:text-main transition-colors" title="Download yearly PDF">Y</button>
                          <button
                            onClick={() => setCustomRange({ student: s, start: '', end: '' })}
                            className="px-1.5 sm:px-2 py-1 rounded-md text-[9px] sm:text-[10px] font-semibold border border-indigo-500/40 hover:bg-indigo-500/10 text-indigo-400 transition-colors flex items-center gap-0.5"
                            title="Download custom date range PDF"
                          >
                            <CalendarRange size={10} /> C
                          </button>
                        </div>
                      </td>
                      {manageOpen && (
                        <td className="py-2.5 px-2 text-center">
                          <button
                            onClick={() => setConfirmDelete(s)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:scale-110 bg-rose-500/10 text-rose-500 border border-rose-500/30 hover:bg-rose-500/20"
                            title={`Delete ${s.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {db.students.length > 0 && <p className="text-xs text-muted mt-3">Tap any cell to toggle Present / Absent / Unmarked.</p>}
      </div>

      {/* Delete confirmation modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 animate-fade-in" style={{ background: 'rgba(0,0,0,0.5)' }} onClick={() => setConfirmDelete(null)}>
          <div className="card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(225,29,72,0.12)' }}>
                  <AlertTriangle size={22} className="text-rose-500" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-main">Reset Attendance?</h3>
                  <p className="text-xs text-muted">This cannot be undone.</p>
                </div>
              </div>
              <button onClick={() => setConfirmDelete(null)} className="text-muted hover:text-main transition-colors p-1"><X size={18} /></button>
            </div>
            <div className="rounded-xl p-3 mb-4" style={{ background: 'var(--surface-2)' }}>
              <p className="text-sm text-main font-medium">{confirmDelete.name}</p>
              <p className="text-xs text-muted font-mono mt-0.5">{confirmDelete.rollNumber}</p>
            </div>
            <p className="text-xs text-muted mb-5 break-words">
              This will reset (unmark) all attendance records for this student. The student will NOT be deleted — only their attendance history will be cleared.
            </p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmDelete(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={() => resetAttendance(confirmDelete)} className="flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-all hover:scale-[1.02] flex items-center justify-center gap-2" style={{ background: '#e11d48' }}>
                <Trash2 size={15} /> Reset Attendance
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom date range modal */}
      {customRange && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 animate-fade-in" style={{ background: 'rgba(0,0,0,0.5)' }} onClick={() => setCustomRange(null)}>
          <div className="card max-w-sm w-full max-h-[90dvh] overflow-y-auto animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(99,102,241,0.12)' }}>
                  <CalendarRange size={22} className="text-indigo-400" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-main">Custom Date Range</h3>
                  <p className="text-xs text-muted">Select start and end dates for attendance PDF</p>
                </div>
              </div>
              <button onClick={() => setCustomRange(null)} className="text-muted hover:text-main transition-colors p-1"><X size={18} /></button>
            </div>
            <div className="rounded-xl p-3 mb-4" style={{ background: 'var(--surface-2)' }}>
              <p className="text-sm text-main font-medium">{customRange.student.name}</p>
              <p className="text-xs text-muted font-mono mt-0.5">{customRange.student.rollNumber}</p>
            </div>
            <div className="space-y-3 mb-5">
              <div>
                <label className="block text-xs font-semibold text-muted mb-1.5 uppercase tracking-wider">Start Date</label>
                <input
                  type="date"
                  value={customRange.start}
                  max={customRange.end || undefined}
                  onChange={e => setCustomRange(r => r ? { ...r, start: e.target.value } : r)}
                  className="w-full rounded-xl px-3 py-2.5 text-sm text-main bg-[var(--surface-2)] border border-[var(--border)] focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted mb-1.5 uppercase tracking-wider">End Date</label>
                <input
                  type="date"
                  value={customRange.end}
                  min={customRange.start || undefined}
                  onChange={e => setCustomRange(r => r ? { ...r, end: e.target.value } : r)}
                  className="w-full rounded-xl px-3 py-2.5 text-sm text-main bg-[var(--surface-2)] border border-[var(--border)] focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setCustomRange(null)} className="btn-ghost flex-1">Cancel</button>
              <button
                disabled={!customRange.start || !customRange.end}
                onClick={() => { downloadReport(customRange.student, 'custom', customRange.start, customRange.end); setCustomRange(null); }}
                className="flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-all hover:scale-[1.02] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
                style={{ background: 'linear-gradient(135deg,#43d9ff,#078bd1)' }}
              >
                <CalendarRange size={15} /> Download PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
