-- Add secure_code and password_plain to teachers table
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS secure_code text;
ALTER TABLE teachers ADD COLUMN IF NOT EXISTS password_plain text;

-- Add secure_code and password_plain to admins table
ALTER TABLE admins ADD COLUMN IF NOT EXISTS secure_code text;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS password_plain text;

-- Generate a secure code for the existing admin if missing
UPDATE admins SET secure_code = 'ADM-' || UPPER(SUBSTRING(MD5(RANDOM()::text || id::text) FROM 1 FOR 8)) WHERE secure_code IS NULL;
UPDATE admins SET password_plain = 'admin123' WHERE password_plain IS NULL AND password_hash = 'h8124il_26';

-- Generate secure codes for existing teachers if missing
UPDATE teachers SET secure_code = 'TCH-' || UPPER(SUBSTRING(MD5(RANDOM()::text || id::text) FROM 1 FOR 8)) WHERE secure_code IS NULL;
