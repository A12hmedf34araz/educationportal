import { useState, useRef, useEffect } from 'react';
import { Camera, X, Eye, Trash2, ChevronLeft, ChevronRight, Users, Check, GraduationCap, Type } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { uid, insertStatus, deleteStatus, insertStatusView, fileToDataUrl, getStatusContentData, fetchAllTeachers, fetchAllStudents, createNotification, type Status } from '../lib/db';
import Avatar from './Avatar';

const DAY_MS = 24 * 60 * 60 * 1000;

type Recipient = { id: string; name: string; avatarUrl?: string | null; teacherName?: string };

export default function StatusFeature() {
  const { db, user, refresh } = useAuth();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [showPoster, setShowPoster] = useState(false);
  const [caption, setCaption] = useState('');
  const [mediaData, setMediaData] = useState<{ type: 'image' | 'video'; data: string } | null>(null);
  const [textMode, setTextMode] = useState(false);
  const [textContent, setTextContent] = useState('');
  const [selectedStudents, setSelectedStudents] = useState<Set<string>>(new Set());
  const [selectedTeachers, setSelectedTeachers] = useState<Set<string>>(new Set());
  const [allTeachers, setAllTeachers] = useState<Recipient[]>([]);
  const [allStudents, setAllStudents] = useState<Recipient[]>([]);
  const [viewer, setViewer] = useState<{ statuses: Status[]; index: number } | null>(null);
  const [viewersListFor, setViewersListFor] = useState<Status | null>(null);
  const [posting, setPosting] = useState(false);
  const [statusContent, setStatusContent] = useState<Record<string, string>>({});
  const [loadingContent, setLoadingContent] = useState(false);
  const [progress, setProgress] = useState(0);
  const progressTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);

  const startProgress = () => {
    if (progressTimer.current) clearInterval(progressTimer.current);
    setProgress(0);
    const isVideo = current?.contentType === 'video';
    const duration = isVideo ? (videoDuration ?? 15000) * 1000 : 5000;
    const step = 50;
    progressTimer.current = setInterval(() => {
      if (isVideo && videoRef.current) {
        const v = videoRef.current;
        if (v.duration > 0) {
          setProgress((v.currentTime / v.duration) * 100);
          if (v.ended) {
            if (progressTimer.current) clearInterval(progressTimer.current);
            nextStatus();
          }
          return;
        }
      }
      setProgress(p => {
        const np = p + (step / duration) * 100;
        if (np >= 100) {
          if (progressTimer.current) clearInterval(progressTimer.current);
          nextStatus();
          return 100;
        }
        return np;
      });
    }, step);
  };

  useEffect(() => {
    if (viewer) {
      setVideoDuration(null);
      startProgress();
    }
    return () => { if (progressTimer.current) clearInterval(progressTimer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewer?.index, viewer?.statuses.length]);

  useEffect(() => {
    if (!showPoster) return;
    // Teacher: only show own students (already in db)
    if (user?.role === 'teacher') {
      if (allStudents.length === 0) {
        fetchAllStudents().then(ss => {
          const others = ss.filter(s => s.id !== user.teacherId);
          setAllStudents(others);
          setSelectedStudents(new Set(others.map(s => s.id)));
        });
      } else {
        setSelectedStudents(new Set(allStudents.map(s => s.id)));
      }
      if (allTeachers.length === 0) {
        fetchAllTeachers().then(ts => {
          const others = ts.filter(t => t.id !== user.teacherId);
          setAllTeachers(others);
          setSelectedTeachers(new Set(others.map(t => t.id)));
        });
      }
    }
    // Student: fetch ALL teachers and ALL students across the platform
    if (user?.role === 'student') {
      if (allTeachers.length === 0) {
        fetchAllTeachers().then(ts => {
          setAllTeachers(ts);
          setSelectedTeachers(new Set(ts.map(t => t.id)));
        });
      }
      if (allStudents.length === 0) {
        fetchAllStudents().then(ss => {
          // Exclude self
          const others = ss.filter(s => s.id !== myId);
          setAllStudents(others);
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showPoster, user?.role, allTeachers.length, allStudents.length, db.students]);

  const pauseProgress = () => { if (progressTimer.current) clearInterval(progressTimer.current); };
  const resumeProgress = () => startProgress();

  if (user?.role === 'admin') return null;

  const myId = user.role === 'teacher' ? user.teacherId : user.studentId!;
  const now = Date.now();

  const myStatuses = db.statuses
    .filter(s => s.ownerId === myId && now - s.createdAt < DAY_MS)
    .sort((a, b) => a.createdAt - b.createdAt);

  const visibleStatuses = db.statuses.filter(s => {
    if (now - s.createdAt >= DAY_MS) return false;
    if (s.ownerId === myId) return false;
    if (s.ownerType === 'teacher') {
      // Teacher-posted statuses visible via status_visibility (for students) or status_visibility_teachers_from_teacher (for teachers)
      if (user.role === 'student') {
        return db.statusVisibility.some(v => v.statusId === s.id && v.studentId === myId);
      }
      if (user.role === 'teacher') {
        return db.statusVisibilityTeachersFromTeacher.some(v => v.statusId === s.id && v.teacherId === myId);
      }
    }
    if (s.ownerType === 'student') {
      // Student-posted statuses visible via status_visibility_teachers (for teachers) or status_visibility_students (for students)
      if (user.role === 'teacher') {
        return db.statusVisibilityTeachers.some(v => v.statusId === s.id && v.teacherId === myId);
      }
      if (user.role === 'student') {
        return db.statusVisibilityStudents.some(v => v.statusId === s.id && v.studentId === myId);
      }
    }
    return false;
  });

  const grouped: Record<string, Status[]> = {};
  for (const s of visibleStatuses) {
    if (!grouped[s.ownerId]) grouped[s.ownerId] = [];
    grouped[s.ownerId].push(s);
  }

  const handleFile = async (file: File) => {
    if (file.size > 25 * 1024 * 1024) { toast.push('error', 'File must be under 25 MB.'); return; }
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    if (!isImage && !isVideo) { toast.push('error', 'Only images and videos are allowed.'); return; }
    const data = await fileToDataUrl(file);
    setMediaData({ type: isImage ? 'image' : 'video', data });
  };

  const postStatus = async () => {
    if (!user) return;
    const isText = textMode && textContent.trim();
    if (!mediaData && !isText) return;
    setPosting(true);
    try {
      const myName = user.role === 'teacher' ? user.teacherName : user.studentName!;
      const status: Status = {
        id: uid('st'), teacherId: user.teacherId,
        ownerType: user.role as 'teacher' | 'student', ownerId: myId,
        ownerName: myName, ownerAvatarUrl: user.avatarUrl ?? null,
        contentType: isText ? 'text' : mediaData!.type, contentData: isText ? textContent.trim() : mediaData!.data,
        caption: caption.trim() || null, createdAt: Date.now(),
      };
      const visibleIds = user.role === 'teacher' ? [...selectedStudents] : undefined;
      const visibleTeacherIdsFromTeacher = user.role === 'teacher' ? [...selectedTeachers] : undefined;
      const visibleTeacherIds = user.role === 'student' ? [...selectedTeachers] : undefined;
      const visibleStudentIdsFromStudent = user.role === 'student' ? [...selectedStudents] : undefined;
      await insertStatus(status, visibleIds, visibleTeacherIds, visibleStudentIdsFromStudent, visibleTeacherIdsFromTeacher);
      // Notify visible recipients
      if (user.role === 'teacher') {
        const notifPromises: Promise<void>[] = [];
        if (visibleIds) {
          visibleIds.forEach(sid =>
            notifPromises.push(createNotification(user.teacherId, 'student', sid, 'teacher', user.teacherId, user.teacherName, 'status', `${user.teacherName} posted a new status`, caption.trim() || 'Posted a new status')),
          );
        }
        if (visibleTeacherIdsFromTeacher) {
          visibleTeacherIdsFromTeacher.forEach(tid =>
            notifPromises.push(createNotification(user.teacherId, 'teacher', tid, 'teacher', user.teacherId, user.teacherName, 'status', `${user.teacherName} posted a new status`, caption.trim() || 'Posted a new status')),
          );
        }
        await Promise.all(notifPromises);
      } else if (user.role === 'student') {
        const notifPromises: Promise<void>[] = [];
        if (visibleTeacherIds) {
          visibleTeacherIds.forEach(tid =>
            notifPromises.push(createNotification(user.teacherId, 'teacher', tid, 'student', user.studentId!, user.studentName ?? 'Student', 'status', `${user.studentName ?? 'Student'} posted a new status`, caption.trim() || 'Posted a new status')),
          );
        }
        if (visibleStudentIdsFromStudent) {
          visibleStudentIdsFromStudent.forEach(sid =>
            notifPromises.push(createNotification(user.teacherId, 'student', sid, 'student', user.studentId!, user.studentName ?? 'Student', 'status', `${user.studentName ?? 'Student'} posted a new status`, caption.trim() || 'Posted a new status')),
          );
        }
        await Promise.all(notifPromises);
      }
      await refresh();
      setShowPoster(false);
      setMediaData(null);
      setCaption('');
      setTextMode(false);
      setTextContent('');
      setSelectedStudents(new Set());
      setSelectedTeachers(new Set());
      toast.push('success', 'Status posted!');
    } catch {
      toast.push('error', 'Failed to post status.');
    } finally {
      setPosting(false);
    }
  };

  const removeStatus = async (id: string) => {
    await deleteStatus(id);
    await refresh();
    toast.push('success', 'Status deleted.');
    setViewersListFor(null);
    if (viewer) {
      const remaining = viewer.statuses.filter(s => s.id !== id);
      if (remaining.length === 0) {
        setViewer(null);
      } else {
        const newIndex = Math.min(viewer.index, remaining.length - 1);
        setViewer({ statuses: remaining, index: newIndex });
      }
    }
  };

  const recordView = (status: Status) => {
    if (!user) return;
    if (status.ownerId === myId) return;
    const viewerId = myId;
    const existing = db.statusViews.find(v => v.statusId === status.id && v.viewerId === viewerId);
    if (existing) return;
    insertStatusView({
      id: uid('sv'), statusId: status.id,
      viewerType: user.role as 'teacher' | 'student', viewerId,
      viewerName: user.role === 'teacher' ? user.teacherName : user.studentName!,
      viewerAvatarUrl: user.avatarUrl ?? null,
      viewerRollNumber: user.role === 'student' ? user.rollNumber : null,
      viewedAt: Date.now(),
    }, status.teacherId).then(() => refresh());
  };

  const openViewer = async (statuses: Status[], startIndex: number) => {
    setViewer({ statuses, index: startIndex });
    recordView(statuses[startIndex]);
    if (!statuses[startIndex].contentData) {
      fetchContent(statuses[startIndex].id);
    }
  };

  const fetchContent = async (statusId: string) => {
    if (statusContent[statusId]) return;
    setLoadingContent(true);
    try {
      const data = await getStatusContentData(statusId);
      if (data) setStatusContent(prev => ({ ...prev, [statusId]: data }));
    } finally { setLoadingContent(false); }
  };

  const nextStatus = async () => {
    if (!viewer) return;
    const ni = viewer.index + 1;
    if (ni >= viewer.statuses.length) { setViewer(null); return; }
    setViewer({ ...viewer, index: ni });
    recordView(viewer.statuses[ni]);
    if (!viewer.statuses[ni].contentData) fetchContent(viewer.statuses[ni].id);
  };

  const prevStatus = () => {
    if (!viewer || viewer.index === 0) return;
    const pi = viewer.index - 1;
    setViewer({ ...viewer, index: pi });
    if (viewer.statuses[pi] && !viewer.statuses[pi].contentData) fetchContent(viewer.statuses[pi].id);
  };

  const toggleStudent = (sid: string) => {
    setSelectedStudents(prev => { const n = new Set(prev); n.has(sid) ? n.delete(sid) : n.add(sid); return n; });
  };
  const toggleTeacher = (tid: string) => {
    setSelectedTeachers(prev => { const n = new Set(prev); n.has(tid) ? n.delete(tid) : n.add(tid); return n; });
  };

  const current = viewer?.statuses[viewer.index] ?? null;
  const isMyStatus = (s: Status | null) => s !== null && s.ownerId === myId;
  const viewsFor = (s: Status) => db.statusViews.filter(v => v.statusId === s.id && v.viewerId !== s.ownerId);

  return (
    <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide max-w-full">
      <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />

      {/* My status */}
      <button
        onClick={() => myStatuses.length > 0 ? openViewer(myStatuses, 0) : setShowPoster(true)}
        className="relative w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-transform hover:scale-105"
        style={{ border: `2px solid ${myStatuses.length > 0 ? '#0798dc' : 'var(--border)'}` }}
        title={myStatuses.length > 0 ? 'View my status' : 'Post status'}
      >
        {user?.avatarUrl ? (
          <img src={user.avatarUrl} alt="my status" className="w-full h-full rounded-full object-cover" />
        ) : (
          <Camera size={16} className="text-muted" />
        )}
        {myStatuses.length === 0 && (
          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full text-white flex items-center justify-center text-[10px]" style={{ background: '#0798dc' }}>+</span>
        )}
      </button>

      {/* Other statuses */}
      {Object.entries(grouped).map(([ownerId, statuses]) => {
        const first = statuses[0];
        return (
          <button
            key={ownerId}
            onClick={() => openViewer(statuses, 0)}
            className="relative w-10 h-10 rounded-full shrink-0 transition-transform hover:scale-105"
            style={{ border: '2px solid #0798dc' }}
            title={`${first.ownerName}'s status`}
          >
            {first.ownerAvatarUrl ? (
              <img src={first.ownerAvatarUrl} alt={first.ownerName} className="w-full h-full rounded-full object-cover" />
            ) : (
              <div className="w-full h-full rounded-full flex items-center justify-center text-white text-xs font-semibold" style={{ background: '#0798dc' }}>
                {first.ownerName[0]?.toUpperCase()}
              </div>
            )}
          </button>
        );
      })}

      {/* Poster modal */}
      {showPoster && (
        <div className="fixed inset-0 z-[180] flex items-center justify-center p-4" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => { setShowPoster(false); setMediaData(null); setCaption(''); }} />
          <div className="relative card max-w-md w-full animate-scale-in max-h-[85dvh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display font-semibold text-main">Post Status</h3>
              <button onClick={() => { setShowPoster(false); setMediaData(null); setCaption(''); }} className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted"><X size={18} /></button>
            </div>
            {!mediaData && !textMode ? (
              <div className="space-y-3">
                <button onClick={() => fileRef.current?.click()} className="w-full rounded-xl border-2 border-dashed p-8 flex flex-col items-center gap-3 transition-all hover:border-lab-500" style={{ borderColor: 'var(--border)' }}>
                  <Camera size={32} className="accent-text" />
                  <span className="text-sm font-semibold text-main">Upload photo or video</span>
                  <span className="text-xs text-muted">Max 25 MB · disappears after 24h</span>
                </button>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
                  <span className="text-xs text-muted">or</span>
                  <div className="flex-1 h-px" style={{ background: 'var(--border)' }} />
                </div>
                <button onClick={() => setTextMode(true)} className="w-full rounded-xl border-2 border-dashed p-5 flex flex-col items-center gap-2 transition-all hover:border-lab-500" style={{ borderColor: 'var(--border)' }}>
                  <Type size={28} className="accent-text" />
                  <span className="text-sm font-semibold text-main">Post a text status</span>
                  <span className="text-xs text-muted">Write a message for your viewers</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {textMode ? (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-muted">Text Status</span>
                      <button onClick={() => { setTextMode(false); setTextContent(''); }} className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted"><X size={16} /></button>
                    </div>
                    <textarea
                      className="input min-h-[120px] resize-none"
                      value={textContent}
                      onChange={e => setTextContent(e.target.value)}
                      placeholder="Type your message..."
                      maxLength={500}
                      autoFocus
                    />
                    <p className="text-xs text-muted text-right">{textContent.length}/500</p>
                  </div>
                ) : (
                  <div>
                    <div className="relative rounded-xl overflow-hidden" style={{ background: 'var(--surface-2)' }}>
                      {mediaData!.type === 'image' ? (
                        <img src={mediaData!.data} alt="preview" className="w-full max-h-64 object-contain" />
                      ) : (
                        <video src={mediaData!.data} controls className="w-full max-h-64" />
                      )}
                      <button onClick={() => setMediaData(null)} className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/50 text-white flex items-center justify-center"><X size={14} /></button>
                    </div>
                    <input className="input mt-3" value={caption} onChange={e => setCaption(e.target.value)} placeholder="Add a caption (optional)" />
                  </div>
                )}
                {user?.role === 'teacher' && (
                  <div>
                    <label className="label flex items-center justify-between mb-2">
                      <span className="flex items-center gap-2"><Users size={14} /> Share with students</span>
                      <button type="button" onClick={() => selectedStudents.size === allStudents.length && allStudents.length > 0 ? setSelectedStudents(new Set()) : setSelectedStudents(new Set(allStudents.map(s => s.id)))} className="text-xs font-semibold accent-text hover:underline">{selectedStudents.size === allStudents.length && allStudents.length > 0 ? 'Deselect all' : 'Select all'}</button>
                    </label>
                    {allStudents.length === 0 ? (
                      <p className="text-xs text-muted">No students found.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                        {allStudents.map(s => (
                          <button key={s.id} type="button" onClick={() => toggleStudent(s.id)} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${selectedStudents.has(s.id) ? 'text-white border-transparent' : 'text-muted border-[var(--border)]'}`} style={selectedStudents.has(s.id) ? { background: '#0798dc' } : {}}>
                            {selectedStudents.has(s.id) && <Check size={10} className="inline mr-1" />}{s.name}
                          </button>
                        ))}
                      </div>
                    )}
                    {selectedStudents.size === 0 && selectedTeachers.size === 0 && <p className="text-xs text-amber-500 mt-1">No one selected — no one will see this status.</p>}
                  </div>
                )}
                {user?.role === 'teacher' && allTeachers.length > 0 && (
                  <div>
                    <label className="label flex items-center justify-between mb-2">
                      <span className="flex items-center gap-2"><GraduationCap size={14} /> Share with other teachers</span>
                      <button type="button" onClick={() => selectedTeachers.size === allTeachers.length && allTeachers.length > 0 ? setSelectedTeachers(new Set()) : setSelectedTeachers(new Set(allTeachers.map(t => t.id)))} className="text-xs font-semibold accent-text hover:underline">{selectedTeachers.size === allTeachers.length && allTeachers.length > 0 ? 'Deselect all' : 'Select all'}</button>
                    </label>
                    <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                      {allTeachers.map(t => (
                        <button key={t.id} type="button" onClick={() => toggleTeacher(t.id)} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${selectedTeachers.has(t.id) ? 'text-white border-transparent' : 'text-muted border-[var(--border)]'}`} style={selectedTeachers.has(t.id) ? { background: '#0798dc' } : {}}>
                          {selectedTeachers.has(t.id) && <Check size={10} className="inline mr-1" />}{t.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {user?.role === 'student' && (
                  <div className="space-y-4">
                    <div>
                      <label className="label flex items-center justify-between mb-2">
                        <span className="flex items-center gap-2"><GraduationCap size={14} /> Share with teachers</span>
                        <button type="button" onClick={() => selectedTeachers.size === allTeachers.length && allTeachers.length > 0 ? setSelectedTeachers(new Set()) : setSelectedTeachers(new Set(allTeachers.map(t => t.id)))} className="text-xs font-semibold accent-text hover:underline">{selectedTeachers.size === allTeachers.length && allTeachers.length > 0 ? 'Deselect all' : 'Select all'}</button>
                      </label>
                      {allTeachers.length === 0 ? (
                        <p className="text-xs text-muted">No teachers found.</p>
                      ) : (
                        <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                          {allTeachers.map(t => (
                            <button key={t.id} type="button" onClick={() => toggleTeacher(t.id)} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${selectedTeachers.has(t.id) ? 'text-white border-transparent' : 'text-muted border-[var(--border)]'}`} style={selectedTeachers.has(t.id) ? { background: '#0798dc' } : {}}>
                              {selectedTeachers.has(t.id) && <Check size={10} className="inline mr-1" />}{t.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div>
                      <label className="label flex items-center justify-between mb-2">
                        <span className="flex items-center gap-2"><Users size={14} /> Share with students</span>
                        <button type="button" onClick={() => selectedStudents.size === allStudents.length && allStudents.length > 0 ? setSelectedStudents(new Set()) : setSelectedStudents(new Set(allStudents.map(s => s.id)))} className="text-xs font-semibold accent-text hover:underline">{selectedStudents.size === allStudents.length && allStudents.length > 0 ? 'Deselect all' : 'Select all'}</button>
                      </label>
                      {allStudents.length === 0 ? (
                        <p className="text-xs text-muted">No other students found.</p>
                      ) : (
                        <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                          {allStudents.map(s => (
                            <button key={s.id} type="button" onClick={() => toggleStudent(s.id)} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${selectedStudents.has(s.id) ? 'text-white border-transparent' : 'text-muted border-[var(--border)]'}`} style={selectedStudents.has(s.id) ? { background: '#0798dc' } : {}}>
                              {selectedStudents.has(s.id) && <Check size={10} className="inline mr-1" />}{s.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    {selectedTeachers.size === 0 && selectedStudents.size === 0 && <p className="text-xs text-amber-500">No one selected — no one will see this status.</p>}
                  </div>
                )}
                <button onClick={postStatus} disabled={posting || (!mediaData && !(textMode && textContent.trim()))} className="btn-primary w-full disabled:opacity-60">
                  {posting ? 'Posting…' : 'Post Status'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Viewer modal — fixed full screen, media fits within viewport */}
      {viewer && current && (
        <div className="fixed inset-0 z-[200] bg-black flex flex-col overflow-hidden" style={{ height: '100dvh' }} onClick={() => setViewer(null)}>
          {/* Top bar */}
          <div className="shrink-0 flex items-center gap-2 px-4 pt-3 pb-2" onClick={e => e.stopPropagation()}>
            <Avatar name={current.ownerName} avatarUrl={current.ownerAvatarUrl} size={32} />
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-semibold truncate">{current.ownerName}</p>
              <p className="text-white/50 text-xs">{new Date(current.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
            </div>
            {isMyStatus(current) && (
              <>
                <button onClick={(e) => { e.stopPropagation(); setViewersListFor(current); }} className="px-3 py-1.5 rounded-lg bg-white/10 text-white text-xs font-medium flex items-center gap-1.5 hover:bg-white/20 shrink-0"><Eye size={14} /> {viewsFor(current).length}</button>
                <button onClick={(e) => { e.stopPropagation(); removeStatus(current.id); }} className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center hover:bg-rose-500/30 shrink-0"><Trash2 size={14} /></button>
              </>
            )}
            <button onClick={(e) => { e.stopPropagation(); setViewer(null); }} className="w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 shrink-0"><X size={18} /></button>
          </div>

          {/* Progress bars */}
          <div className="shrink-0 flex gap-1 px-4 pb-2" onClick={e => e.stopPropagation()}>
            {viewer.statuses.map((_, i) => (
              <div key={i} className="flex-1 h-0.5 rounded-full bg-white/20 overflow-hidden">
                <div className="h-full bg-white transition-all duration-75" style={{ width: `${i < viewer.index ? 100 : i === viewer.index ? progress : 0}%` }} />
              </div>
            ))}
          </div>

          {/* Media area — fills remaining space, media centered and contained */}
          <div className="flex-1 min-h-0 overflow-hidden relative flex items-center justify-center px-2" onClick={e => e.stopPropagation()} onMouseDown={pauseProgress} onMouseUp={resumeProgress} onTouchStart={pauseProgress} onTouchEnd={resumeProgress}>
            {viewer.index > 0 && (
              <button onClick={(e) => { e.stopPropagation(); prevStatus(); }} className="absolute left-2 z-10 w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20"><ChevronLeft size={22} /></button>
            )}
            {viewer.index < viewer.statuses.length - 1 && (
              <button onClick={(e) => { e.stopPropagation(); nextStatus(); }} className="absolute right-2 z-10 w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20"><ChevronRight size={22} /></button>
            )}
            {loadingContent && !statusContent[current.id] && !current.contentData ? (
              <div className="flex items-center gap-2 text-white/60"><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Loading…</div>
            ) : current.contentType === 'image' ? (
              <img src={current.contentData ?? statusContent[current.id]} alt={current.caption ?? 'status'} className="max-w-full max-h-full object-contain" />
            ) : current.contentType === 'video' ? (
              <video ref={videoRef} src={current.contentData ?? statusContent[current.id]} controls autoPlay onLoadedMetadata={e => { const v = e.currentTarget; if (v.duration > 0 && !isNaN(v.duration)) { setVideoDuration(v.duration); startProgress(); } }} onEnded={() => nextStatus()} className="max-w-full max-h-full" />
            ) : (
              <div className="w-full max-w-lg px-6 flex items-center justify-center">
                <p className="text-white text-2xl sm:text-3xl font-display font-semibold text-center leading-snug break-words whitespace-pre-wrap">{current.contentData ?? statusContent[current.id]}</p>
              </div>
            )}
          </div>

          {/* Bottom bar */}
          <div className="shrink-0 px-4 py-3" onClick={e => e.stopPropagation()}>
            {current.caption && <p className="text-white text-sm text-center mb-2">{current.caption}</p>}
            {!isMyStatus(current) && (
              <div className="flex justify-center">
                <button onClick={(e) => { e.stopPropagation(); nextStatus(); }} className="px-6 py-2 rounded-xl bg-white/10 text-white text-sm font-medium hover:bg-white/20">Next</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Viewers list modal */}
      {viewersListFor && (() => {
        const views = viewsFor(viewersListFor);
        return (
          <div className="fixed inset-0 z-[210] flex items-center justify-center p-4" style={{ height: '100dvh' }}>
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setViewersListFor(null)} />
            <div className="relative card max-w-sm w-full animate-scale-in max-h-[80dvh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-semibold text-main">Status Views</h3>
                <button onClick={() => setViewersListFor(null)} className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted"><X size={18} /></button>
              </div>
              {views.length === 0 ? (
                <p className="text-sm text-muted text-center py-6">No views yet.</p>
              ) : (
                <div className="space-y-2">
                  {views.map(v => (
                    <div key={v.id} className="flex items-center gap-3 p-2.5 rounded-lg" style={{ background: 'var(--surface-2)' }}>
                      <Avatar name={v.viewerName} avatarUrl={v.viewerAvatarUrl} size={32} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-main truncate">{v.viewerName}</p>
                        {v.viewerRollNumber && <p className="text-xs text-muted font-mono">{v.viewerRollNumber}</p>}
                      </div>
                      <span className="text-xs text-muted shrink-0">{new Date(v.viewedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
