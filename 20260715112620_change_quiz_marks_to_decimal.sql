ALTER TABLE quizzes ALTER COLUMN marks_per_question TYPE numeric(6,2) USING marks_per_question::numeric(6,2);
