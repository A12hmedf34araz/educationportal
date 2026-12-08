// Supabase-backed database layer — multi-teacher with admin, notes, attachments, avatars.

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Secure code constants are now generated per-teacher and per-admin by the admin panel.
const DAY_MS = 24 * 60 * 60 * 1000;

// ─── Types ──────────────────────────────────────────────────────

export type Role = 'teacher' | 'student' | 'admin';

export interface Teacher {
  id: string;
  name: string;
  passwordHash: string;
  passwordPlain?: string | null;
  secureCode?: string | null;
  avatarUrl?: string | null;
  country?: string | null;
  email?: string | null;
  lastSeen?: number | null;
  createdAt: string;
}

export interface Admin {
  id: string;
  name: string;
  passwordHash: string;
  passwordPlain?: string | null;
  secureCode?: string | null;
  gmail?: string | null;
  createdAt: string;
}

export interface Student {
  id: string;
  teacherId: string;
  name: string;
  rollNumber: string;
  passwordHash: string;
  passwordPlain?: string | null;
  avatarUrl?: string | null;
  lastSeen?: number | null;
  createdAt: string;
  fatherName?: string | null;
  dateOfBirth?: string | null;
  country?: string | null;
  phoneNumber?: string | null;
  joiningDate?: string | null;
  subject?: string | null;
  className?: string | null;
  board?: string | null;
  profilePhotoUrl?: string | null;
}

export interface StudentProfileUpdate {
  fatherName?: string | null;
  dateOfBirth?: string | null;
  country?: string | null;
  phoneNumber?: string | null;
  joiningDate?: string | null;
  subject?: string | null;
  className?: string | null;
  board?: string | null;
  profilePhotoUrl?: string | null;
}

export interface TestPaper {
  id: string;
  teacherId: string;
  title: string;
  chapterNumber: string;
  fileName: string;
  fileData?: string;
  createdAt: number;
  active: boolean;
  deadline?: number | null;
  availableFrom?: number | null;
}

export interface Submission {
  id: string;
  teacherId: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  testId: string;
  testTitle: string;
  fileName: string;
  fileData?: string;
  submittedAt: number;
  status: 'pending' | 'graded';
  marksObtained?: number | null;
  marksTotal?: number | null;
  feedbackFileName?: string | null;
  feedbackFileData?: string | null;
  feedbackNote?: string | null;
  gradedAt?: number | null;
}

export interface QuizOption { id: string; text: string; }
export interface QuizQuestion {
  id: string;
  question: string;
  options: QuizOption[];
  correctOptionId: string;
}
export interface DailyQuiz {
  id: string;
  teacherId: string;
  title: string;
  chapterNumber: string;
  date: string;
  questions: QuizQuestion[];
  createdAt: number;
  marksPerQuestion: number;
  durationMinutes?: number | null;
  deadline?: number | null;
  availableFrom?: number | null;
}

export interface QuizAttempt {
  id: string;
  teacherId: string;
  quizId: string;
  studentId: string;
  rollNumber: string;
  studentName: string;
  score: number;
  total: number;
  takenAt: number;
  marksObtained: number;
  marksTotal: number;
  answers?: Record<string, string> | null;
}

export interface AttendanceRecord {
  id: string;
  teacherId: string;
  studentId: string;
  rollNumber: string;
  studentName: string;
  date: string;
  status: 'present' | 'absent';
  markedAt: number;
}

export interface Message {
  id: string;
  teacherId: string;
  studentId: string;
  senderRole: 'teacher' | 'student';
  body: string;
  sentAt: number;
  attachmentName?: string | null;
  attachmentData?: string | null;
  editedAt?: number | null;
  deletedForTeacher?: boolean;
  deletedForStudent?: boolean;
  deletedForEveryone?: boolean;
}

export interface AdminMessage {
  id: string;
  adminId: string;
  teacherId: string;
  senderRole: 'admin' | 'teacher';
  body: string;
  sentAt: number;
  attachmentName?: string | null;
  attachmentData?: string | null;
  editedAt?: number | null;
  deletedForAdmin?: boolean;
  deletedForTeacher?: boolean;
  deletedForEveryone?: boolean;
}

export interface Note {
  id: string;
  teacherId: string;
  studentId: string;
  senderRole: 'teacher' | 'student';
  title: string;
  body: string;
  attachmentName?: string | null;
  attachmentData?: string | null;
  attachmentPath?: string | null;
  createdAt: number;
}

export interface Status {
  id: string;
  teacherId: string;
  ownerType: 'teacher' | 'student';
  ownerId: string;
  ownerName: string;
  ownerAvatarUrl?: string | null;
  contentType: 'image' | 'video' | 'text';
  contentData?: string;
  caption?: string | null;
  createdAt: number;
}

export interface StatusView {
  id: string;
  statusId: string;
  viewerType: 'teacher' | 'student';
  viewerId: string;
  viewerName: string;
  viewerAvatarUrl?: string | null;
  viewerRollNumber?: string | null;
  viewedAt: number;
}

export interface StatusVisibility {
  id: string;
  statusId: string;
  studentId: string;
}

export interface StatusVisibilityTeacher {
  id: string;
  statusId: string;
  teacherId: string;
}

export interface StatusVisibilityStudent {
  id: string;
  statusId: string;
  studentId: string;
  sourceStudentId: string;
}

export interface StatusVisibilityTeacherFromTeacher {
  id: string;
  statusId: string;
  teacherId: string;
  sourceTeacherId: string;
}

export interface AdminStudentMessage {
  id: string;
  adminId: string;
  studentId: string;
  teacherId: string;
  body: string;
  sentAt: number;
  attachmentName?: string | null;
  attachmentData?: string | null;
  attachmentPath?: string | null;
  editedAt?: number | null;
  deletedForAdmin?: boolean;
  deletedForStudent?: boolean;
  deletedForEveryone?: boolean;
}

export interface StudentMessage {
  id: string;
  teacherId: string;
  senderId: string;
  receiverId: string;
  body: string;
  sentAt: number;
  attachmentName?: string | null;
  attachmentData?: string | null;
  attachmentPath?: string | null;
  editedAt?: number | null;
  deletedForSender?: boolean;
  deletedForReceiver?: boolean;
  deletedForEveryone?: boolean;
}

export interface BlockedUser {
  id: string;
  teacherId: string;
  blockerId: string;
  blockerType: 'student' | 'teacher';
  blockedId: string;
  blockedType: 'student' | 'teacher';
  createdAt: number;
}

export interface DBState {
  students: Student[];
  tests: TestPaper[];
  submissions: Submission[];
  quizzes: DailyQuiz[];
  attempts: QuizAttempt[];
  attendance: AttendanceRecord[];
  messages: Message[];
  notes: Note[];
  quizAssignments: QuizAssignment[];
  testAssignments: TestAssignment[];
  statuses: Status[];
  statusViews: StatusView[];
  statusVisibility: StatusVisibility[];
  statusVisibilityTeachers: StatusVisibilityTeacher[];
  statusVisibilityStudents: StatusVisibilityStudent[];
  statusVisibilityTeachersFromTeacher: StatusVisibilityTeacherFromTeacher[];
  adminMessages: AdminMessage[];
  adminStudentMessages: AdminStudentMessage[];
  studentMessages: StudentMessage[];
  blockedUsers: BlockedUser[];
  teachers: Teacher[];
  teacher?: Teacher | null;
}

export interface QuizAssignment {
  id: string;
  quizId: string;
  studentId: string;
  teacherId: string;
}

export interface TestAssignment {
  id: string;
  testId: string;
  studentId: string;
  teacherId: string;
}

export interface SessionUser {
  role: Role;
  teacherId: string;
  teacherName: string;
  teacherAvatarUrl?: string | null;
  teacherCountry?: string | null;
  teacherEmail?: string | null;
  studentId?: string;
  studentName?: string;
  rollNumber?: string;
  adminId?: string;
  adminName?: string;
  avatarColor: string;
  avatarUrl?: string | null;
  enrolledTeachers?: EnrolledTeacher[];
}

// ─── Helpers ────────────────────────────────────────────────────

export function normalizeRollNumber(roll: string): string {
  return roll.trim().toLowerCase().replace(/0*(\d+)/g, (_, digits) => String(parseInt(digits, 10)));
}

