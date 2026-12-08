-- Drop the old check constraint and add a new one that includes 'announcement'
ALTER TABLE announcements DROP CONSTRAINT announcements_type_check;
ALTER TABLE announcements ADD CONSTRAINT announcements_type_check
  CHECK (type = ANY (ARRAY['joke'::text, 'easter_egg'::text, 'announcement'::text]));
