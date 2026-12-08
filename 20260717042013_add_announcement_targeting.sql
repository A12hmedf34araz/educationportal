ALTER TABLE announcements
  ADD COLUMN IF NOT EXISTS target_audience text NOT NULL DEFAULT 'all',
  ADD COLUMN IF NOT EXISTS target_user_ids text[] NOT NULL DEFAULT '{}';

ALTER TABLE announcements
  ADD CONSTRAINT announcements_target_audience_chk
  CHECK (target_audience IN ('all', 'teachers', 'students', 'specific'));
