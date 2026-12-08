/*
# Create notifications table

1. Purpose
   - When a teacher sends a message, uploads a test/quiz, shares notes, uploads marks,
     or posts a status, the student(s) get a notification.
   - When a student sends a message, shares notes, posts a status, marks attendance,
     or submits a test/quiz, the teacher gets a notification.
   - The bell icon in the dashboard shows a count of unread notifications.
   - A voice/sound notification is played when a new notification arrives.

2. New Table: notifications
   - id (uuid, primary key)
   - teacher_id (text, not null) — the teacher's class scope
   - recipient_role (text: 'teacher' | 'student') — who receives it
   - recipient_id (text, not null) — the user id of the recipient
   - actor_role (text: 'teacher' | 'student') — who performed the action
   - actor_id (text, not null) — the user id of the actor
   - actor_name (text, not null) — display name of the actor
   - type (text, not null) — 'message' | 'test' | 'quiz' | 'marks' | 'notes' | 'status' | 'attendance' | 'submission'
   - title (text, not null) — short title shown in the notification panel
   - body (text) — optional longer description
   - read (boolean, default false) — whether the recipient has read it
   - created_at (timestamptz, default now())

3. Indexes
   - (teacher_id, recipient_role, recipient_id, read) for efficient unread queries
   - (teacher_id, created_at) for chronological listing

4. Security
   - Enable RLS.
   - Allow anon + authenticated CRUD (the app uses custom login, not Supabase auth).
   - All rows are intentionally shared within the class scope.
*/

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id text NOT NULL,
  recipient_role text NOT NULL CHECK (recipient_role IN ('teacher', 'student')),
  recipient_id text NOT NULL,
  actor_role text NOT NULL CHECK (actor_role IN ('teacher', 'student')),
  actor_id text NOT NULL,
  actor_name text NOT NULL,
  type text NOT NULL CHECK (type IN ('message', 'test', 'quiz', 'marks', 'notes', 'status', 'attendance', 'submission')),
  title text NOT NULL,
  body text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_notifications" ON notifications;
CREATE POLICY "anon_select_notifications" ON notifications FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_notifications" ON notifications;
CREATE POLICY "anon_insert_notifications" ON notifications FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_notifications" ON notifications;
CREATE POLICY "anon_update_notifications" ON notifications FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_notifications" ON notifications;
CREATE POLICY "anon_delete_notifications" ON notifications FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_notifications_unread
  ON notifications (teacher_id, recipient_role, recipient_id, read);

CREATE INDEX IF NOT EXISTS idx_notifications_chrono
  ON notifications (teacher_id, created_at DESC);

-- Enable realtime for notifications
ALTER TABLE notifications REPLICA IDENTITY FULL;
