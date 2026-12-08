/*
# Add target student selection to feedback forms

1. Changes
- Add `target_student_ids` (text[]) column to `feedback_forms`.
  - NULL or empty array = visible to ALL students of that teacher (default, backwards-compatible).
  - Non-empty array = visible ONLY to those specific students.
- Add a GIN index on the array for fast membership lookups.
2. Security
- No RLS policy changes; existing anon/authenticated CRUD policies still apply.
3. Notes
- Existing rows get NULL (treated as "all students"), so nothing breaks.
*/

ALTER TABLE feedback_forms
  ADD COLUMN IF NOT EXISTS target_student_ids text[];

CREATE INDEX IF NOT EXISTS idx_feedback_forms_target_students
  ON feedback_forms USING GIN (target_student_ids);
