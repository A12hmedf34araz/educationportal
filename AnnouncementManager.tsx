import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Megaphone, Gift, Laugh, Plus, Edit2, Trash2, Eye, X, Sparkles, Download, Search, AlertTriangle, Calendar } from "lucide-react";
import {
  listAnnouncements, createAnnouncement, updateAnnouncement, deleteAnnouncement,
  listAllTeachers, listAllStudents,
  type Announcement, type Teacher, type Student,
} from "../lib/db";
import { useToast } from "../context/ToastContext";
import { AnnouncementContentEditor, AnnouncementContentDisplay } from "../components/AnnouncementContent";

const EMOJI_CHOICES = ["", "📢", "🎉", "🎂", "🏆", "⭐", "🔥", "💡", "🎯", "📝", "🔬", "⚡", "🌟", "🎁", "😂", "🥳", "👨‍🔬", "🧪", "⚛️", "🧬"];

type TabKey = "announcement" | "joke" | "easter_egg";

const TABS: { key: TabKey; label: string; icon: typeof Megaphone; color: string }[] = [
  { key: "announcement", label: "Announcements", icon: Megaphone, color: "#0ea5e9" },
  { key: "joke", label: "Jokes", icon: Laugh, color: "#f59e0b" },
  { key: "easter_egg", label: "Easter Eggs", icon: Gift, color: "#14b8a6" },
];

