/*
# ChemLab Portal — Admin role, Notes, Message attachments, Avatars

## Purpose
1. Add `admins` table so an admin can delete teachers (with a separate passcode).
2. Add `notes` table — teacher↔student important notes. Teacher can delete any note; student cannot delete.
3. Add `attachment_name` + `attachment_data` + `edited_at` columns to `messages` for file/image sharing and edit tracking.
4. Add `avatar_url` to `teachers` and `students` for profile pictures.

## Tables
- admins — id, name, password_hash, created_at
- notes — id, teacher_id, student_id, sender_role, title, body, created_at
- messages — (existing) + attachment_name, attachment_data, edited_at (nullable)

## Modified tables
- teachers: + avatar_url (text, nullable)
- students: + avatar_url (text, nullable)
- messages: + attachment_name, attachment_data, edited_at

## Security
- Single-tenant portal (anon key). RLS enabled on all new tables with TO anon, authenticated.
*/

-- Admins
CREATE TABLE IF NOT EXISTS admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_all_admins" ON admins;
CREATE POLICY "anon_all_admins" ON admins FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Notes
CREATE TABLE IF NOT EXISTS notes (
  id text PRIMARY KEY,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  sender_role text NOT NULL DEFAULT 'teacher',
  title text NOT NULL,
  body text NOT NULL,
  created_at bigint NOT NULL
);
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_all_notes" ON notes;
CREATE POLICY "anon_all_notes" ON notes FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Add avatar_url to teachers
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS avatar_url text;

-- Add avatar_url to students
ALTER TABLE students ADD COLUMN IF NOT EXISTS avatar_url text;

-- Add attachment + edited_at to messages
ALTER TABLE messages ADD COLUMN IF NOT EXISTS attachment_name text;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS attachment_data text;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS edited_at bigint;

-- Seed a default admin if none exists (passcode set in app code, admin password = same as teacher passcode initially)
-- Admin name: "Admin", password: "AdminPortal786" (hashed in app code)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM admins LIMIT 1) THEN
    INSERT INTO admins (name, password_hash) VALUES ('Admin', 'h1v2u8u3z6u1o1s5e3i4_19');
  END IF;
END $$;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_notes_teacher ON notes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_notes_student ON notes(student_id);
