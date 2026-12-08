/*
# ChemLab Portal — Multi-device sync via Supabase

## Purpose
Replaces localStorage-based storage with Supabase tables so that all data
(tests, submissions, quizzes, attempts, attendance, students) is shared
across every device. Also removes dummy seed data — the app starts empty.

## New Tables
1. `students` — registered students (name + roll number)
   - roll_number (text, primary key)
   - name (text, not null)

2. `tests` — test papers published by the teacher
   - id (text, primary key)
   - title, chapter_number, file_name, file_data (base64 data URL)
   - created_at (bigint, epoch ms), active (boolean)

3. `submissions` — student answer sheets + grading
   - id (text, primary key)
   - student_name, roll_number, test_id, test_title
   - file_name, file_data (base64 data URL)
   - submitted_at (bigint), status (text: pending|graded)
   - marks (int, nullable), feedback_file_name, feedback_file_data, feedback_note
   - graded_at (bigint, nullable)

4. `quizzes` — daily quizzes created by the teacher
   - id (text, primary key)
   - title, chapter_number, date (YYYY-MM-DD)
   - questions (jsonb array of {id, question, options:[{id,text}], correctOptionId})
   - created_at (bigint)

5. `attempts` — student quiz attempts
   - id (text, primary key)
   - quiz_id, roll_number, student_name
   - score (int), total (int), taken_at (bigint)

6. `attendance` — daily attendance records
   - id (text, primary key)
   - roll_number, student_name, date (YYYY-MM-DD)
   - status (text: present|absent), marked_at (bigint)

## Security
- Single-tenant app (no Supabase Auth sign-in — teacher uses a passcode, students use name+roll).
- RLS enabled on every table.
- Policies use `TO anon, authenticated` with `USING (true)` / `WITH CHECK (true)`
  because the data is intentionally shared across all portal users.
*/

-- Students
CREATE TABLE IF NOT EXISTS students (
  roll_number text PRIMARY KEY,
  name text NOT NULL
);
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_students" ON students;
CREATE POLICY "anon_select_students" ON students FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_students" ON students;
CREATE POLICY "anon_insert_students" ON students FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_students" ON students;
CREATE POLICY "anon_update_students" ON students FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_students" ON students;
CREATE POLICY "anon_delete_students" ON students FOR DELETE TO anon, authenticated USING (true);

-- Tests
CREATE TABLE IF NOT EXISTS tests (
  id text PRIMARY KEY,
  title text NOT NULL,
  chapter_number int NOT NULL,
  file_name text NOT NULL,
  file_data text NOT NULL,
  created_at bigint NOT NULL,
  active boolean NOT NULL DEFAULT true
);
ALTER TABLE tests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_tests" ON tests;
CREATE POLICY "anon_select_tests" ON tests FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_tests" ON tests;
CREATE POLICY "anon_insert_tests" ON tests FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_tests" ON tests;
CREATE POLICY "anon_update_tests" ON tests FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_tests" ON tests;
CREATE POLICY "anon_delete_tests" ON tests FOR DELETE TO anon, authenticated USING (true);

-- Submissions
CREATE TABLE IF NOT EXISTS submissions (
  id text PRIMARY KEY,
  student_name text NOT NULL,
  roll_number text NOT NULL,
  test_id text NOT NULL,
  test_title text NOT NULL,
  file_name text NOT NULL,
  file_data text NOT NULL,
  submitted_at bigint NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  marks int,
  feedback_file_name text,
  feedback_file_data text,
  feedback_note text,
  graded_at bigint
);
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_submissions" ON submissions;
CREATE POLICY "anon_select_submissions" ON submissions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_submissions" ON submissions;
CREATE POLICY "anon_insert_submissions" ON submissions FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_submissions" ON submissions;
CREATE POLICY "anon_update_submissions" ON submissions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_submissions" ON submissions;
CREATE POLICY "anon_delete_submissions" ON submissions FOR DELETE TO anon, authenticated USING (true);

-- Quizzes
CREATE TABLE IF NOT EXISTS quizzes (
  id text PRIMARY KEY,
  title text NOT NULL,
  chapter_number int NOT NULL,
  date text NOT NULL,
  questions jsonb NOT NULL,
  created_at bigint NOT NULL
);
ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_quizzes" ON quizzes;
CREATE POLICY "anon_select_quizzes" ON quizzes FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_quizzes" ON quizzes;
CREATE POLICY "anon_insert_quizzes" ON quizzes FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_quizzes" ON quizzes;
CREATE POLICY "anon_update_quizzes" ON quizzes FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_quizzes" ON quizzes;
CREATE POLICY "anon_delete_quizzes" ON quizzes FOR DELETE TO anon, authenticated USING (true);

-- Attempts
CREATE TABLE IF NOT EXISTS attempts (
  id text PRIMARY KEY,
  quiz_id text NOT NULL,
  roll_number text NOT NULL,
  student_name text NOT NULL,
  score int NOT NULL,
  total int NOT NULL,
  taken_at bigint NOT NULL
);
ALTER TABLE attempts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_attempts" ON attempts;
CREATE POLICY "anon_select_attempts" ON attempts FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_attempts" ON attempts;
CREATE POLICY "anon_insert_attempts" ON attempts FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_attempts" ON attempts;
CREATE POLICY "anon_update_attempts" ON attempts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_attempts" ON attempts;
CREATE POLICY "anon_delete_attempts" ON attempts FOR DELETE TO anon, authenticated USING (true);

-- Attendance
CREATE TABLE IF NOT EXISTS attendance (
  id text PRIMARY KEY,
  roll_number text NOT NULL,
  student_name text NOT NULL,
  date text NOT NULL,
  status text NOT NULL,
  marked_at bigint NOT NULL
);
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_select_attendance" ON attendance;
CREATE POLICY "anon_select_attendance" ON attendance FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_attendance" ON attendance;
CREATE POLICY "anon_insert_attendance" ON attendance FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_attendance" ON attendance;
CREATE POLICY "anon_update_attendance" ON attendance FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_attendance" ON attendance;
CREATE POLICY "anon_delete_attendance" ON attendance FOR DELETE TO anon, authenticated USING (true);
