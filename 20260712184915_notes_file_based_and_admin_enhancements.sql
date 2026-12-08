/*
# ChemLab Portal — Notes rewrite (file-based) + Admin enhancements

## Purpose
1. Notes: remove body text, make it title + file attachment (PDF/Word/image).
   Add attachment_name + attachment_data columns to notes table.
   Make body nullable (keep for backwards compat but app won't use it).
2. Admin: needs to see teacher passwords and student passwords.
   Passwords are already stored as password_hash — admin will see the hash.
   No schema change needed for this (passwords are already in the tables).
*/

-- Add attachment columns to notes
ALTER TABLE notes ADD COLUMN IF NOT EXISTS attachment_name text;
ALTER TABLE notes ADD COLUMN IF NOT EXISTS attachment_data text;

-- Make body nullable (title + file is enough)
ALTER TABLE notes ALTER COLUMN body DROP NOT NULL;
ALTER TABLE notes ALTER COLUMN body SET DEFAULT '';