export const uid = (p = 'id') => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1] ?? result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function decode(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function encode(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function downloadDataUrl(dataUrl: string, fileName: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export const todayString = () => new Date().toISOString().slice(0, 10);

// 12-hour time with AM/PM + date/month/year, e.g. "1:45 PM · 18/07/2026"
export function formatMsgTime(ts: number): string {
  const d = new Date(ts);
  let h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  const mm = m < 10 ? `0${m}` : String(m);
  const dd = d.getDate().toString().padStart(2, '0');
  const mon = (d.getMonth() + 1).toString().padStart(2, '0');
  const yr = d.getFullYear();
  return `${h}:${mm} ${ampm} · ${dd}/${mon}/${yr}`;
}

export function hashPassword(pw: string): string {
  let h = 0;
  const s = `ChemLabSalt_${pw}`;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h) + s.charCodeAt(i);
    h |= 0;
  }
  return `h${Math.abs(h).toString(36)}_${s.length}`;
}

// ─── Auth ───────────────────────────────────────────────────────

export async function registerTeacher(name: string, password: string): Promise<Teacher | null> {
  const passwordHash = hashPassword(password);
  const secureCode = generateSecureCode('TCH');
  const { data, error } = await supabase
    .from('teachers')
    .insert({ name, password_hash: passwordHash, password_plain: password, secure_code: secureCode })
    .select()
    .single();
  if (error || !data) return null;
  return { id: data.id, name: data.name, passwordHash: data.password_hash, passwordPlain: data.password_plain, secureCode: data.secure_code, avatarUrl: data.avatar_url, createdAt: data.created_at };
}

export async function loginTeacher(name: string, password: string): Promise<Teacher | null> {
  const passwordHash = hashPassword(password);
  const { data, error } = await supabase
    .from('teachers')
    .select('*')
    .eq('name', name)
    .eq('password_hash', passwordHash)
    .maybeSingle();
  if (error || !data) return null;
  return { id: data.id, name: data.name, passwordHash: data.password_hash, passwordPlain: data.password_plain, secureCode: data.secure_code, avatarUrl: data.avatar_url, country: (data.country as string | null) ?? null, email: (data.email as string | null) ?? null, lastSeen: data.last_seen ?? null, createdAt: data.created_at };
}

export async function loginTeacherWithSecureCode(secureCode: string, name: string, password: string): Promise<Teacher | null> {
  const passwordHash = hashPassword(password);
  const { data, error } = await supabase
    .from('teachers')
    .select('*')
    .eq('secure_code', secureCode)
    .eq('name', name)
    .eq('password_hash', passwordHash)
    .maybeSingle();
  if (error || !data) return null;
  return { id: data.id, name: data.name, passwordHash: data.password_hash, passwordPlain: data.password_plain, secureCode: data.secure_code, avatarUrl: data.avatar_url, country: (data.country as string | null) ?? null, email: (data.email as string | null) ?? null, lastSeen: data.last_seen ?? null, createdAt: data.created_at };
}

export async function loginStudent(rollNumber: string, password: string): Promise<Student | null> {
  const passwordHash = hashPassword(password);
  const normalized = normalizeRollNumber(rollNumber);
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('roll_number_normalized', normalized)
    .eq('password_hash', passwordHash)
    .maybeSingle();
  if (error || !data) return null;
  return mapStudent(data);
}

export async function loginAdmin(name: string, password: string): Promise<boolean> {
  const passwordHash = hashPassword(password);
  const { data, error } = await supabase
    .from('admins')
    .select('*')
    .eq('name', name)
    .eq('password_hash', passwordHash)
    .maybeSingle();
  if (error || !data) return false;
  return true;
}

export async function loginAdminWithSecureCode(secureCode: string, name: string, password: string): Promise<Admin | null> {
  const passwordHash = hashPassword(password);
  const { data, error } = await supabase
    .from('admins')
    .select('*')
    .eq('secure_code', secureCode)
    .eq('name', name)
    .eq('password_hash', passwordHash)
    .maybeSingle();
  if (error || !data) return null;
  return {
    id: data.id, name: data.name, passwordHash: data.password_hash,
    passwordPlain: (data.password_plain as string | null) ?? null,
    secureCode: (data.secure_code as string | null) ?? null,
    gmail: (data.gmail as string | null) ?? null,
    createdAt: data.created_at,
  };
}

// ─── Admin: Teacher Management ───────────────────────────────────

function generateSecureCode(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return `${prefix}-${code}`;
}

export function generateTeacherSecureCode(): string {
  return generateSecureCode('TCH');
}

export function generateAdminSecureCode(): string {
  return generateSecureCode('ADM');
}

export async function adminRegisterTeacher(name: string, password: string, secureCode: string, country: string, email: string): Promise<Teacher | null> {
  const passwordHash = hashPassword(password);
  const { data, error } = await supabase
    .from('teachers')
    .insert({ name, password_hash: passwordHash, password_plain: password, secure_code: secureCode, country, email: email || null })
    .select()
    .single();
  if (error || !data) return null;
  return { id: data.id, name: data.name, passwordHash: data.password_hash, passwordPlain: data.password_plain, secureCode: data.secure_code, avatarUrl: data.avatar_url, country: (data.country as string | null) ?? null, email: (data.email as string | null) ?? null, createdAt: data.created_at };
}

export async function adminUpdateTeacher(teacherId: string, updates: { name?: string; password?: string; secureCode?: string; country?: string; email?: string }): Promise<void> {
  const update: Record<string, string> = {};
  if (updates.name !== undefined) update.name = updates.name;
  if (updates.password !== undefined) {
    update.password_hash = hashPassword(updates.password);
    update.password_plain = updates.password;
  }
  if (updates.secureCode !== undefined) update.secure_code = updates.secureCode;
  if (updates.country !== undefined) update.country = updates.country;
  if (updates.email !== undefined) update.email = updates.email || '';
  await supabase.from('teachers').update(update).eq('id', teacherId);
}

export async function updateTeacherEmail(teacherId: string, email: string): Promise<void> {
  await supabase.from('teachers').update({ email: email || null }).eq('id', teacherId);
}

export async function resetTeacherEmail(teacherId: string): Promise<void> {
  await supabase.from('teachers').update({ email: null }).eq('id', teacherId);
}

// ─── Admin: Self-Management ──────────────────────────────────────

export async function listAllAdmins(): Promise<Admin[]> {
  const { data, error } = await supabase.from('admins').select('*').order('created_at', { ascending: true });
  if (error || !data) return [];
  return data.map((r: Record<string, unknown>) => ({
    id: r.id as string, name: r.name as string, passwordHash: r.password_hash as string,
    passwordPlain: (r.password_plain as string | null) ?? null,
    secureCode: (r.secure_code as string | null) ?? null,
    gmail: (r.gmail as string | null) ?? null,
    createdAt: r.created_at as string,
  }));
}

export async function adminUpdateAdmin(adminId: string, updates: { name?: string; password?: string; secureCode?: string; gmail?: string }): Promise<void> {
  const update: Record<string, string> = {};
  if (updates.name !== undefined) update.name = updates.name;
  if (updates.password !== undefined) {
    update.password_hash = hashPassword(updates.password);
    update.password_plain = updates.password;
  }
  if (updates.secureCode !== undefined) update.secure_code = updates.secureCode;
  if (updates.gmail !== undefined) update.gmail = updates.gmail;
  await supabase.from('admins').update(update).eq('id', adminId);
}

export async function getAdminGmail(): Promise<string> {
  const { data } = await supabase.from('admins').select('gmail').order('created_at', { ascending: true }).limit(1).maybeSingle();
  return (data?.gmail as string) ?? '';
}

// ─── Announcements (Jokes + Easter Eggs + Announcements) ────────

export interface Announcement {
  id: string;
  type: 'joke' | 'easter_egg' | 'announcement';
  title: string;
  content: string;
  emoji: string;
  imageData?: string | null;
  createdAt: string;
  targetAudience: 'all' | 'teachers' | 'students' | 'specific';
  targetUserIds: string[];
}

const ANN_COLS = 'id,type,title,content,emoji,image_data,created_at,target_audience,target_user_ids';

function mapAnnouncement(r: Record<string, unknown>): Announcement {
  return {
    id: r.id as string, type: r.type as Announcement['type'],
    title: r.title as string, content: r.content as string,
    emoji: (r.emoji as string) ?? '',
    imageData: (r.image_data as string | null) ?? null,
    createdAt: r.created_at as string,
    targetAudience: ((r.target_audience as string) ?? 'all') as Announcement['targetAudience'],
    targetUserIds: (r.target_user_ids as string[]) ?? [],
  };
}

export async function listAnnouncements(type?: Announcement['type']): Promise<Announcement[]> {
  let q = supabase.from('announcements').select(ANN_COLS).order('created_at', { ascending: false });
  if (type) q = q.eq('type', type);
  const { data, error } = await q;
  if (error || !data) return [];
  return data.map((r: Record<string, unknown>) => mapAnnouncement(r));
}

export async function getLatestAnnouncement(type: Announcement['type']): Promise<Announcement | null> {
  const { data, error } = await supabase
    .from('announcements')
    .select(ANN_COLS)
    .eq('type', type)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return mapAnnouncement(data as Record<string, unknown>);
}

export async function createAnnouncement(
  type: Announcement['type'], title: string, content: string, emoji: string, imageData: string | null,
  targetAudience: Announcement['targetAudience'] = 'all', targetUserIds: string[] = [],
): Promise<Announcement | null> {
  const { data, error } = await supabase
    .from('announcements')
    .insert({ type, title, content, emoji, image_data: imageData ?? null, target_audience: targetAudience, target_user_ids: targetUserIds })
    .select(ANN_COLS)
    .single();
  if (error) { console.error('[createAnnouncement] DB error:', error.message, error.details); return null; }
  if (!data) return null;
  return mapAnnouncement(data as Record<string, unknown>);
}

export async function updateAnnouncement(id: string, updates: { title?: string; content?: string; emoji?: string; imageData?: string | null; targetAudience?: Announcement['targetAudience']; targetUserIds?: string[] }): Promise<void> {
  const update: Record<string, string | null | string[]> = { updated_at: new Date().toISOString() };
  if (updates.title !== undefined) update.title = updates.title;
  if (updates.content !== undefined) update.content = updates.content;
  if (updates.emoji !== undefined) update.emoji = updates.emoji;
  if (updates.imageData !== undefined) update.image_data = updates.imageData;
  if (updates.targetAudience !== undefined) update.target_audience = updates.targetAudience;
  if (updates.targetUserIds !== undefined) update.target_user_ids = updates.targetUserIds;
  await supabase.from('announcements').update(update).eq('id', id);
}

export async function deleteAnnouncement(id: string): Promise<void> {
  await supabase.from('announcements').delete().eq('id', id);
}

export function isAnnouncementForUser(a: Announcement, user: { role: string; teacherId: string; studentId?: string }): boolean {
  if (a.targetAudience === 'all') return true;
  if (a.targetAudience === 'teachers') return user.role === 'teacher';
  if (a.targetAudience === 'students') return user.role === 'student';
  if (a.targetAudience === 'specific') {
    const uid = user.role === 'teacher' ? user.teacherId : user.studentId;
    return a.targetUserIds.includes(uid ?? '');
  }
  return false;
}

// ─── Feedback Forms ──────────────────────────────────────────────

export interface FeedbackQuestion {
  id: string;
  text: string;
  type: 'text' | 'rating' | 'choice';
  options?: string[];
}
export interface FeedbackForm {
  id: string;
  teacherId: string;
  title: string;
  description: string;
  questions: FeedbackQuestion[];
  createdAt: number;
  targetStudentIds: string[] | null;
  adminId?: string | null;
}
export interface FeedbackResponse {
  id: string;
  formId: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  answers: Record<string, string>;
  submittedAt: number;
}

function mapFeedbackForm(r: Record<string, unknown>): FeedbackForm {
  return {
    id: r.id as string, teacherId: r.teacher_id as string,
    title: r.title as string, description: (r.description as string) ?? '',
    questions: (r.questions as FeedbackQuestion[]) ?? [],
    createdAt: new Date(r.created_at as string).getTime(),
    targetStudentIds: (r.target_student_ids as string[] | null) ?? null,
    adminId: (r.admin_id as string | null) ?? null,
  };
}
function mapFeedbackResponse(r: Record<string, unknown>): FeedbackResponse {
  return {
    id: r.id as string, formId: r.form_id as string,
    studentId: r.student_id as string, studentName: r.student_name as string,
    rollNumber: r.roll_number as string,
    answers: (r.answers as Record<string, string>) ?? {},
    submittedAt: new Date(r.submitted_at as string).getTime(),
  };
}

export async function listFeedbackForms(teacherId: string): Promise<FeedbackForm[]> {
  const { data, error } = await supabase.from('feedback_forms').select('*').eq('teacher_id', teacherId).order('created_at', { ascending: false });
  if (error || !data) return [];
  return data.map(mapFeedbackForm);
}

export async function listAdminFeedbackForms(adminId: string): Promise<FeedbackForm[]> {
  const { data, error } = await supabase.from('feedback_forms').select('*').eq('admin_id', adminId).order('created_at', { ascending: false });
  if (error || !data) return [];
  return data.map(mapFeedbackForm);
}

export async function listAllFeedbackFormsForStudent(studentId: string): Promise<FeedbackForm[]> {
  const { data, error } = await supabase.from('feedback_forms').select('*').or(`target_student_ids.is.null,target_student_ids.cs.{"${studentId}"}`).order('created_at', { ascending: false });
  if (error || !data) return [];
  return data.map(mapFeedbackForm);
}

export async function createFeedbackForm(teacherId: string, title: string, description: string, questions: FeedbackQuestion[], targetStudentIds: string[] | null): Promise<FeedbackForm | null> {
  const { data, error } = await supabase.from('feedback_forms').insert({ teacher_id: teacherId, title, description, questions, target_student_ids: targetStudentIds && targetStudentIds.length > 0 ? targetStudentIds : null }).select('*').single();
  if (error || !data) return null;
  return mapFeedbackForm(data);
}

export async function createAdminFeedbackForm(adminId: string, title: string, description: string, questions: FeedbackQuestion[], targetStudentIds: string[] | null): Promise<FeedbackForm | null> {
  const { data, error } = await supabase.from('feedback_forms').insert({ teacher_id: '', admin_id: adminId, title, description, questions, target_student_ids: targetStudentIds && targetStudentIds.length > 0 ? targetStudentIds : null }).select('*').single();
  if (error || !data) return null;
  return mapFeedbackForm(data);
}

export async function deleteFeedbackForm(id: string): Promise<void> {
  await supabase.from('feedback_forms').delete().eq('id', id);
}

export async function deleteFeedbackResponses(formId: string): Promise<void> {
  await supabase.from('feedback_responses').delete().eq('form_id', formId);
}

export async function updateAdminFeedbackForm(id: string, title: string, description: string, questions: FeedbackQuestion[], targetStudentIds: string[] | null): Promise<FeedbackForm | null> {
  await deleteFeedbackResponses(id);
  const { data, error } = await supabase.from('feedback_forms')
    .update({ title, description, questions, target_student_ids: targetStudentIds && targetStudentIds.length > 0 ? targetStudentIds : null })
    .eq('id', id).select('*').single();
  if (error || !data) return null;
  return mapFeedbackForm(data);
}

export async function listFeedbackResponses(formId: string): Promise<FeedbackResponse[]> {
  const { data, error } = await supabase.from('feedback_responses').select('*').eq('form_id', formId).order('submitted_at', { ascending: false });
  if (error || !data) return [];
  return data.map(mapFeedbackResponse);
}

export async function submitFeedbackResponse(formId: string, studentId: string, studentName: string, rollNumber: string, answers: Record<string, string>): Promise<boolean> {
  const { error } = await supabase.from('feedback_responses').insert({ form_id: formId, student_id: studentId, student_name: studentName, roll_number: rollNumber, answers });
  return !error;
}

export async function hasStudentResponded(formId: string, studentId: string): Promise<boolean> {
  const { data, error } = await supabase.from('feedback_responses').select('id').eq('form_id', formId).eq('student_id', studentId).maybeSingle();
  if (error) return false;
  return !!data;
}

// ─── Avatar ──────────────────────────────────────────────────────

export async function updateTeacherAvatar(teacherId: string, avatarUrl: string): Promise<void> {
  await supabase.from('teachers').update({ avatar_url: avatarUrl }).eq('id', teacherId);
}

export async function updateStudentAvatar(studentId: string, avatarUrl: string): Promise<void> {
  await supabase.from('students').update({ avatar_url: avatarUrl }).eq('id', studentId);
}

// ─── Admin: list/delete teachers ──────────────────────────────────

export async function listAllTeachers(): Promise<Teacher[]> {
  const { data, error } = await supabase.from('teachers').select('*').order('created_at', { ascending: true });
  if (error || !data) return [];
  return data.map((r: Record<string, unknown>) => ({
    id: r.id as string, name: r.name as string, passwordHash: r.password_hash as string,
    passwordPlain: (r.password_plain as string | null) ?? null,
    secureCode: (r.secure_code as string | null) ?? null,
    avatarUrl: (r.avatar_url as string | null) ?? null,
    country: (r.country as string | null) ?? null,
    email: (r.email as string | null) ?? null,
    lastSeen: (r.last_seen as number | null) ?? null, createdAt: r.created_at as string,
  }));
}

export async function deleteTeacher(teacherId: string): Promise<void> {
  await supabase.from('teachers').delete().eq('id', teacherId);
}

export async function listAllStudents(): Promise<Student[]> {
  const { data, error } = await supabase.from('students').select('*').order('created_at', { ascending: true });
  if (error || !data) return [];
  return data.map(mapStudent);
}

export async function listAllEnrollments(): Promise<Array<{ studentId: string; teacherId: string }>> {
  const { data, error } = await supabase.from('student_enrollments').select('student_id, teacher_id');
  if (error || !data) return [];
  return data.map((r: Record<string, unknown>) => ({
    studentId: r.student_id as string, teacherId: r.teacher_id as string,
  }));
}

export async function deleteStudentAdmin(studentId: string, teacherId: string): Promise<void> {
  // Only delete this teacher's data — preserve other teachers' data
  await supabase.from('messages').delete().eq('student_id', studentId).eq('teacher_id', teacherId);
  await supabase.from('notes').delete().eq('student_id', studentId).eq('teacher_id', teacherId);
  await supabase.from('attendance').delete().eq('student_id', studentId).eq('teacher_id', teacherId);
  await supabase.from('attempts').delete().eq('student_id', studentId).eq('teacher_id', teacherId);
  await supabase.from('submissions').delete().eq('student_id', studentId).eq('teacher_id', teacherId);
  await supabase.from('student_enrollments').delete().eq('student_id', studentId).eq('teacher_id', teacherId);
  // Check if student is still enrolled with any other teacher
  const { data: remaining } = await supabase
    .from('student_enrollments')
    .select('id')
    .eq('student_id', studentId)
    .limit(1);
  if (!remaining || remaining.length === 0) {
    // No other teacher — safe to fully delete the student
    await supabase.from('student_messages').delete().or(`sender_id.eq.${studentId},receiver_id.eq.${studentId}`);
    await supabase.from('students').delete().eq('id', studentId);
  }
}

// ─── Load Admin DB state (all teachers + admin messages) ─────────

export async function loadAdminDB(adminId: string): Promise<DBState> {
  const [teachersRes, adminMsgRes, studentsRes, adminStudentMsgRes] = await Promise.all([
    supabase.from('teachers').select('id,name,avatar_url,last_seen,created_at'),
    supabase.from('admin_messages').select('*').eq('admin_id', adminId).order('sent_at', { ascending: true }),
    supabase.from('students').select('*').order('created_at', { ascending: true }),
    supabase.from('admin_student_messages').select('*').eq('admin_id', adminId).order('sent_at', { ascending: true }),
  ]);
  const teachers: Teacher[] = (teachersRes.data ?? []).map((t: Record<string, unknown>) => ({
    id: t.id as string, name: t.name as string, passwordHash: '',
    avatarUrl: (t.avatar_url as string | null) ?? null,
    lastSeen: (t.last_seen as number | null) ?? null,
    createdAt: t.created_at as string,
  }));
  const students: Student[] = (studentsRes.data ?? []).map(mapStudent);
  const adminMessages: AdminMessage[] = (adminMsgRes.data ?? []).map((r: Record<string, unknown>) => ({
    id: r.id as string, adminId: r.admin_id as string, teacherId: r.teacher_id as string,
    senderRole: r.sender_role as 'admin' | 'teacher', body: r.body as string,
    sentAt: r.sent_at as number, attachmentName: (r.attachment_name as string | null) ?? null,
    attachmentData: null, editedAt: (r.edited_at as number | null) ?? null,
    deletedForAdmin: (r.deleted_for_admin as boolean) ?? false,
    deletedForTeacher: (r.deleted_for_teacher as boolean) ?? false,
    deletedForEveryone: (r.deleted_for_everyone as boolean) ?? false,
  }));
  const adminStudentMessages: AdminStudentMessage[] = (adminStudentMsgRes.data ?? []).map((r: Record<string, unknown>) => ({
    id: r.id as string, adminId: r.admin_id as string, studentId: r.student_id as string,
    teacherId: (r.teacher_id as string) ?? '', body: r.body as string, sentAt: r.sent_at as number,
    attachmentName: (r.attachment_name as string | null) ?? null,
    attachmentPath: (r.attachment_path as string | null) ?? null,
    editedAt: (r.edited_at as number | null) ?? null,
    deletedForAdmin: (r.deleted_for_admin as boolean) ?? false,
    deletedForStudent: (r.deleted_for_student as boolean) ?? false,
    deletedForEveryone: (r.deleted_for_everyone as boolean) ?? false,
  }));
  return {
    ...EMPTY_DB_STATE,
    teachers,
    students,
    adminMessages,
    adminStudentMessages,
  };
}

export async function loadAdminMessagesForTeacher(teacherId: string): Promise<AdminMessage[]> {
  const { data, error } = await supabase
    .from('admin_messages')
    .select('*')
    .eq('teacher_id', teacherId)
    .order('sent_at', { ascending: true });
  if (error || !data) return [];
  return data.map((r: Record<string, unknown>) => ({
    id: r.id as string, adminId: r.admin_id as string, teacherId: r.teacher_id as string,
    senderRole: r.sender_role as 'admin' | 'teacher', body: r.body as string,
    sentAt: r.sent_at as number, attachmentName: (r.attachment_name as string | null) ?? null,
    attachmentData: null, editedAt: (r.edited_at as number | null) ?? null,
    deletedForAdmin: (r.deleted_for_admin as boolean) ?? false,
    deletedForTeacher: (r.deleted_for_teacher as boolean) ?? false,
    deletedForEveryone: (r.deleted_for_everyone as boolean) ?? false,
  }));
}

const EMPTY_DB_STATE: DBState = {
  students: [], tests: [], submissions: [], quizzes: [], attempts: [],
  attendance: [], messages: [], notes: [], quizAssignments: [], testAssignments: [],
  statuses: [], statusViews: [], statusVisibility: [], statusVisibilityTeachers: [],
  statusVisibilityStudents: [], statusVisibilityTeachersFromTeacher: [],
  adminMessages: [], adminStudentMessages: [], studentMessages: [], blockedUsers: [], teachers: [], teacher: null,
};

// ─── Load DB state (filtered by teacher_id) ──────────────────────

export async function loadDB(teacherId: string): Promise<DBState> {
  // Fetch student IDs enrolled with this teacher via the join table
  const { data: enrData } = await supabase
    .from('student_enrollments')
    .select('student_id')
    .eq('teacher_id', teacherId);
  const enrolledStudentIds = (enrData ?? []).map((r: Record<string, unknown>) => r.student_id as string);

  const [studentsRes, testsRes, subsRes, quizzesRes, attemptsRes, attRes, msgRes, notesRes, qaRes, taRes, statRes, svRes, svisRes, svtRes, teacherRes, adminMsgRes, studentMsgRes, blockedRes] = await Promise.all([
    enrolledStudentIds.length > 0
      ? supabase.from('students').select('*').in('id', enrolledStudentIds)
      : Promise.resolve({ data: [], error: null } as { data: never[]; error: null }),
    supabase.from('tests').select('id,teacher_id,title,chapter_number,file_name,created_at,active,deadline,available_from').eq('teacher_id', teacherId),
    supabase.from('submissions').select('id,teacher_id,student_id,student_name,roll_number,test_id,test_title,file_name,submitted_at,status,marks_obtained,marks_total,feedback_file_name').eq('teacher_id', teacherId),
    supabase.from('quizzes').select('*').eq('teacher_id', teacherId),
    supabase.from('attempts').select('*').eq('teacher_id', teacherId),
    supabase.from('attendance').select('*').eq('teacher_id', teacherId),
    supabase.from('messages').select('id,teacher_id,student_id,sender_role,body,sent_at,attachment_name,edited_at,deleted_for_teacher,deleted_for_student,deleted_for_everyone').eq('teacher_id', teacherId),
    supabase.from('notes').select('id,teacher_id,student_id,sender_role,title,body,created_at,attachment_name,attachment_path').eq('teacher_id', teacherId),
    supabase.from('quiz_assignments').select('*').eq('teacher_id', teacherId),
    supabase.from('test_assignments').select('*').eq('teacher_id', teacherId),
    supabase.from('statuses').select('id,teacher_id,owner_type,owner_id,owner_name,owner_avatar_url,content_type,caption,created_at').eq('teacher_id', teacherId),
    supabase.from('status_views').select('*').eq('teacher_id', teacherId),
    supabase.from('status_visibility').select('*').eq('teacher_id', teacherId),
    supabase.from('status_visibility_teachers').select('id,status_id,teacher_id').eq('teacher_id', teacherId),
    supabase.from('teachers').select('*').eq('id', teacherId).maybeSingle(),
    supabase.from('admin_messages').select('*').eq('teacher_id', teacherId).order('sent_at', { ascending: true }),
    supabase.from('student_messages').select('*').eq('teacher_id', teacherId).order('sent_at', { ascending: true }),
    supabase.from('blocked_users').select('*').eq('teacher_id', teacherId),
  ]);

  const ownStatuses = (statRes.data ?? []).map(mapStatus);
  let visibleStatuses = ownStatuses;
  if (svtRes.data && svtRes.data.length > 0) {
    const visibleStatusIds = svtRes.data.map(r => r.status_id as string);
    const { data: crossStatuses } = await supabase.from('statuses').select('id,teacher_id,owner_type,owner_id,owner_name,owner_avatar_url,content_type,caption,created_at').in('id', visibleStatusIds);
    if (crossStatuses) visibleStatuses = [...ownStatuses, ...crossStatuses.map(mapStatus)];
  }

  return {
    students: (studentsRes.data ?? []).map(mapStudent),
    tests: (testsRes.data ?? []).map(mapTest),
    submissions: (subsRes.data ?? []).map(mapSubmission),
    quizzes: (quizzesRes.data ?? []).map(mapQuiz),
    attempts: (attemptsRes.data ?? []).map(mapAttempt),
    attendance: (attRes.data ?? []).map(mapAttendance),
    messages: (msgRes.data ?? []).map(mapMessage),
    notes: (notesRes.data ?? []).map(mapNote),
    quizAssignments: (qaRes.data ?? []).map(mapQuizAssignment),
    testAssignments: (taRes.data ?? []).map(mapTestAssignment),
    statuses: visibleStatuses,
    statusViews: (svRes.data ?? []).map(mapStatusView),
    statusVisibility: (svisRes.data ?? []).map(mapStatusVisibility),
    statusVisibilityTeachers: (svtRes.data ?? []).map(mapStatusVisibilityTeacher),
    statusVisibilityStudents: [],
    statusVisibilityTeachersFromTeacher: [],
    teacher: teacherRes.data ? { id: teacherRes.data.id, name: teacherRes.data.name, passwordHash: teacherRes.data.password_hash, passwordPlain: teacherRes.data.password_plain, avatarUrl: teacherRes.data.avatar_url, lastSeen: teacherRes.data.last_seen ?? null, createdAt: teacherRes.data.created_at } : null,
    adminMessages: (adminMsgRes.data ?? []).map((r: Record<string, unknown>) => ({
      id: r.id as string, adminId: r.admin_id as string, teacherId: r.teacher_id as string,
      senderRole: r.sender_role as 'admin' | 'teacher', body: r.body as string,
      sentAt: r.sent_at as number, attachmentName: (r.attachment_name as string | null) ?? null,
      attachmentData: null, editedAt: (r.edited_at as number | null) ?? null,
      deletedForAdmin: (r.deleted_for_admin as boolean) ?? false,
      deletedForTeacher: (r.deleted_for_teacher as boolean) ?? false,
      deletedForEveryone: (r.deleted_for_everyone as boolean) ?? false,
    })),
    studentMessages: ((studentMsgRes as { data?: unknown[] }).data ?? []).map((r: Record<string, unknown>) => ({
      id: r.id as string, teacherId: r.teacher_id as string, senderId: r.sender_id as string,
      receiverId: r.receiver_id as string, body: r.body as string, sentAt: r.sent_at as number,
      attachmentName: (r.attachment_name as string | null) ?? null, attachmentData: null,
      attachmentPath: (r.attachment_path as string | null) ?? null,
      editedAt: (r.edited_at as number | null) ?? null,
      deletedForSender: (r.deleted_for_sender as boolean) ?? false,
      deletedForReceiver: (r.deleted_for_receiver as boolean) ?? false,
      deletedForEveryone: (r.deleted_for_everyone as boolean) ?? false,
    })),
    blockedUsers: ((blockedRes as { data?: unknown[] }).data ?? []).map((r: Record<string, unknown>) => ({
      id: r.id as string, teacherId: r.teacher_id as string,
      blockerId: r.blocker_id as string, blockerType: r.blocker_type as 'student' | 'teacher',
      blockedId: r.blocked_id as string, blockedType: r.blocked_type as 'student' | 'teacher',
      createdAt: r.created_at as number,
    })),
    teachers: [],
  };
}

function mapStudent(r: Record<string, unknown>): Student {
  return {
    id: r.id as string, teacherId: r.teacher_id as string, name: r.name as string,
    rollNumber: r.roll_number as string, passwordHash: r.password_hash as string,
    passwordPlain: (r.password_plain as string | null) ?? null,
    avatarUrl: (r.avatar_url as string | null) ?? null,
    lastSeen: (r.last_seen as number | null) ?? null, createdAt: r.created_at as string,
    fatherName: (r.father_name as string | null) ?? null,
    dateOfBirth: (r.date_of_birth as string | null) ?? null,
    country: (r.country as string | null) ?? null,
    phoneNumber: (r.phone_number as string | null) ?? null,
    joiningDate: (r.joining_date as string | null) ?? null,
    subject: (r.subject as string | null) ?? null,
    className: (r.class as string | null) ?? null,
    board: (r.board as string | null) ?? null,
    profilePhotoUrl: (r.profile_photo_url as string | null) ?? null,
  };
}
function mapTest(r: Record<string, unknown>): TestPaper {
  return {
    id: r.id as string, teacherId: r.teacher_id as string, title: r.title as string,
    chapterNumber: String(r.chapter_number ?? ''), fileName: r.file_name as string,
    fileData: undefined, createdAt: r.created_at as number, active: r.active as boolean,
    deadline: (r.deadline as number | null) ?? null,
    availableFrom: (r.available_from as number | null) ?? null,
  };
}
function mapSubmission(r: Record<string, unknown>): Submission {
  return {
    id: r.id as string, teacherId: r.teacher_id as string, studentId: r.student_id as string ?? '',
    studentName: r.student_name as string, rollNumber: r.roll_number as string,
    testId: r.test_id as string, testTitle: r.test_title as string,
    fileName: r.file_name as string, fileData: undefined,
    submittedAt: r.submitted_at as number, status: r.status as 'pending' | 'graded',
    marksObtained: (r.marks_obtained as number | null) ?? undefined,
    marksTotal: (r.marks_total as number | null) ?? undefined,
    feedbackFileName: (r.feedback_file_name as string | null) ?? undefined,
    feedbackFileData: (r.feedback_file_data as string | null) ?? undefined,
    feedbackNote: (r.feedback_note as string | null) ?? undefined,
    gradedAt: (r.graded_at as number | null) ?? undefined,
  };
}
function mapQuiz(r: Record<string, unknown>): DailyQuiz {
  return {
    id: r.id as string, teacherId: r.teacher_id as string, title: r.title as string,
    chapterNumber: String(r.chapter_number ?? ''), date: r.date as string,
    questions: (r.questions as QuizQuestion[]) ?? [], createdAt: r.created_at as number,
    marksPerQuestion: (r.marks_per_question as number) ?? 1,
    durationMinutes: (r.duration_minutes as number | null) ?? null,
    deadline: (r.deadline as number | null) ?? null,
    availableFrom: (r.available_from as number | null) ?? null,
  };
}
function mapAttempt(r: Record<string, unknown>): QuizAttempt {
  return {
    id: r.id as string, teacherId: r.teacher_id as string, quizId: r.quiz_id as string,
    studentId: r.student_id as string ?? '', rollNumber: r.roll_number as string,
    studentName: r.student_name as string, score: r.score as number,
    total: r.total as number, takenAt: r.taken_at as number,
    marksObtained: (r.marks_obtained as number) ?? r.score as number,
    marksTotal: (r.marks_total as number) ?? r.total as number,
    answers: (r.answers as Record<string, string> | null) ?? null,
  };
}
function mapAttendance(r: Record<string, unknown>): AttendanceRecord {
  return {
    id: r.id as string, teacherId: r.teacher_id as string, studentId: r.student_id as string ?? '',
    rollNumber: r.roll_number as string, studentName: r.student_name as string,
    date: r.date as string, status: r.status as 'present' | 'absent',
    markedAt: r.marked_at as number,
  };
}
function mapMessage(r: Record<string, unknown>): Message {
  return {
    id: r.id as string, teacherId: r.teacher_id as string, studentId: r.student_id as string,
    senderRole: r.sender_role as 'teacher' | 'student', body: r.body as string,
    sentAt: r.sent_at as number,
    attachmentName: (r.attachment_name as string | null) ?? null,
    attachmentData: undefined,
    editedAt: (r.edited_at as number | null) ?? null,
    deletedForTeacher: (r.deleted_for_teacher as boolean) ?? false,
    deletedForStudent: (r.deleted_for_student as boolean) ?? false,
    deletedForEveryone: (r.deleted_for_everyone as boolean) ?? false,
  };
}
function mapNote(r: Record<string, unknown>): Note {
  return {
    id: r.id as string, teacherId: r.teacher_id as string, studentId: r.student_id as string,
    senderRole: r.sender_role as 'teacher' | 'student', title: r.title as string,
    body: (r.body as string) ?? '', createdAt: r.created_at as number,
    attachmentName: (r.attachment_name as string | null) ?? null,
    attachmentData: undefined,
    attachmentPath: (r.attachment_path as string | null) ?? null,
  };
}
function mapQuizAssignment(r: Record<string, unknown>): QuizAssignment {
  return {
    id: r.id as string, quizId: r.quiz_id as string, studentId: r.student_id as string,
    teacherId: r.teacher_id as string,
  };
}
function mapTestAssignment(r: Record<string, unknown>): TestAssignment {
  return {
    id: r.id as string, testId: r.test_id as string, studentId: r.student_id as string,
    teacherId: r.teacher_id as string,
  };
}
function mapStatus(r: Record<string, unknown>): Status {
  return {
    id: r.id as string, teacherId: r.teacher_id as string,
    ownerType: r.owner_type as 'teacher' | 'student', ownerId: r.owner_id as string,
    ownerName: r.owner_name as string, ownerAvatarUrl: (r.owner_avatar_url as string | null) ?? null,
    contentType: r.content_type as 'image' | 'video' | 'text', contentData: undefined,
    caption: (r.caption as string | null) ?? null, createdAt: r.created_at as number,
  };
}
function mapStatusView(r: Record<string, unknown>): StatusView {
  return {
    id: r.id as string, statusId: r.status_id as string,
    viewerType: r.viewer_type as 'teacher' | 'student', viewerId: r.viewer_id as string,
    viewerName: r.viewer_name as string, viewerAvatarUrl: (r.viewer_avatar_url as string | null) ?? null,
    viewerRollNumber: (r.viewer_roll_number as string | null) ?? null,
    viewedAt: r.viewed_at as number,
  };
}
function mapStatusVisibility(r: Record<string, unknown>): StatusVisibility {
  return {
    id: r.id as string, statusId: r.status_id as string, studentId: r.student_id as string,
  };
}
function mapStatusVisibilityTeacher(r: Record<string, unknown>): StatusVisibilityTeacher {
  return {
    id: r.id as string, statusId: r.status_id as string, teacherId: r.teacher_id as string,
  };
}
function mapStatusVisibilityStudent(r: Record<string, unknown>): StatusVisibilityStudent {
  return {
    id: r.id as string, statusId: r.status_id as string, studentId: r.student_id as string,
    sourceStudentId: r.source_student_id as string,
  };
}
function mapStatusVisibilityTeacherFromTeacher(r: Record<string, unknown>): StatusVisibilityTeacherFromTeacher {
  return {
    id: r.id as string, statusId: r.status_id as string, teacherId: r.teacher_id as string,
    sourceTeacherId: r.source_teacher_id as string,
  };
}

// ─── Student CRUD ────────────────────────────────────────────────

export async function addStudent(teacherId: string, name: string, rollNumber: string, password: string): Promise<{ student: Student; enrolled: boolean } | null> {
  const normalized = normalizeRollNumber(rollNumber);
  // Check if a student with this normalized roll number already exists (global)
  const { data: existing } = await supabase
    .from('students')
    .select('*')
    .eq('roll_number_normalized', normalized)
    .maybeSingle();

  if (existing) {
    // Student already exists — check if already enrolled with this teacher
    const { data: enr } = await supabase
      .from('student_enrollments')
      .select('id')
      .eq('student_id', existing.id)
      .eq('teacher_id', teacherId)
      .maybeSingle();

    if (enr) {
      return { student: mapStudent(existing), enrolled: false };
    }

    // Enroll existing student with this teacher
    const { error: insErr } = await supabase
      .from('student_enrollments')
      .insert({ student_id: existing.id, teacher_id: teacherId });
    if (insErr) return null;
    return { student: mapStudent(existing), enrolled: true };
  }

  // No existing student — create new student + enrollment
  const { data, error } = await supabase
    .from('students')
    .insert({ teacher_id: teacherId, name, roll_number: rollNumber, roll_number_normalized: normalized, password_hash: hashPassword(password), password_plain: password })
    .select()
    .single();
  if (error || !data) return null;
  const student = mapStudent(data);

  await supabase
    .from('student_enrollments')
    .insert({ student_id: student.id, teacher_id: teacherId });

  return { student, enrolled: true };
}

export async function deleteStudent(studentId: string, teacherId?: string): Promise<void> {
  if (teacherId) {
    // Only unenroll from this teacher — don't delete the student account
    await supabase.from('student_enrollments').delete().eq('student_id', studentId).eq('teacher_id', teacherId);
    // Delete teacher-specific data (messages, notes, attendance, attempts, submissions)
    await supabase.from('messages').delete().eq('student_id', studentId).eq('teacher_id', teacherId);
    await supabase.from('notes').delete().eq('student_id', studentId).eq('teacher_id', teacherId);
    await supabase.from('attendance').delete().eq('student_id', studentId).eq('teacher_id', teacherId);
    await supabase.from('attempts').delete().eq('student_id', studentId).eq('teacher_id', teacherId);
    await supabase.from('submissions').delete().eq('student_id', studentId).eq('teacher_id', teacherId);
    // Check if student is still enrolled with any other teacher
    const { data: remaining } = await supabase
      .from('student_enrollments')
      .select('id')
      .eq('student_id', studentId)
      .limit(1);
    if (!remaining || remaining.length === 0) {
      // No other teacher — safe to fully delete the student
      await supabase.from('student_messages').delete().or(`sender_id.eq.${studentId},receiver_id.eq.${studentId}`);
      await supabase.from('students').delete().eq('id', studentId);
    }
  } else {
    // No teacher specified — full delete (legacy behavior)
    await supabase.from('messages').delete().eq('student_id', studentId);
    await supabase.from('student_messages').delete().or(`sender_id.eq.${studentId},receiver_id.eq.${studentId}`);
    await supabase.from('notes').delete().eq('student_id', studentId);
    await supabase.from('attendance').delete().eq('student_id', studentId);
    await supabase.from('attempts').delete().eq('student_id', studentId);
    await supabase.from('submissions').delete().eq('student_id', studentId);
    await supabase.from('student_enrollments').delete().eq('student_id', studentId);
    await supabase.from('students').delete().eq('id', studentId);
  }
}

export async function updateStudent(studentId: string, updates: { name?: string; password?: string; rollNumber?: string }): Promise<void> {
  const update: Record<string, string> = {};
  if (updates.name !== undefined) update.name = updates.name;
  if (updates.rollNumber !== undefined) {
    update.roll_number = updates.rollNumber;
    update.roll_number_normalized = normalizeRollNumber(updates.rollNumber);
  }
  if (updates.password !== undefined) {
    update.password_hash = hashPassword(updates.password);
    update.password_plain = updates.password;
  }
  await supabase.from('students').update(update).eq('id', studentId);
}

export async function updateStudentProfile(studentId: string, profile: StudentProfileUpdate): Promise<boolean> {
  const update: Record<string, string | null> = {};
  if (profile.fatherName !== undefined) update.father_name = profile.fatherName || null;
  if (profile.dateOfBirth !== undefined) update.date_of_birth = profile.dateOfBirth || null;
  if (profile.country !== undefined) update.country = profile.country || null;
  if (profile.phoneNumber !== undefined) update.phone_number = profile.phoneNumber || null;
  if (profile.joiningDate !== undefined) update.joining_date = profile.joiningDate || null;
  if (profile.subject !== undefined) update.subject = profile.subject || null;
  if (profile.className !== undefined) update.class = profile.className || null;
  if (profile.board !== undefined) update.board = profile.board || null;
  if (profile.profilePhotoUrl !== undefined) update.profile_photo_url = profile.profilePhotoUrl || null;
  const { error } = await supabase.from('students').update(update).eq('id', studentId);
  return !error;
}

export async function getStudentById(studentId: string): Promise<Student | null> {
  const { data, error } = await supabase.from('students').select('*').eq('id', studentId).maybeSingle();
  if (error || !data) return null;
  return mapStudent(data);
}

// ─── Student Enrollments: multi-teacher support ──────────────────

export interface EnrolledTeacher {
  teacherId: string;
  teacherName: string;
  avatarUrl: string | null;
}

export async function getEnrolledTeachers(studentId: string): Promise<EnrolledTeacher[]> {
  const { data: enrData, error } = await supabase
    .from('student_enrollments')
    .select('teacher_id')
    .eq('student_id', studentId);
  if (error || !enrData) return [];
  const teacherIds = enrData.map((r: Record<string, unknown>) => r.teacher_id as string);
  if (teacherIds.length === 0) return [];
  const { data: teachers, error: tErr } = await supabase
    .from('teachers')
    .select('id,name,avatar_url')
    .in('id', teacherIds);
  if (tErr || !teachers) return [];
  return teachers.map((t: Record<string, unknown>) => ({
    teacherId: t.id as string,
    teacherName: t.name as string,
    avatarUrl: (t.avatar_url as string | null) ?? null,
  }));
}

export async function searchStudentsGlobal(query: string, limit = 8): Promise<Array<{ id: string; name: string; rollNumber: string; teachers: EnrolledTeacher[] }>> {
  const normalized = normalizeRollNumber(query);
  const { data, error } = await supabase
    .from('students')
    .select('id,name,roll_number')
    .or(`name.ilike.%${query.trim()}%,roll_number_normalized.eq.${normalized}`)
    .limit(limit);
  if (error || !data) return [];
  const results: Array<{ id: string; name: string; rollNumber: string; teachers: EnrolledTeacher[] }> = [];
  for (const s of data) {
    const teachers = await getEnrolledTeachers(s.id);
    results.push({ id: s.id as string, name: s.name as string, rollNumber: s.roll_number as string, teachers });
  }
  return results;
}

export async function resetStudentAttendance(studentId: string): Promise<void> {
  await supabase.from('attendance').delete().eq('student_id', studentId);
}

// ─── Test CRUD ───────────────────────────────────────────────────

export async function insertTest(t: TestPaper): Promise<void> {
  await supabase.from('tests').insert({
    id: t.id, teacher_id: t.teacherId, title: t.title, chapter_number: t.chapterNumber,
    file_name: t.fileName, file_data: t.fileData, created_at: t.createdAt, active: t.active,
    deadline: t.deadline ?? null, available_from: t.availableFrom ?? null,
  });
}

export async function getTestFileData(testId: string): Promise<string | null> {
  const { data, error } = await supabase.from('tests').select('file_data').eq('id', testId).maybeSingle();
  if (error || !data) return null;
  return data.file_data as string;
}

export async function getSubmissionFileData(submissionId: string): Promise<string | null> {
  const { data, error } = await supabase.from('submissions').select('file_data').eq('id', submissionId).maybeSingle();
  if (error || !data) return null;
  return data.file_data as string;
}

export async function getSubmissionFeedbackFileData(submissionId: string): Promise<string | null> {
  const { data, error } = await supabase.from('submissions').select('feedback_file_data').eq('id', submissionId).maybeSingle();
  if (error || !data) return null;
  return data.feedback_file_data as string;
}
export async function updateTest(t: TestPaper): Promise<void> {
  await supabase.from('tests').update({
    title: t.title, chapter_number: t.chapterNumber, active: t.active,
    deadline: t.deadline ?? null, available_from: t.availableFrom ?? null,
  }).eq('id', t.id);
}

export async function deleteTest(id: string): Promise<void> {
  await supabase.from('submissions').delete().eq('test_id', id);
  await supabase.from('tests').delete().eq('id', id);
}

// ─── Submission CRUD ──────────────────────────────────────────────

export async function insertSubmission(s: Submission): Promise<void> {
  await supabase.from('submissions').insert({
    id: s.id, teacher_id: s.teacherId, student_id: s.studentId, student_name: s.studentName,
    roll_number: s.rollNumber, test_id: s.testId, test_title: s.testTitle,
    file_name: s.fileName, file_data: s.fileData, submitted_at: s.submittedAt, status: s.status,
  });
}
export async function updateSubmission(s: Submission): Promise<void> {
  await supabase.from('submissions').update({
    status: s.status, marks_obtained: s.marksObtained ?? null, marks_total: s.marksTotal ?? null,
    feedback_file_name: s.feedbackFileName ?? null, feedback_file_data: s.feedbackFileData ?? null,
    feedback_note: s.feedbackNote ?? null, graded_at: s.gradedAt ?? null,
  }).eq('id', s.id);
}
export async function deleteSubmission(id: string): Promise<void> {
  await supabase.from('submissions').delete().eq('id', id);
}
export async function clearAllSubmissions(teacherId: string): Promise<void> {
  await supabase.from('submissions').delete().eq('teacher_id', teacherId);
}

// ─── Quiz CRUD ────────────────────────────────────────────────────

export async function insertQuiz(q: DailyQuiz): Promise<void> {
  await supabase.from('quizzes').insert({
    id: q.id, teacher_id: q.teacherId, title: q.title, chapter_number: q.chapterNumber,
    date: q.date, questions: q.questions, created_at: q.createdAt,
    marks_per_question: q.marksPerQuestion,
    duration_minutes: q.durationMinutes ?? null,
    deadline: q.deadline ?? null, available_from: q.availableFrom ?? null,
  });
}
export async function deleteQuiz(id: string): Promise<void> {
  await supabase.from('attempts').delete().eq('quiz_id', id);
  await supabase.from('quizzes').delete().eq('id', id);
}

export async function updateQuiz(q: DailyQuiz): Promise<void> {
  await supabase.from('quizzes').update({
    title: q.title, chapter_number: q.chapterNumber, date: q.date,
    marks_per_question: q.marksPerQuestion,
    duration_minutes: q.durationMinutes ?? null,
    deadline: q.deadline ?? null, available_from: q.availableFrom ?? null,
  }).eq('id', q.id);
}

export async function deleteAttempt(quizId: string, studentId: string): Promise<void> {
  await supabase.from('attempts').delete().eq('quiz_id', quizId).eq('student_id', studentId);
}

// ─── Attempt CRUD ─────────────────────────────────────────────────

export async function insertAttempt(a: QuizAttempt): Promise<void> {
  await supabase.from('attempts').upsert({
    id: a.id, teacher_id: a.teacherId, quiz_id: a.quizId, student_id: a.studentId,
    roll_number: a.rollNumber, student_name: a.studentName, score: a.score, total: a.total, taken_at: a.takenAt,
    marks_obtained: a.marksObtained, marks_total: a.marksTotal, answers: a.answers ?? null,
  }, { onConflict: 'quiz_id,student_id' });
}

export async function deleteAttemptById(id: string): Promise<void> {
  await supabase.from('attempts').delete().eq('id', id);
}

// ─── Last Seen ────────────────────────────────────────────────────

export async function updateTeacherLastSeen(teacherId: string): Promise<void> {
  await supabase.from('teachers').update({ last_seen: Date.now() }).eq('id', teacherId);
}
export async function updateStudentLastSeen(studentId: string): Promise<void> {
  await supabase.from('students').update({ last_seen: Date.now() }).eq('id', studentId);
}
export async function getTeacherById(teacherId: string): Promise<Teacher | null> {
  const { data, error } = await supabase.from('teachers').select('*').eq('id', teacherId).maybeSingle();
  if (error || !data) return null;
  return { id: data.id, name: data.name, passwordHash: data.password_hash, passwordPlain: data.password_plain, avatarUrl: data.avatar_url, country: (data.country as string | null) ?? null, email: (data.email as string | null) ?? null, lastSeen: data.last_seen ?? null, createdAt: data.created_at };
}

// ─── Status CRUD ───────────────────────────────────────────────────

export async function insertStatus(
  s: Status,
  visibleStudentIds?: string[],
  visibleTeacherIds?: string[],
  visibleStudentIdsFromStudent?: string[],
  visibleTeacherIdsFromTeacher?: string[],
): Promise<void> {
  await supabase.from('statuses').insert({
    id: s.id, teacher_id: s.teacherId, owner_type: s.ownerType, owner_id: s.ownerId,
    owner_name: s.ownerName, owner_avatar_url: s.ownerAvatarUrl ?? null,
    content_type: s.contentType, content_data: s.contentData, caption: s.caption ?? null,
    created_at: s.createdAt,
  });
  if (s.ownerType === 'teacher') {
    if (visibleStudentIds && visibleStudentIds.length > 0) {
      const rows = visibleStudentIds.map(sid => ({ status_id: s.id, student_id: sid, teacher_id: s.teacherId }));
      await supabase.from('status_visibility').upsert(rows, { onConflict: 'status_id,student_id' });
    }
    if (visibleTeacherIdsFromTeacher && visibleTeacherIdsFromTeacher.length > 0) {
      const rows = visibleTeacherIdsFromTeacher.map(tid => ({
        status_id: s.id, teacher_id: tid, source_teacher_id: s.ownerId,
      }));
      await supabase.from('status_visibility_teachers_from_teacher').upsert(rows, { onConflict: 'status_id,teacher_id' });
    }
  }
  if (s.ownerType === 'student') {
    if (visibleTeacherIds && visibleTeacherIds.length > 0) {
      const rows = visibleTeacherIds.map(tid => ({ status_id: s.id, teacher_id: tid, student_id: s.ownerId }));
      await supabase.from('status_visibility_teachers').upsert(rows, { onConflict: 'status_id,teacher_id' });
    }
    if (visibleStudentIdsFromStudent && visibleStudentIdsFromStudent.length > 0) {
      const rows = visibleStudentIdsFromStudent.map(sid => ({
        status_id: s.id, student_id: sid, source_student_id: s.ownerId,
      }));
      await supabase.from('status_visibility_students').upsert(rows, { onConflict: 'status_id,student_id' });
    }
  }
}

export async function deleteStatus(statusId: string): Promise<void> {
  await supabase.from('statuses').delete().eq('id', statusId);
}

export async function getStatusContentData(statusId: string): Promise<string | null> {
  const { data, error } = await supabase.from('statuses').select('content_data').eq('id', statusId).maybeSingle();
  if (error || !data) return null;
  return data.content_data as string;
}

export async function getMessageAttachment(messageId: string): Promise<string | null> {
  const { data: msg } = await supabase.from('messages').select('attachment_path,attachment_data').eq('id', messageId).maybeSingle();
  if (!msg) return null;
  if (msg.attachment_path) {
    const { data: blob, error } = await supabase.storage.from('messages-attachments').download(msg.attachment_path);
    if (!error && blob) {
      const buf = await blob.arrayBuffer();
      return `data:application/octet-stream;base64,${encode(buf)}`;
    }
  }
  return (msg.attachment_data as string) ?? null;
}

export async function getAdminMessageAttachment(messageId: string): Promise<string | null> {
  const { data: msg } = await supabase.from('admin_messages').select('attachment_path,attachment_data').eq('id', messageId).maybeSingle();
  if (!msg) return null;
  if (msg.attachment_path) {
    const { data: blob, error } = await supabase.storage.from('messages-attachments').download(msg.attachment_path);
    if (!error && blob) {
      const buf = await blob.arrayBuffer();
      return `data:application/octet-stream;base64,${encode(buf)}`;
    }
  }
  return (msg.attachment_data as string) ?? null;
}

export async function getNoteAttachment(noteId: string): Promise<string | null> {
  const { data: note, error } = await supabase.from('notes').select('attachment_path,attachment_name').eq('id', noteId).maybeSingle();
  if (error || !note?.attachment_path) {
    // Fallback to legacy inline data
    const { data: legacy } = await supabase.from('notes').select('attachment_data').eq('id', noteId).maybeSingle();
    return (legacy?.attachment_data as string) ?? null;
  }
  const { data: fileData, error: dlError } = await supabase.storage.from('notes-attachments').download(note.attachment_path);
  if (dlError || !fileData) return null;
  const base64 = await blobToBase64(fileData);
  const ext = (note.attachment_name as string)?.split('.').pop()?.toLowerCase() ?? '';
  const mimeMap: Record<string, string> = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
  const mime = mimeMap[ext] ?? 'application/octet-stream';
  return `data:${mime};base64,${base64}`;
}

export async function insertStatusView(v: StatusView, teacherId: string): Promise<void> {
  await supabase.from('status_views').upsert({
    id: v.id, status_id: v.statusId, viewer_type: v.viewerType, viewer_id: v.viewerId,
    viewer_name: v.viewerName, viewer_avatar_url: v.viewerAvatarUrl ?? null,
    viewer_roll_number: v.viewerRollNumber ?? null, viewed_at: v.viewedAt, teacher_id: teacherId,
  }, { onConflict: 'status_id,viewer_id' });
}

export async function cleanupExpiredStatuses(teacherId: string): Promise<void> {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  await supabase.from('statuses').delete().eq('teacher_id', teacherId).lt('created_at', cutoff);
}

export async function fetchAllStudents(): Promise<{ id: string; name: string; teacherId: string; avatarUrl?: string | null }[]> {
  const { data, error } = await supabase.from('students').select('id,name,teacher_id,avatar_url');
  if (error || !data) return [];
  return data.map(s => ({ id: s.id as string, name: s.name as string, teacherId: s.teacher_id as string, avatarUrl: (s.avatar_url as string | null) ?? null }));
}

export async function loadAllStatusesForUser(user: SessionUser): Promise<{ statuses: Status[]; statusViews: StatusView[]; statusVisibility: StatusVisibility[]; statusVisibilityTeachers: StatusVisibilityTeacher[]; statusVisibilityStudents: StatusVisibilityStudent[]; statusVisibilityTeachersFromTeacher: StatusVisibilityTeacherFromTeacher[] }> {
  const cutoff = Date.now() - DAY_MS;
  const STAT_COLS = 'id,teacher_id,owner_type,owner_id,owner_name,owner_avatar_url,content_type,caption,created_at';

  if (user.role === 'teacher') {
    const [ownRes, svtRes, svtftRes] = await Promise.all([
      supabase.from('statuses').select(STAT_COLS).eq('teacher_id', user.teacherId).gte('created_at', cutoff),
      supabase.from('status_visibility_teachers').select('id,status_id,teacher_id').eq('teacher_id', user.teacherId),
      supabase.from('status_visibility_teachers_from_teacher').select('id,status_id,teacher_id,source_teacher_id').eq('teacher_id', user.teacherId),
    ]);
    const ownStatuses = (ownRes.data ?? []).map(mapStatus);
    let allStatuses = ownStatuses;
    const ownIds = new Set(ownStatuses.map(s => s.id));
    // Fetch student-posted statuses visible to this teacher
    if (svtRes.data && svtRes.data.length > 0) {
      const ids = svtRes.data.map(r => r.status_id as string);
      const { data: cross } = await supabase.from('statuses').select(STAT_COLS).in('id', ids).gte('created_at', cutoff);
      if (cross) {
        allStatuses = [...allStatuses, ...cross.filter(c => !ownIds.has(c.id)).map(mapStatus)];
      }
    }
    // Fetch teacher-posted statuses visible to this teacher (from other teachers)
    if (svtftRes.data && svtftRes.data.length > 0) {
      const ids = svtftRes.data.map(r => r.status_id as string).filter(id => !ownIds.has(id));
      if (ids.length > 0) {
        const { data: cross } = await supabase.from('statuses').select(STAT_COLS).in('id', ids).gte('created_at', cutoff);
        if (cross) {
          const currentIds = new Set(allStatuses.map(s => s.id));
          allStatuses = [...allStatuses, ...cross.filter(c => !currentIds.has(c.id)).map(mapStatus)];
        }
      }
    }
    const [svRes, svisRes] = await Promise.all([
      supabase.from('status_views').select('*').eq('teacher_id', user.teacherId),
      supabase.from('status_visibility').select('*').eq('teacher_id', user.teacherId),
    ]);
    return {
      statuses: allStatuses,
      statusViews: (svRes.data ?? []).map(mapStatusView),
      statusVisibility: (svisRes.data ?? []).map(mapStatusVisibility),
      statusVisibilityTeachers: (svtRes.data ?? []).map(mapStatusVisibilityTeacher),
      statusVisibilityStudents: [],
      statusVisibilityTeachersFromTeacher: (svtftRes.data ?? []).map(mapStatusVisibilityTeacherFromTeacher),
    };
  }

  // Student: fetch own statuses + teacher-shared (via status_visibility) + student-shared (via status_visibility_students)
  const [ownRes, svisRes, svstRes] = await Promise.all([
    supabase.from('statuses').select(STAT_COLS).eq('owner_id', user.studentId).gte('created_at', cutoff),
    supabase.from('status_visibility').select('id,status_id,student_id').eq('student_id', user.studentId),
    supabase.from('status_visibility_students').select('id,status_id,student_id,source_student_id').eq('student_id', user.studentId),
  ]);
  const ownStatuses = (ownRes.data ?? []).map(mapStatus);
  let allStatuses = ownStatuses;
  // Fetch teacher-posted statuses visible to this student
  if (svisRes.data && svisRes.data.length > 0) {
    const ids = svisRes.data.map(r => r.status_id as string);
    const { data: cross } = await supabase.from('statuses').select(STAT_COLS).in('id', ids).gte('created_at', cutoff);
    if (cross) {
      const ownIds = new Set(ownStatuses.map(s => s.id));
      allStatuses = [...ownStatuses, ...cross.filter(c => !ownIds.has(c.id)).map(mapStatus)];
    }
  }
  // Fetch student-posted statuses visible to this student (from any teacher's students)
  if (svstRes.data && svstRes.data.length > 0) {
    const ids = svstRes.data.map(r => r.status_id as string);
    const ownIds = new Set(allStatuses.map(s => s.id));
    const newIds = ids.filter(id => !ownIds.has(id));
    if (newIds.length > 0) {
      const { data: cross } = await supabase.from('statuses').select(STAT_COLS).in('id', newIds).gte('created_at', cutoff);
      if (cross) {
        allStatuses = [...allStatuses, ...cross.map(mapStatus)];
      }
    }
  }
  const ownStatusIds = ownStatuses.map(s => s.id);
  let ownViews: StatusView[] = [];
  if (ownStatusIds.length > 0) {
    const { data: svData } = await supabase.from('status_views').select('*').in('status_id', ownStatusIds);
    ownViews = (svData ?? []).map(mapStatusView);
  }
  return {
    statuses: allStatuses,
    statusViews: ownViews,
    statusVisibility: (svisRes.data ?? []).map(mapStatusVisibility),
    statusVisibilityTeachers: [],
    statusVisibilityStudents: (svstRes.data ?? []).map(mapStatusVisibilityStudent),
    statusVisibilityTeachersFromTeacher: [],
  };
}

export async function fetchAllTeachers(): Promise<{ id: string; name: string; avatarUrl?: string | null }[]> {
  const { data, error } = await supabase.from('teachers').select('id,name,avatar_url');
  if (error || !data) return [];
  return data.map(t => ({ id: t.id as string, name: t.name as string, avatarUrl: (t.avatar_url as string | null) ?? null }));
}

// ─── Attendance CRUD ──────────────────────────────────────────────

export async function upsertAttendance(rec: AttendanceRecord): Promise<void> {
  await supabase.from('attendance').upsert({
    id: rec.id, teacher_id: rec.teacherId, student_id: rec.studentId,
    roll_number: rec.rollNumber, student_name: rec.studentName,
    date: rec.date, status: rec.status, marked_at: rec.markedAt,
  }, { onConflict: 'student_id,date' });
}

export async function deleteAttendance(studentId: string, date: string): Promise<void> {
  await supabase.from('attendance').delete().eq('student_id', studentId).eq('date', date);
}

// ─── Messages CRUD ────────────────────────────────────────────────

export async function insertMessage(m: Message): Promise<void> {
  let attachmentPath: string | null = null;
  if (m.attachmentData) {
    const path = `${m.id}/${m.attachmentName ?? 'file'}`;
    const base64Data = m.attachmentData.split(',')[1] ?? m.attachmentData;
    const { error: uploadError } = await supabase.storage
      .from('messages-attachments')
      .upload(path, decode(base64Data), { contentType: m.attachmentData.split(',')[0]?.match(/data:([^;]+)/)?.[1] ?? 'application/octet-stream' });
    if (uploadError) throw new Error('Failed to upload attachment');
    attachmentPath = path;
  }
  await supabase.from('messages').insert({
    id: m.id, teacher_id: m.teacherId, student_id: m.studentId,
    sender_role: m.senderRole, body: m.body, sent_at: m.sentAt,
    attachment_name: m.attachmentName ?? null, attachment_data: null, attachment_path: attachmentPath,
  });
}
export async function updateMessage(id: string, body: string): Promise<void> {
  await supabase.from('messages').update({ body, edited_at: Date.now() }).eq('id', id);
}
export async function deleteMessage(id: string): Promise<void> {
  await supabase.from('messages').update({ deleted_for_everyone: true, body: '', attachment_name: null }).eq('id', id);
}
export async function deleteMessageForMe(id: string, role: 'teacher' | 'student'): Promise<void> {
  const col = role === 'teacher' ? 'deleted_for_teacher' : 'deleted_for_student';
  await supabase.from('messages').update({ [col]: true }).eq('id', id);
}
export async function deleteAllMessages(studentId: string, teacherId: string): Promise<void> {
  await supabase.from('messages').delete().eq('student_id', studentId).eq('teacher_id', teacherId);
}
export async function deleteAllMessagesForMe(studentId: string, teacherId: string, role: 'teacher' | 'student'): Promise<void> {
  const col = role === 'teacher' ? 'deleted_for_teacher' : 'deleted_for_student';
  await supabase.from('messages').update({ [col]: true }).eq('student_id', studentId).eq('teacher_id', teacherId);
}

// ─── Block / Unblock ────────────────────────────────────────────

export async function blockUser(teacherId: string, blockerId: string, blockerType: 'student' | 'teacher', blockedId: string, blockedType: 'student' | 'teacher'): Promise<void> {
  const id = uid('block');
  await supabase.from('blocked_users').insert({
    id, teacher_id: teacherId, blocker_id: blockerId, blocker_type: blockerType,
    blocked_id: blockedId, blocked_type: blockedType, created_at: Date.now(),
  });
}

export async function unblockUser(teacherId: string, blockerId: string, blockedId: string): Promise<void> {
  await supabase.from('blocked_users')
    .delete()
    .eq('teacher_id', teacherId)
    .eq('blocker_id', blockerId)
    .eq('blocked_id', blockedId);
}

export function isBlocked(db: DBState, teacherId: string, blockerId: string, blockedId: string): boolean {
  return (db.blockedUsers ?? []).some(
    b => b.teacherId === teacherId && b.blockerId === blockerId && b.blockedId === blockedId,
  );
}

// ─── Student-to-Student Messages CRUD ───────────────────────────

export async function insertStudentMessage(m: StudentMessage): Promise<void> {
  let attachmentPath: string | null = null;
  if (m.attachmentData) {
    const path = `student/${m.id}/${m.attachmentName ?? 'file'}`;
    const base64Data = m.attachmentData.split(',')[1] ?? m.attachmentData;
    const { error: uploadError } = await supabase.storage
      .from('messages-attachments')
      .upload(path, decode(base64Data), { contentType: m.attachmentData.split(',')[0]?.match(/data:([^;]+)/)?.[1] ?? 'application/octet-stream' });
    if (uploadError) throw new Error('Failed to upload attachment');
    attachmentPath = path;
  }
  await supabase.from('student_messages').insert({
    id: m.id, teacher_id: m.teacherId, sender_id: m.senderId, receiver_id: m.receiverId,
    body: m.body, sent_at: m.sentAt,
    attachment_name: m.attachmentName ?? null, attachment_path: attachmentPath,
  });
}

export async function updateStudentMessage(id: string, body: string): Promise<void> {
  await supabase.from('student_messages').update({ body, edited_at: Date.now() }).eq('id', id);
}

export async function deleteStudentMessage(id: string): Promise<void> {
  await supabase.from('student_messages').update({ deleted_for_everyone: true, body: '', attachment_name: null }).eq('id', id);
}

export async function deleteStudentMessageForMe(id: string, role: 'sender' | 'receiver'): Promise<void> {
  const col = role === 'sender' ? 'deleted_for_sender' : 'deleted_for_receiver';
  await supabase.from('student_messages').update({ [col]: true }).eq('id', id);
}

export async function getStudentMessageAttachment(msgId: string): Promise<string | null> {
  const { data: msg } = await supabase.from('student_messages').select('attachment_path').eq('id', msgId).maybeSingle();
  if (!msg?.attachment_path) return null;
  const { data: blob, error } = await supabase.storage.from('messages-attachments').download(msg.attachment_path);
  if (error || !blob) return null;
  const buf = await blob.arrayBuffer();
  return `data:application/octet-stream;base64,${encode(buf)}`;
}

// ─── Admin Messages CRUD ───────────────────────────────────────────

export async function insertAdminMessage(m: AdminMessage): Promise<void> {
  let attachmentPath: string | null = null;
  if (m.attachmentData) {
    const path = `admin/${m.id}/${m.attachmentName ?? 'file'}`;
    const base64Data = m.attachmentData.split(',')[1] ?? m.attachmentData;
    const { error: uploadError } = await supabase.storage
      .from('messages-attachments')
      .upload(path, decode(base64Data), { contentType: m.attachmentData.split(',')[0]?.match(/data:([^;]+)/)?.[1] ?? 'application/octet-stream' });
    if (uploadError) throw new Error('Failed to upload attachment');
    attachmentPath = path;
  }
  await supabase.from('admin_messages').insert({
    id: m.id, admin_id: m.adminId, teacher_id: m.teacherId,
    sender_role: m.senderRole, body: m.body, sent_at: m.sentAt,
    attachment_name: m.attachmentName ?? null, attachment_data: null, attachment_path: attachmentPath,
  });
}
export async function updateAdminMessage(id: string, body: string): Promise<void> {
  await supabase.from('admin_messages').update({ body, edited_at: Date.now() }).eq('id', id);
}
export async function deleteAdminMessage(id: string): Promise<void> {
  await supabase.from('admin_messages').update({ deleted_for_everyone: true, body: '', attachment_name: null }).eq('id', id);
}
export async function deleteAdminMessageForMe(id: string, role: 'admin' | 'teacher'): Promise<void> {
  const col = role === 'admin' ? 'deleted_for_admin' : 'deleted_for_teacher';
  await supabase.from('admin_messages').update({ [col]: true }).eq('id', id);
}
export async function deleteAllAdminMessagesForMe(adminId: string, teacherId: string, role: 'admin' | 'teacher'): Promise<void> {
  const col = role === 'admin' ? 'deleted_for_admin' : 'deleted_for_teacher';
  await supabase.from('admin_messages').update({ [col]: true }).eq('admin_id', adminId).eq('teacher_id', teacherId);
}
export async function listAdminMessages(adminId: string, teacherId: string): Promise<AdminMessage[]> {
  const { data, error } = await supabase
    .from('admin_messages')
    .select('*')
    .eq('admin_id', adminId)
    .eq('teacher_id', teacherId)
    .order('sent_at', { ascending: true });
  if (error || !data) return [];
  return data.map((r: Record<string, unknown>) => ({
    id: r.id as string,
    adminId: r.admin_id as string,
    teacherId: r.teacher_id as string,
    senderRole: r.sender_role as 'admin' | 'teacher',
    body: r.body as string,
    sentAt: r.sent_at as number,
    attachmentName: (r.attachment_name as string | null) ?? null,
    attachmentData: null,
    editedAt: (r.edited_at as number | null) ?? null,
    deletedForAdmin: (r.deleted_for_admin as boolean) ?? false,
    deletedForTeacher: (r.deleted_for_teacher as boolean) ?? false,
    deletedForEveryone: (r.deleted_for_everyone as boolean) ?? false,
  }));
}

// ─── Admin→Student Messages CRUD (one-way) ─────────────────────

export async function insertAdminStudentMessage(m: AdminStudentMessage): Promise<void> {
  let attachmentPath: string | null = m.attachmentPath ?? null;
  if (m.attachmentData) {
    const path = `admin-student/${m.id}/${m.attachmentName ?? 'file'}`;
    const base64Data = m.attachmentData.split(',')[1] ?? m.attachmentData;
    const { error: uploadError } = await supabase.storage
      .from('messages-attachments')
      .upload(path, decode(base64Data), { contentType: m.attachmentData.split(',')[0]?.match(/data:([^;]+)/)?.[1] ?? 'application/octet-stream' });
    if (uploadError) throw new Error('Failed to upload attachment');
    attachmentPath = path;
  }
  await supabase.from('admin_student_messages').insert({
    id: m.id, admin_id: m.adminId, student_id: m.studentId, teacher_id: m.teacherId,
    body: m.body, sent_at: m.sentAt,
    attachment_name: m.attachmentName ?? null, attachment_path: attachmentPath,
  });
}

export async function getAdminStudentMessageAttachment(msgId: string): Promise<string | null> {
  const { data: msg } = await supabase.from('admin_student_messages').select('attachment_path').eq('id', msgId).maybeSingle();
  if (!msg?.attachment_path) return null;
  const { data: blob, error } = await supabase.storage.from('messages-attachments').download(msg.attachment_path);
  if (error || !blob) return null;
  const buf = await blob.arrayBuffer();
  return `data:application/octet-stream;base64,${encode(buf)}`;
}
export async function updateAdminStudentMessage(id: string, body: string): Promise<void> {
  await supabase.from('admin_student_messages').update({ body, edited_at: Date.now() }).eq('id', id);
}
export async function deleteAdminStudentMessage(id: string): Promise<void> {
  await supabase.from('admin_student_messages').update({ deleted_for_everyone: true, body: '', attachment_name: null }).eq('id', id);
}
export async function deleteAdminStudentMessageForMe(id: string, role: 'admin' | 'student'): Promise<void> {
  const col = role === 'admin' ? 'deleted_for_admin' : 'deleted_for_student';
  await supabase.from('admin_student_messages').update({ [col]: true }).eq('id', id);
}
export async function deleteAllAdminStudentMessagesForMe(adminId: string, studentId: string, role: 'admin' | 'student'): Promise<void> {
  const col = role === 'admin' ? 'deleted_for_admin' : 'deleted_for_student';
  await supabase.from('admin_student_messages').update({ [col]: true }).eq('admin_id', adminId).eq('student_id', studentId);
}
export async function listAdminStudentMessages(adminId: string, studentId: string): Promise<AdminStudentMessage[]> {
  const { data, error } = await supabase
    .from('admin_student_messages')
    .select('*')
    .eq('admin_id', adminId)
    .eq('student_id', studentId)
    .order('sent_at', { ascending: true });
  if (error || !data) return [];
  return data.map((r: Record<string, unknown>) => ({
    id: r.id as string, adminId: r.admin_id as string, studentId: r.student_id as string,
    teacherId: (r.teacher_id as string) ?? '', body: r.body as string, sentAt: r.sent_at as number,
    attachmentName: (r.attachment_name as string | null) ?? null,
    attachmentPath: (r.attachment_path as string | null) ?? null,
    editedAt: (r.edited_at as number | null) ?? null,
    deletedForAdmin: (r.deleted_for_admin as boolean) ?? false,
    deletedForStudent: (r.deleted_for_student as boolean) ?? false,
    deletedForEveryone: (r.deleted_for_everyone as boolean) ?? false,
  }));
}
export async function listAdminStudentMessagesForStudent(studentId: string): Promise<AdminStudentMessage[]> {
  const { data, error } = await supabase
    .from('admin_student_messages')
    .select('*')
    .eq('student_id', studentId)
    .order('sent_at', { ascending: true });
  if (error || !data) return [];
  return data.map((r: Record<string, unknown>) => ({
    id: r.id as string, adminId: r.admin_id as string, studentId: r.student_id as string,
    teacherId: (r.teacher_id as string) ?? '', body: r.body as string, sentAt: r.sent_at as number,
    attachmentName: (r.attachment_name as string | null) ?? null,
    attachmentPath: (r.attachment_path as string | null) ?? null,
    editedAt: (r.edited_at as number | null) ?? null,
    deletedForAdmin: (r.deleted_for_admin as boolean) ?? false,
    deletedForStudent: (r.deleted_for_student as boolean) ?? false,
    deletedForEveryone: (r.deleted_for_everyone as boolean) ?? false,
  }));
}

// ─── Notes CRUD ───────────────────────────────────────────────────

export async function insertNote(n: Note): Promise<void> {
  let attachmentPath: string | null = null;
  if (n.attachmentData) {
    const path = `${n.id}/${n.attachmentName ?? 'file'}`;
    const base64Data = n.attachmentData.split(',')[1] ?? n.attachmentData;
    const { error: uploadError } = await supabase.storage
      .from('notes-attachments')
      .upload(path, decode(base64Data), { contentType: n.attachmentData.split(',')[0]?.match(/data:([^;]+)/)?.[1] ?? 'application/octet-stream' });
    if (uploadError) {
      console.error('Storage upload failed:', uploadError);
      throw new Error('Failed to upload attachment');
    }
    attachmentPath = path;
  }
  await supabase.from('notes').insert({
    id: n.id, teacher_id: n.teacherId, student_id: n.studentId,
    sender_role: n.senderRole, title: n.title, body: n.body ?? '', created_at: n.createdAt,
    attachment_name: n.attachmentName ?? null, attachment_data: null, attachment_path: attachmentPath,
  });
}
export async function deleteNote(id: string): Promise<void> {
  const { data: note } = await supabase.from('notes').select('attachment_path').eq('id', id).maybeSingle();
  if (note?.attachment_path) {
    await supabase.storage.from('notes-attachments').remove([note.attachment_path]);
  }
  await supabase.from('notes').delete().eq('id', id);
}

// ─── Assignment CRUD ─────────────────────────────────────────────

export async function assignQuiz(quizId: string, studentIds: string[], teacherId: string): Promise<void> {
  if (studentIds.length === 0) return;
  const rows = studentIds.map(sid => ({ quiz_id: quizId, student_id: sid, teacher_id: teacherId }));
  await supabase.from('quiz_assignments').upsert(rows, { onConflict: 'quiz_id,student_id' });
}
export async function unassignQuiz(quizId: string): Promise<void> {
  await supabase.from('quiz_assignments').delete().eq('quiz_id', quizId);
}
export async function assignTest(testId: string, studentIds: string[], teacherId: string): Promise<void> {
  if (studentIds.length === 0) return;
  const rows = studentIds.map(sid => ({ test_id: testId, student_id: sid, teacher_id: teacherId }));
  await supabase.from('test_assignments').upsert(rows, { onConflict: 'test_id,student_id' });
}
export async function unassignTest(testId: string): Promise<void> {
  await supabase.from('test_assignments').delete().eq('test_id', testId);
}

// ─── Avatar delete ────────────────────────────────────────────────

export async function removeTeacherAvatar(teacherId: string): Promise<void> {
  await supabase.from('teachers').update({ avatar_url: null }).eq('id', teacherId);
}
export async function removeStudentAvatar(studentId: string): Promise<void> {
  await supabase.from('students').update({ avatar_url: null }).eq('id', studentId);
}

// ─── Notifications ────────────────────────────────────────────────

export type NotificationType = 'message' | 'test' | 'quiz' | 'marks' | 'notes' | 'status' | 'attendance' | 'submission' | 'feedback';

export interface AppNotification {
  id: string;
  teacherId: string;
  recipientRole: 'teacher' | 'student' | 'admin';
  recipientId: string;
  actorRole: 'teacher' | 'student' | 'admin';
  actorId: string;
  actorName: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  read: boolean;
  createdAt: string;
}

const NOTIF_COLS = 'id,teacher_id,recipient_role,recipient_id,actor_role,actor_id,actor_name,type,title,body,read,created_at';

function mapNotification(r: Record<string, unknown>): AppNotification {
  return {
    id: r.id as string,
    teacherId: r.teacher_id as string,
    recipientRole: r.recipient_role as 'teacher' | 'student' | 'admin',
    recipientId: r.recipient_id as string,
    actorRole: r.actor_role as 'teacher' | 'student' | 'admin',
    actorId: r.actor_id as string,
    actorName: r.actor_name as string,
    type: r.type as NotificationType,
    title: r.title as string,
    body: (r.body as string | null) ?? null,
    read: (r.read as boolean) ?? false,
    createdAt: r.created_at as string,
  };
}

export async function createNotification(
  teacherId: string,
  recipientRole: 'teacher' | 'student' | 'admin',
  recipientId: string,
  actorRole: 'teacher' | 'student' | 'admin',
  actorId: string,
  actorName: string,
  type: NotificationType,
  title: string,
  body?: string,
): Promise<void> {
  // Deduplicate: if an unread notification with the same key fields
  // (teacher, recipient, type, actor) exists from the last 5 minutes,
  // update it instead of creating a duplicate row.
  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();

  const { data: existing } = await supabase
    .from('notifications')
    .select('id')
    .eq('teacher_id', teacherId)
    .eq('recipient_role', recipientRole)
    .eq('recipient_id', recipientId)
    .eq('type', type)
    .eq('actor_id', actorId)
    .eq('read', false)
    .gte('created_at', fiveMinAgo)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing) {
    await supabase.from('notifications').update({
      title,
      body: body ?? null,
      actor_name: actorName,
      created_at: new Date().toISOString(),
    }).eq('id', existing.id);
    return;
  }

  await supabase.from('notifications').insert({
    teacher_id: teacherId,
    recipient_role: recipientRole,
    recipient_id: recipientId,
    actor_role: actorRole,
    actor_id: actorId,
    actor_name: actorName,
    type,
    title,
    body: body ?? null,
  });
}

