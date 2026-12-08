-- Add gmail column to admins table
ALTER TABLE admins ADD COLUMN IF NOT EXISTS gmail text DEFAULT '';

-- Add image support to announcements table
ALTER TABLE announcements ADD COLUMN IF NOT EXISTS image_url text DEFAULT '';
ALTER TABLE announcements ADD COLUMN IF NOT EXISTS image_data text DEFAULT '';
