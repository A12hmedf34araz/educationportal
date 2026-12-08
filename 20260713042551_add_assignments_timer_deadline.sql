/*
# ChemLab Portal — Quiz/Test assignments, timer, deadline, marks per question

## Purpose
1. Teacher can assign quizzes/tests to specific students (not all).
2. Quiz: marks per question (teacher sets), duration timer, deadline.
3. Test: deadline (after which student can't submit).
4. Quiz attempts store marks (not just correct count) so teacher sees them.

## Tables
- quiz_assignments: quiz_id, student_id, teacher_id
- test_assignments: test_id, student_id, teacher_id

## Modified tables
- quizzes: + marks_per_question (int, default 1), duration_minutes (int, nullable), deadline (bigint, nullable epoch ms)
- tests: + deadline (bigint, nullable epoch ms)
*/

-- Quiz assignments
CREATE TABLE IF NOT EXISTS quiz_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id text NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(quiz_id, student_id)
);
ALTER TABLE quiz_assignments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_all_quiz_assignments" ON quiz_assignments;
CREATE POLICY "anon_all_quiz_assignments" ON quiz_assignments FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Test assignments
CREATE TABLE IF NOT EXISTS test_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id text NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(test_id, student_id)
);
ALTER TABLE test_assignments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_all_test_assignments" ON test_assignments;
CREATE POLICY "anon_all_test_assignments" ON test_assignments FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Add columns to quizzes
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS marks_per_question int NOT NULL DEFAULT 1;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS duration_minutes int;
ALTER TABLE quizzes ADD COLUMN IF NOT EXISTS deadline bigint;

-- Add deadline to tests
ALTER TABLE tests ADD COLUMN IF NOT EXISTS deadline bigint;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_quiz_assignments_quiz ON quiz_assignments(quiz_id);
CREATE INDEX IF NOT EXISTS idx_quiz_assignments_student ON quiz_assignments(student_id);
CREATE INDEX IF NOT EXISTS idx_test_assignments_test ON test_assignments(test_id);
CREATE INDEX IF NOT EXISTS idx_test_assignments_student ON test_assignments(student_id);
