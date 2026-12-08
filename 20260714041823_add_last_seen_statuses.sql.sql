/*
# Add last_seen, statuses, status_views, status_visibility

## 1. Modified Tables
- `teachers`: Added `last_seen` (bigint, nullable) — epoch ms of last portal visit.
- `students`: Added `last_seen` (bigint, nullable) — epoch ms of last portal visit.
  Both are updated by the frontend whenever the user enters their portal.
  Used to show "online" (if within 60s) or "last seen <date>" in the messages header.

## 2. New Tables

### statuses
- `id` (text, primary key) — client-generated unique ID
- `teacher_id` (uuid, FK → teachers) — the teacher this status belongs to (for filtering)
- `owner_type` (text) — 'teacher' or 'student'
- `owner_id` (uuid) — the ID of the teacher or student who posted the status
- `owner_name` (text) — cached name for display
- `owner_avatar_url` (text, nullable) — cached avatar URL for display
- `content_type` (text) — 'image' or 'video'
- `content_data` (text) — data URL of the media
- `caption` (text, nullable) — optional text caption
- `created_at` (bigint) — epoch ms; used for 24h auto-expiry
- RLS: anon + authenticated full CRUD (single-tenant app, no auth)

### status_views
- `id` (text, primary key) — client-generated unique ID
- `status_id` (text, FK → statuses ON DELETE CASCADE) — which status was viewed
- `viewer_type` (text) — 'teacher' or 'student'
- `viewer_id` (uuid) — who viewed it
- `viewer_name` (text) — cached name
- `viewer_avatar_url` (text, nullable) — cached avatar
- `viewer_roll_number` (text, nullable) — for students
- `viewed_at` (bigint) — epoch ms
- Unique constraint on (status_id, viewer_id) to prevent duplicate view records
- RLS: anon + authenticated full CRUD

### status_visibility
- `id` (uuid, primary key, default gen_random_uuid())
- `status_id` (text, FK → statuses ON DELETE CASCADE) — which status
- `student_id` (uuid, FK → students ON DELETE CASCADE) — which student can see a teacher's status
- `created_at` (timestamptz, default now())
- Unique constraint on (status_id, student_id)
- RLS: anon + authenticated full CRUD
  Teacher statuses are only visible to students listed in this table.
  Student statuses are visible to their teacher automatically (no visibility row needed).

## 3. Security
- RLS enabled on all new tables with anon+authenticated full CRUD (single-tenant app).
- No destructive changes to existing tables (only ADD COLUMN).

## 4. Notes
- Statuses auto-expire after 24 hours — the frontend filters out statuses older than 24h.
- The `answers` column on `attempts` (added in a prior migration) stores student responses
  so teachers can review the full quiz with correct/wrong answers highlighted.
- `chapter_number` on `quizzes` was changed to text in a prior migration, allowing
  comma-separated values like "1,2,3,4".
*/

-- Add last_seen columns
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS last_seen bigint;
ALTER TABLE students ADD COLUMN IF NOT EXISTS last_seen bigint;

-- Create statuses table
CREATE TABLE IF NOT EXISTS statuses (
  id text PRIMARY KEY,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  owner_type text NOT NULL,
  owner_id uuid NOT NULL,
  owner_name text NOT NULL,
  owner_avatar_url text,
  content_type text NOT NULL,
  content_data text NOT NULL,
  caption text,
  created_at bigint NOT NULL
);
ALTER TABLE statuses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_all_statuses" ON statuses;
CREATE POLICY "anon_all_statuses" ON statuses FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- Create status_views table
CREATE TABLE IF NOT EXISTS status_views (
  id text PRIMARY KEY,
  status_id text NOT NULL REFERENCES statuses(id) ON DELETE CASCADE,
  viewer_type text NOT NULL,
  viewer_id uuid NOT NULL,
  viewer_name text NOT NULL,
  viewer_avatar_url text,
  viewer_roll_number text,
  viewed_at bigint NOT NULL,
  UNIQUE (status_id, viewer_id)
);
ALTER TABLE status_views ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_all_status_views" ON status_views;
CREATE POLICY "anon_all_status_views" ON status_views FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- Create status_visibility table
CREATE TABLE IF NOT EXISTS status_visibility (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status_id text NOT NULL REFERENCES statuses(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE (status_id, student_id)
);
ALTER TABLE status_visibility ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_all_status_visibility" ON status_visibility;
CREATE POLICY "anon_all_status_visibility" ON status_visibility FOR ALL
  TO anon, authenticated USING (true) WITH CHECK (true);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_statuses_teacher_id ON statuses(teacher_id);
CREATE INDEX IF NOT EXISTS idx_statuses_owner ON statuses(owner_type, owner_id);
CREATE INDEX IF NOT EXISTS idx_status_views_status_id ON status_views(status_id);
CREATE INDEX IF NOT EXISTS idx_status_visibility_status_id ON status_visibility(status_id);
CREATE INDEX IF NOT EXISTS idx_status_visibility_student_id ON status_visibility(student_id);
