CREATE UNIQUE INDEX IF NOT EXISTS uniq_attendance_student_date ON attendance(student_id, date);
