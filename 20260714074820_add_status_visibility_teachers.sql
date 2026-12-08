-- Add teacher visibility for student-posted statuses
CREATE TABLE IF NOT EXISTS status_visibility_teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status_id text NOT NULL,
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(status_id, teacher_id)
);

ALTER TABLE status_visibility_teachers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_status_vis_teachers" ON status_visibility_teachers FOR SELECT
  TO anon, authenticated USING (true);
CREATE POLICY "insert_status_vis_teachers" ON status_visibility_teachers FOR INSERT
  TO anon, authenticated WITH CHECK (true);
CREATE POLICY "update_status_vis_teachers" ON status_visibility_teachers FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_status_vis_teachers" ON status_visibility_teachers FOR DELETE
  TO anon, authenticated USING (true);
