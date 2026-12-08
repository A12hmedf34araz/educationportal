-- Storage policies for notes-attachments bucket
-- Allow authenticated users to upload, read, and delete note attachments
CREATE POLICY "note_attach_read" ON storage.objects FOR SELECT
  TO authenticated USING (bucket_id = 'notes-attachments');
CREATE POLICY "note_attach_write" ON storage.objects FOR INSERT
  TO authenticated WITH CHECK (bucket_id = 'notes-attachments');
CREATE POLICY "note_attach_update" ON storage.objects FOR UPDATE
  TO authenticated USING (bucket_id = 'notes-attachments') WITH CHECK (bucket_id = 'notes-attachments');
CREATE POLICY "note_attach_delete" ON storage.objects FOR DELETE
  TO authenticated USING (bucket_id = 'notes-attachments');

-- Allow anon to read note attachments (for students using anon key)
CREATE POLICY "note_attach_anon_read" ON storage.objects FOR SELECT
  TO anon USING (bucket_id = 'notes-attachments');
