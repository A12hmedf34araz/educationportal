/*
# Zynox AI — chat history tables + teacher block toggle

1. New Tables
- `zynox_conversations`
  - id (uuid pk), user_role ('teacher'|'student'), user_id (text),
    teacher_id (uuid, for scoping), student_id (uuid nullable),
    title (text), created_at (timestamptz), updated_at (timestamptz)
- `zynox_messages`
  - id (uuid pk), conversation_id (uuid fk -> zynox_conversations ON DELETE CASCADE),
  - role ('user'|'assistant'), content (text),
  - attachment_name (text nullable), attachment_data (text nullable, data URL),
  - attachment_kind ('image'|'pdf'|null), created_at (timestamptz)

2. Modified Tables
- `teachers`
  - New column `zynox_blocked` (boolean, default false).
  - When true, students of that teacher cannot use Zynox AI.
  - Teachers themselves are NEVER blocked (only students can be blocked).

3. Security
- RLS enabled on both new tables.
- Policies: TO anon, authenticated USING (true) WITH CHECK (true)
  (single-tenant portal pattern, matches existing tables).
- No RLS policy changes on teachers table (existing FOR ALL covers UPDATE).

4. Important Notes
- Chat history is per-user (teacher or student) and scoped by teacher_id
  so each teacher's ecosystem is isolated.
- Attachment data is stored as a data URL string (base64) for simplicity
  and to match the existing messages/notes attachment pattern.
- The block toggle is per-teacher: blocking affects ALL that teacher's
  students. Teachers themselves always have full access.
*/

ALTER TABLE teachers
  ADD COLUMN IF NOT EXISTS zynox_blocked boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS zynox_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_role text NOT NULL,
  user_id text NOT NULL,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  student_id uuid,
  title text NOT NULL DEFAULT 'New chat',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE zynox_conversations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_all_zynox_conv" ON zynox_conversations;
CREATE POLICY "anon_all_zynox_conv" ON zynox_conversations
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS zynox_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES zynox_conversations(id) ON DELETE CASCADE,
  role text NOT NULL,
  content text NOT NULL,
  attachment_name text,
  attachment_data text,
  attachment_kind text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE zynox_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anon_all_zynox_msg" ON zynox_messages;
CREATE POLICY "anon_all_zynox_msg" ON zynox_messages
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_zynox_conv_user ON zynox_conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_zynox_conv_teacher ON zynox_conversations(teacher_id);
CREATE INDEX IF NOT EXISTS idx_zynox_msg_conv ON zynox_messages(conversation_id);
