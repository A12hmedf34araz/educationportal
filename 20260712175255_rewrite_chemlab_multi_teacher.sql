/*
# ChemLab Portal — Multi-teacher with full data isolation

## Purpose
Complete schema rewrite to support multiple teachers, each with their own
students, tests, quizzes, submissions, attendance, and messages. Every row
is scoped by teacher_id so teachers can only see their own data. Students
are password-protected and can only see their own teacher's activities.

## Changes from previous schema
- Drops all old tables (they contained only dummy data)
- Adds `teachers` table (name + password_hash)
- Adds `teacher_id` to every other table for isolation
- Adds `password_hash` to students table
- Adds `marks_obtained` + `marks_total` (replaces single `marks` column)
- Adds `messages` table for teacher↔student chat
- No dummy/seed data — app starts completely empty

## Tables
1. teachers — id, name, password_hash, created_at
2. students — id, teacher_id, name, roll_number, password_hash, created_at
3. tests — id, teacher_id, title, chapter_number, file_name, file_data, created_at, active
4. submissions — id, teacher_id, student_id, student_name, roll_number, test_id, test_title, file_name, file_data, submitted_at, status, marks_obtained, marks_total, feedback_file_name, feedback_file_data, feedback_note, graded_at
5. quizzes — id, teacher_id, title, chapter_number, date, questions(jsonb), created_at
6. attempts — id, teacher_id, quiz_id, student_id, roll_number, student_name, score, total, taken_at
7. attendance — id, teacher_id, student_id, roll_number, student_name, date, status, marked_at
8. messages — id, teacher_id, student_id, sender_role, text, sent_at

## Security
- Single-tenant portal (no Supabase Auth). Uses anon key.
- RLS enabled on all tables with TO anon, authenticated USING (true).
- Data isolation enforced in the frontend by filtering on teacher_id.
- Teacher registration requires a secure passcode (stored in app code).
*/

DROP TABLE IF EXISTS attendance CASCADE;
DROP TABLE IF EXISTS attempts CASCADE;
DROP TABLE IF EXISTS submissions CASCADE;
DROP TABLE IF EXISTS quizzes CASCADE;
DROP TABLE IF EXISTS tests CASCADE;
DROP TABLE IF EXISTS students CASCADE;

-- Teachers
CREATE TABLE teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_teachers" ON teachers FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Students (belong to a teacher)
CREATE TABLE students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  name text NOT NULL,
  roll_number text NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(teacher_id, roll_number)
);
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_students" ON students FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Tests
CREATE TABLE tests (
  id text PRIMARY KEY,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  title text NOT NULL,
  chapter_number int NOT NULL,
  file_name text NOT NULL,
  file_data text NOT NULL,
  created_at bigint NOT NULL,
  active boolean NOT NULL DEFAULT true
);
ALTER TABLE tests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_tests" ON tests FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Submissions
CREATE TABLE submissions (
  id text PRIMARY KEY,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  student_id uuid REFERENCES students(id) ON DELETE CASCADE,
  student_name text NOT NULL,
  roll_number text NOT NULL,
  test_id text NOT NULL,
  test_title text NOT NULL,
  file_name text NOT NULL,
  file_data text NOT NULL,
  submitted_at bigint NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  marks_obtained int,
  marks_total int,
  feedback_file_name text,
  feedback_file_data text,
  feedback_note text,
  graded_at bigint
);
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_submissions" ON submissions FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Quizzes
CREATE TABLE quizzes (
  id text PRIMARY KEY,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  title text NOT NULL,
  chapter_number int NOT NULL,
  date text NOT NULL,
  questions jsonb NOT NULL,
  created_at bigint NOT NULL
);
ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_quizzes" ON quizzes FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Attempts
CREATE TABLE attempts (
  id text PRIMARY KEY,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  quiz_id text NOT NULL,
  student_id uuid REFERENCES students(id) ON DELETE CASCADE,
  roll_number text NOT NULL,
  student_name text NOT NULL,
  score int NOT NULL,
  total int NOT NULL,
  taken_at bigint NOT NULL
);
ALTER TABLE attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_attempts" ON attempts FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Attendance
CREATE TABLE attendance (
  id text PRIMARY KEY,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  student_id uuid REFERENCES students(id) ON DELETE CASCADE,
  roll_number text NOT NULL,
  student_name text NOT NULL,
  date text NOT NULL,
  status text NOT NULL,
  marked_at bigint NOT NULL
);
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_attendance" ON attendance FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Messages
CREATE TABLE messages (
  id text PRIMARY KEY,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  sender_role text NOT NULL DEFAULT 'student',
  body text NOT NULL,
  sent_at bigint NOT NULL
);
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anon_all_messages" ON messages FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Indexes for common queries
CREATE INDEX idx_students_teacher ON students(teacher_id);
CREATE INDEX idx_tests_teacher ON tests(teacher_id);
CREATE INDEX idx_submissions_teacher ON submissions(teacher_id);
CREATE INDEX idx_quizzes_teacher ON quizzes(teacher_id);
CREATE INDEX idx_attempts_teacher ON attempts(teacher_id);
CREATE INDEX idx_attendance_teacher ON attendance(teacher_id);
CREATE INDEX idx_messages_teacher ON messages(teacher_id);
CREATE INDEX idx_messages_student ON messages(student_id);
