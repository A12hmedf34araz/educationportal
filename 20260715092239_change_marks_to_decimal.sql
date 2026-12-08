ALTER TABLE submissions ALTER COLUMN marks_obtained TYPE numeric(10,2) USING marks_obtained::numeric(10,2);
ALTER TABLE submissions ALTER COLUMN marks_total TYPE numeric(10,2) USING marks_total::numeric(10,2);
ALTER TABLE attempts ALTER COLUMN marks_obtained TYPE numeric(10,2) USING marks_obtained::numeric(10,2);
ALTER TABLE attempts ALTER COLUMN marks_total TYPE numeric(10,2) USING marks_total::numeric(10,2);