export default function AnnouncementManager() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<TabKey>("announcement");
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [emoji, setEmoji] = useState("");
  const [imageData, setImageData] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; type: TabKey; title: string } | null>(null);
  const [preview, setPreview] = useState<{ type: TabKey; title: string; content: string; emoji: string; imageData: string | null } | null>(null);
  const [search, setSearch] = useState("");
  const [targetAudience, setTargetAudience] = useState<"all" | "teachers" | "students" | "specific">("all");
  const [targetUserIds, setTargetUserIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    const [ann, t, s] = await Promise.all([listAnnouncements(), listAllTeachers(), listAllStudents()]);
    setAnnouncements(ann);
    setTeachers(t);
    setStudents(s);
    setLoading(false);
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const items = announcements.filter(a => a.type === activeTab);
  const filtered = items.filter(a =>
    a.title.toLowerCase().includes(search.toLowerCase()) ||
    (a.content || "").toLowerCase().includes(search.toLowerCase())
  );

  const info = TABS.find(t => t.key === activeTab)!;
  const TabIcon = info.icon;

  const resetForm = () => {
    setTitle(""); setContent(""); setEmoji(""); setImageData(null);
    setEditing(null); setTargetAudience("all"); setTargetUserIds([]);
  };

  const openCreate = () => { resetForm(); setShowModal(true); };
  const openEdit = (a: Announcement) => {
    setEditing(a.id); setTitle(a.title); setContent(a.content || "");
    setEmoji(a.emoji || ""); setImageData(a.imageData || null);
    setTargetAudience(a.targetAudience || "all");
    setTargetUserIds(a.targetUserIds || []);
    setShowModal(true);
  };

  const onImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) { toast.push("error", "Image must be under 10MB"); return; }
    const reader = new FileReader();
    reader.onload = () => { setImageData(reader.result as string); };
    reader.readAsDataURL(f);
    e.target.value = "";
  };

  const save = async () => {
    if (!title.trim()) { toast.push("error", "Please enter a title"); return; }
    setSaving(true);
    try {
      const aud = targetAudience;
      const uids = aud === "specific" ? targetUserIds : [];
      if (editing) {
        await updateAnnouncement(editing, {
          title: title.trim(), content: content.trim(), emoji: emoji || "",
          imageData, targetAudience: aud, targetUserIds: uids,
        });
        toast.push("success", `${info.label.replace(/s$/, "")} updated`);
      } else {
        const result = await createAnnouncement(
          activeTab, title.trim(), content.trim(), emoji || "", imageData, aud, uids,
        );
        if (!result) { toast.push("error", "Failed to create"); setSaving(false); return; }
        toast.push("success", `${info.label.replace(/s$/, "")} created`);
      }
      setShowModal(false);
      resetForm();
      await loadAll();
    } catch (err: any) {
      toast.push("error", err.message || "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: { id: string; type: TabKey; title: string }) => {
    try {
      await deleteAnnouncement(item.id);
      toast.push("success", `${info.label.replace(/s$/, "")} deleted`);
      setConfirmDelete(null);
      await loadAll();
    } catch (err: any) {
      toast.push("error", err.message || "Failed to delete");
    }
  };

  useEffect(() => {
    if (!showModal) {
      const t = setTimeout(() => resetForm(), 200);
      return () => clearTimeout(t);
    }
  }, [showModal]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-6 h-6 rounded-full border-2 animate-spin" style={{ borderColor: 'var(--border)', borderTopColor: 'var(--accent)' }} />
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
        <div className="flex items-center gap-2.5">
          <Megaphone size={22} className="accent-text" />
          <h2 className="font-display font-bold text-main text-xl">Announcement Center</h2>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> <span className="hidden sm:inline">New {info.label.replace(/s$/, "")}</span><span className="sm:hidden">New</span>
        </button>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {TABS.map(t => {
          const Icon = t.icon;
          const count = announcements.filter(a => a.type === t.key).length;
          return (
            <button
              key={t.key}
              onClick={() => { setActiveTab(t.key); setSearch(""); }}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2 ${
                activeTab === t.key ? "text-white shadow-lg" : "bg-[var(--surface-2)] text-muted hover:text-main"
              }`}
              style={activeTab === t.key ? { background: t.color } : {}}
            >
              <Icon size={16} /> {t.label} <span className={`text-xs px-1.5 rounded-full ${activeTab === t.key ? "bg-white/20" : "bg-[var(--border)]"}`}>{count}</span>
            </button>
          );
        })}
      </div>

      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input className="input pl-10" placeholder={`Search ${info.label.toLowerCase()}…`} value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <div className="card text-center py-12">
          <TabIcon size={40} className="text-muted mx-auto mb-3" />
          <p className="text-muted">No {info.label.toLowerCase()} yet. Create one to get started!</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map(a => (
            <div key={a.id} className="card hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex items-center gap-2 min-w-0">
                  {a.emoji && <span className="text-xl">{a.emoji}</span>}
                  <h3 className="font-semibold text-main text-sm truncate">{a.title}</h3>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => setPreview({ type: a.type, title: a.title, content: a.content || "", emoji: a.emoji || "", imageData: a.imageData || null })} className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted hover:text-main transition-colors" title="Preview"><Eye size={15} /></button>
                  <button onClick={() => openEdit(a)} className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted hover:text-main transition-colors" title="Edit"><Edit2 size={15} /></button>
                  <button onClick={() => setConfirmDelete({ id: a.id, type: a.type, title: a.title })} className="p-1.5 rounded-lg hover:bg-rose-500/10 text-muted hover:text-rose-500 transition-colors" title="Delete"><Trash2 size={15} /></button>
                </div>
              </div>
              {a.content && <p className="text-xs text-muted line-clamp-2 mb-2">{a.content.replace(/<[^>]+>/g, "")}</p>}
              <div className="flex items-center gap-2 text-[10px] text-muted">
                <Calendar size={11} />
                {new Date(a.createdAt).toLocaleDateString()}
                {a.targetAudience === "specific" && <span className="px-1.5 py-0.5 rounded bg-[var(--surface-2)]">Targeted: {a.targetUserIds?.length || 0} users</span>}
                {a.targetAudience === "teachers" && <span className="px-1.5 py-0.5 rounded bg-[var(--surface-2)]">Teachers only</span>}
                {a.targetAudience === "students" && <span className="px-1.5 py-0.5 rounded bg-[var(--surface-2)]">Students only</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && createPortal(
        <div className="fixed inset-0 z-[150] flex items-start justify-center overflow-y-auto p-2 sm:p-6" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative card max-w-md w-full max-h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto overscroll-contain animate-scale-in">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <TabIcon size={20} className="accent-text" />
                <h3 className="font-display font-semibold text-main text-lg">
                  {editing ? 'Edit' : 'Create'} {info.label.replace(/s$/, '')}
                </h3>
              </div>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-[var(--surface-2)] text-muted"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">Title</label>
                <input className="input" value={title} onChange={e => setTitle(e.target.value)} placeholder="Enter title…" autoFocus />
              </div>
              <div>
                <label className="label">Content</label>
                <AnnouncementContentEditor value={content} onChange={setContent} placeholder="Write your message here… Select text and use Bold/Underline." />
              </div>
              <div>
                <label className="label">Emoji (optional)</label>
                <div className="flex flex-wrap gap-1.5">
                  {EMOJI_CHOICES.map(em => (
                    <button
                      key={em}
                      onClick={() => setEmoji(emoji === em ? '' : em)}
                      className={`w-9 h-9 rounded-lg text-lg flex items-center justify-center transition-all ${emoji === em ? 'bg-[var(--accent-soft)] border-2 border-lab-500' : 'border-2 border-[var(--border)] hover:bg-[var(--surface-2)]'}`}
                    >
                      {em || "—"}
                    </button>
                  ))}
                </div>
              </div>
              {activeTab === 'announcement' && (
                <div>
                  <label className="label">Image (optional, max 10MB)</label>
                  <input type="file" accept="image/*" onChange={onImageUpload} className="input" />
                  {imageData && (
                    <div className="mt-2 relative inline-block">
                      <img src={imageData} alt="Preview" className="w-32 h-32 rounded-lg object-cover" />
                      <button
                        onClick={() => setImageData(null)}
                        className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                </div>
              )}
              <div>
                <label className="label">Show to</label>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  {([['all', 'Everyone'], ['teachers', 'All Teachers'], ['students', 'All Students'], ['specific', 'Specific Users']] as const).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => { setTargetAudience(val); if (val !== 'specific') setTargetUserIds([]); }}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${targetAudience === val ? 'bg-[var(--primary)] text-white' : 'bg-[var(--surface-2)] text-muted hover:text-main'}`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                {targetAudience === 'specific' && (
                  <div className="max-h-40 overflow-y-auto rounded-lg border border-[var(--border)] p-2 space-y-1">
                    {teachers.map(t => (
                      <label key={t.id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[var(--surface-2)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={targetUserIds.includes(t.id)}
                          onChange={() => setTargetUserIds(prev => prev.includes(t.id) ? prev.filter(x => x !== t.id) : [...prev, t.id])}
                        />
                        <span className="text-sm text-main">{t.name}</span>
                        <span className="text-xs text-muted">Teacher</span>
                      </label>
                    ))}
                    {students.map(s => (
                      <label key={s.id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[var(--surface-2)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={targetUserIds.includes(s.id)}
                          onChange={() => setTargetUserIds(prev => prev.includes(s.id) ? prev.filter(x => x !== s.id) : [...prev, s.id])}
                        />
                        <span className="text-sm text-main">{s.name}</span>
                        <span className="text-xs text-muted">#{s.rollNumber}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <button onClick={save} disabled={saving} className="btn-primary w-full disabled:opacity-50">
                {saving ? 'Saving…' : editing ? 'Save Changes' : `Create ${info.label.replace(/s$/, '')}`}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {preview && createPortal(
        <div className="fixed inset-0 z-[200] flex items-start justify-center overflow-y-auto p-2 sm:p-6" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={() => setPreview(null)} />
          <div
            className="relative w-full max-w-md max-h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto overflow-x-hidden overscroll-contain rounded-3xl p-8 animate-egg-bounce"
            style={{
              background: '#ffffff',
              border: `2px solid ${preview.type === 'joke' ? '#f59e0b' : preview.type === 'easter_egg' ? '#0798dc' : '#0ea5e9'}`,
            }}
          >
            <button onClick={() => setPreview(null)} className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full flex items-center justify-center bg-black/5 hover:bg-black/10 text-gray-700 transition-all hover:scale-110">
              <X size={18} />
            </button>
            <div className="flex justify-center mb-4">
              <div className="w-20 h-20 rounded-2xl flex items-center justify-center animate-egg-float" style={{ background: preview.type === 'joke' ? 'rgba(245,158,11,0.12)' : preview.type === 'easter_egg' ? 'rgba(7,152,220,0.12)' : 'rgba(14,165,233,0.12)' }}>
                {preview.type === 'joke' ? <Laugh size={44} className="text-amber-500" /> : preview.type === 'easter_egg' ? <Gift size={44} className="text-[#0798dc]" /> : <Megaphone size={44} className="text-[#0ea5e9]" />}
              </div>
            </div>
            <div className="flex justify-center mb-3">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider" style={{ background: preview.type === 'joke' ? 'rgba(245,158,11,0.12)' : preview.type === 'easter_egg' ? 'rgba(7,152,220,0.12)' : 'rgba(14,165,233,0.12)', color: preview.type === 'joke' ? '#d97706' : preview.type === 'easter_egg' ? '#0798dc' : '#0284c7' }}>
                {preview.type === 'joke' ? 'Daily Joke' : preview.type === 'easter_egg' ? 'Easter Egg' : 'Announcement'}
              </span>
            </div>
            <h3 className="text-center text-xl font-bold text-black mb-3 w-full max-h-[20vh] overflow-y-auto overflow-x-hidden break-words whitespace-pre-wrap">
              {preview.emoji && <span className="mr-1.5 text-2xl">{preview.emoji}</span>}
              {preview.title}
            </h3>
            <div className="rounded-2xl p-4 text-center max-h-[40vh] overflow-y-auto" style={{ background: '#f6f8fa' }}>
              <AnnouncementContentDisplay content={preview.content} className="text-black text-sm leading-relaxed" />
            </div>
            {preview.imageData && (
              <div className="mt-4 flex flex-col items-center gap-2">
                <img src={preview.imageData} alt="Announcement" className="w-full h-auto rounded-2xl max-h-[50vh] object-contain" />
                <a
                  href={preview.imageData}
                  download={`announcement-${preview.title.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 30) || 'image'}.png`}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-gray-800 hover:bg-black transition-all hover:scale-105"
                >
                  <Download size={14} /> Download
                </a>
              </div>
            )}
            {preview.type === 'easter_egg' && (
              <div className="absolute inset-0 pointer-events-none">
                {[...Array(6)].map((_, i) => (
                  <Sparkles key={i} size={16} className="absolute text-[#0798dc]/60 animate-sparkle" style={{ left: `${10 + i * 15}%`, top: `${15 + (i % 3) * 25}%`, animationDelay: `${i * 0.3}s` }} />
                ))}
              </div>
            )}
            <p className="text-center text-xs text-gray-500 mt-4">This is a preview of how it looks to teachers/students</p>
          </div>
        </div>,
        document.body
      )}

      {confirmDelete && createPortal(
        <div className="fixed inset-0 z-[150] flex items-start justify-center overflow-hidden p-2 sm:p-6" style={{ height: '100dvh' }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmDelete(null)} />
          <div className="relative card max-w-sm w-full max-h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto overscroll-contain animate-scale-in">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-rose-500/15"><AlertTriangle size={20} className="text-rose-500" /></div>
              <h3 className="font-display font-semibold text-main">Delete this {confirmDelete.type.replace('_', ' ')}?</h3>
            </div>
            <p className="text-sm text-muted mb-5 break-words">
              "<span className="font-medium text-main">{confirmDelete.title}</span>" will be permanently deleted.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="btn-ghost flex-1">Cancel</button>
              <button onClick={() => remove(confirmDelete)} className="btn-danger flex-1">Delete</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
