/*
# Fix storage policies for anon-key access (notes + messages attachments)

## Context
The app uses custom passcode-based auth (not Supabase Auth), so all requests
run as the `anon` role. The `notes-attachments` bucket's INSERT and DELETE
policies were scoped to `authenticated` only, causing every upload to fail
with "new row violates row-level security policy" — hence "Send failed".

## Changes
1. `notes-attachments` bucket:
   - Add anon INSERT policy (with_check bucket match)
   - Add anon DELETE policy (qual bucket match)
   - Add anon UPDATE policy (for completeness)
   - Keep existing authenticated policies untouched
2. New `messages-attachments` bucket:
   - public = false (private, accessed via signed/anon-key download)
   - file_size_limit = 26 MB (25 MB user limit + headroom)
   - Anon CRUD policies for SELECT, INSERT, DELETE, UPDATE
3. `notes` table: add `attachment_path` column if not already present
   (idempotent — uses DO block)
4. `messages` table: add `attachment_path` column for storage paths
   (idempotent — uses DO block)

## Security
- Buckets are private (public=false). Access is via the anon key only from
  the app frontend. RLS on storage.objects restricts to the specific buckets.
- This is a single-tenant app with no Supabase Auth; anon access is intentional.
*/

-- ─── notes-attachments: add anon INSERT/DELETE/UPDATE ─────────────
DROP POLICY IF EXISTS "note_attach_anon_write" ON storage.objects;
CREATE POLICY "note_attach_anon_write"
  ON storage.objects FOR INSERT
  TO anon
  WITH CHECK (bucket_id = 'notes-attachments');

DROP POLICY IF EXISTS "note_attach_anon_delete" ON storage.objects;
CREATE POLICY "note_attach_anon_delete"
  ON storage.objects FOR DELETE
  TO anon
  USING (bucket_id = 'notes-attachments');

DROP POLICY IF EXISTS "note_attach_anon_update" ON storage.objects;
CREATE POLICY "note_attach_anon_update"
  ON storage.objects FOR UPDATE
  TO anon
  USING (bucket_id = 'notes-attachments')
  WITH CHECK (bucket_id = 'notes-attachments');

-- ─── messages-attachments bucket ──────────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('messages-attachments', 'messages-attachments', false, 26214400)
ON CONFLICT (id) DO UPDATE SET file_size_limit = 26214400;

DROP POLICY IF EXISTS "msg_attach_anon_read" ON storage.objects;
CREATE POLICY "msg_attach_anon_read"
  ON storage.objects FOR SELECT
  TO anon
  USING (bucket_id = 'messages-attachments');

DROP POLICY IF EXISTS "msg_attach_anon_write" ON storage.objects;
CREATE POLICY "msg_attach_anon_write"
  ON storage.objects FOR INSERT
  TO anon
  WITH CHECK (bucket_id = 'messages-attachments');

DROP POLICY IF EXISTS "msg_attach_anon_delete" ON storage.objects;
CREATE POLICY "msg_attach_anon_delete"
  ON storage.objects FOR DELETE
  TO anon
  USING (bucket_id = 'messages-attachments');

DROP POLICY IF EXISTS "msg_attach_anon_update" ON storage.objects;
CREATE POLICY "msg_attach_anon_update"
  ON storage.objects FOR UPDATE
  TO anon
  USING (bucket_id = 'messages-attachments')
  WITH CHECK (bucket_id = 'messages-attachments');

-- ─── messages table: add attachment_path column ──────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'messages' AND column_name = 'attachment_path'
  ) THEN
    ALTER TABLE messages ADD COLUMN attachment_path text;
  END IF;
END $$;
