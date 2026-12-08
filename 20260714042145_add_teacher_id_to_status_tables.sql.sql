/*
# Add teacher_id to status_views and status_visibility

## 1. Modified Tables
- `status_views`: Added `teacher_id` (uuid, FK → teachers) — the teacher whose status was viewed,
  for efficient filtering in loadDB by teacher scope.
- `status_visibility`: Added `teacher_id` (uuid, FK → teachers) — the teacher who owns the status,
  for efficient filtering in loadDB by teacher scope.

## 2. Security
- No RLS policy changes (existing anon+authenticated full CRUD remains).

## 3. Notes
- Both columns are nullable initially to avoid breaking existing rows.
- New inserts will always set teacher_id.
- Indexed for query performance.
*/

ALTER TABLE status_views ADD COLUMN IF NOT EXISTS teacher_id uuid REFERENCES teachers(id) ON DELETE CASCADE;
ALTER TABLE status_visibility ADD COLUMN IF NOT EXISTS teacher_id uuid REFERENCES teachers(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_status_views_teacher_id ON status_views(teacher_id);
CREATE INDEX IF NOT EXISTS idx_status_visibility_teacher_id ON status_visibility(teacher_id);
