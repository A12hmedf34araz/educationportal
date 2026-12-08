/*
# Fix attempts table: add marks columns + unique constraint
## Purpose
1. Add marks_obtained, marks_total columns so teacher sees marks
2. Add unique constraint on (quiz_id, student_id) so student can only attempt once
*/

ALTER TABLE attempts ADD COLUMN IF NOT EXISTS marks_obtained int DEFAULT 0;
ALTER TABLE attempts ADD COLUMN IF NOT EXISTS marks_total int DEFAULT 0;

-- Remove duplicate attempts before adding constraint (keep earliest)
DELETE FROM attempts a USING attempts b
WHERE a.quiz_id = b.quiz_id AND a.student_id = b.student_id AND a.id > b.id;

ALTER TABLE attempts
  DROP CONSTRAINT IF EXISTS one_attempt_per_student;
ALTER TABLE attempts
  ADD CONSTRAINT one_attempt_per_student UNIQUE (quiz_id, student_id);
