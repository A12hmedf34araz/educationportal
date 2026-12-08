/*
# Create Feedback Forms tables

1. New Tables
- `feedback_forms` — custom feedback forms created by teachers
  - id (uuid, pk), teacher_id (text), title (text), description (text),
    questions (jsonb — array of {id, text, type, options?}), created_at (timestamptz)
- `feedback_responses` — student submissions for a form
  - id (uuid, pk), form_id (uuid fk), student_id (text), student_name (text),
    roll_number (text), answers (jsonb), submitted_at (timestamptz)
2. Security
- Enable RLS on both tables.
- TO anon, authenticated CRUD (app uses anon key, no Supabase auth sign-in).
*/

CREATE TABLE IF NOT EXISTS feedback_forms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id text NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS feedback_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id uuid NOT NULL REFERENCES feedback_forms(id) ON DELETE CASCADE,
  student_id text NOT NULL,
  student_name text NOT NULL,
  roll_number text NOT NULL,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  submitted_at timestamptz DEFAULT now()
);

ALTER TABLE feedback_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback_responses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_feedback_forms" ON feedback_forms;
CREATE POLICY "anon_select_feedback_forms" ON feedback_forms FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_feedback_forms" ON feedback_forms;
CREATE POLICY "anon_insert_feedback_forms" ON feedback_forms FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_feedback_forms" ON feedback_forms;
CREATE POLICY "anon_update_feedback_forms" ON feedback_forms FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_feedback_forms" ON feedback_forms;
CREATE POLICY "anon_delete_feedback_forms" ON feedback_forms FOR DELETE
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_feedback_responses" ON feedback_responses;
CREATE POLICY "anon_select_feedback_responses" ON feedback_responses FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_feedback_responses" ON feedback_responses;
CREATE POLICY "anon_insert_feedback_responses" ON feedback_responses FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_feedback_responses" ON feedback_responses;
CREATE POLICY "anon_delete_feedback_responses" ON feedback_responses FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_feedback_forms_teacher ON feedback_forms(teacher_id);
CREATE INDEX IF NOT EXISTS idx_feedback_responses_form ON feedback_responses(form_id);
CREATE INDEX IF NOT EXISTS idx_feedback_responses_student ON feedback_responses(student_id);
