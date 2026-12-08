-- Change chapter_number from integer to text to support multiple chapters (e.g. "1,2,3,4")
ALTER TABLE tests ALTER COLUMN chapter_number TYPE text USING chapter_number::text;