export async function listNotifications(
  recipientRole: 'teacher' | 'student' | 'admin',
  recipientId: string,
  teacherId: string,
  limit = 30,
): Promise<AppNotification[]> {
  let q = supabase
    .from('notifications')
    .select(NOTIF_COLS)
    .eq('recipient_role', recipientRole)
    .eq('recipient_id', recipientId);
  if (teacherId) q = q.eq('teacher_id', teacherId);
  const { data, error } = await q
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data.map(mapNotification);
}

export async function getUnreadNotificationCount(
  recipientRole: 'teacher' | 'student' | 'admin',
  recipientId: string,
  teacherId: string,
): Promise<number> {
  let q = supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_role', recipientRole)
    .eq('recipient_id', recipientId)
    .eq('read', false);
  if (teacherId) q = q.eq('teacher_id', teacherId);
  const { count, error } = await q;
  if (error || count == null) return 0;
  return count;
}

export async function markNotificationRead(id: string): Promise<void> {
  await supabase.from('notifications').update({ read: true }).eq('id', id);
}

export async function markAllNotificationsRead(
  recipientRole: 'teacher' | 'student' | 'admin',
  recipientId: string,
  teacherId: string,
): Promise<void> {
  let q = supabase
    .from('notifications')
    .update({ read: true })
    .eq('recipient_role', recipientRole)
    .eq('recipient_id', recipientId)
    .eq('read', false);
  if (teacherId) q = q.eq('teacher_id', teacherId);
  await q;
}

