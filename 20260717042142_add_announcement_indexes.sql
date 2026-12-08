CREATE INDEX IF NOT EXISTS idx_announcements_type_created ON announcements (type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_target_audience ON announcements (target_audience);