export async function deleteNotification(id: string): Promise<void> {
  await supabase.from('notifications').delete().eq('id', id);
}

export async function deleteAllNotifications(
  recipientRole: 'teacher' | 'student' | 'admin',
  recipientId: string,
  teacherId: string,
): Promise<void> {
  let q = supabase
    .from('notifications')
    .delete()
    .eq('recipient_role', recipientRole)
    .eq('recipient_id', recipientId);
  if (teacherId) q = q.eq('teacher_id', teacherId);
  await q;
}

// ─── Teacher Portal Requests ────────────────────────────────────

export interface TeacherPortalRequest {
  id: string;
  name: string;
  email: string;
  country: string;
  message: string | null;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
}

export async function submitTeacherPortalRequest(
  name: string,
  email: string,
  country: string,
  message?: string,
): Promise<boolean> {
  const { error } = await supabase.from('teacher_portal_requests').insert({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    country: country.trim(),
    message: message?.trim() || null,
    status: 'pending',
  });
  return !error;
}

export async function fetchTeacherPortalRequests(): Promise<TeacherPortalRequest[]> {
  const { data, error } = await supabase
    .from('teacher_portal_requests')
    .select('*')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data.map((r: any) => ({
    id: r.id as string,
    name: r.name as string,
    email: r.email as string,
    country: r.country as string,
    message: (r.message as string | null) ?? null,
    status: (r.status as 'pending' | 'approved' | 'rejected') ?? 'pending',
    createdAt: new Date(r.created_at as string).getTime(),
  }));
}

export async function updateTeacherPortalRequestStatus(
  id: string,
  status: 'approved' | 'rejected',
): Promise<void> {
  await supabase.from('teacher_portal_requests').update({ status }).eq('id', id);
}

export async function deleteTeacherPortalRequest(id: string): Promise<void> {
  await supabase.from('teacher_portal_requests').delete().eq('id', id);
}


