/*
# ChemLab Portal — Store plaintext passwords for admin recovery

## Purpose
Admin needs to see the actual login passwords (not hashes) so teachers/students
can recover forgotten passwords. Add a `password_plain` column to both tables.

## Security note
This is a school portal with a single admin. Plaintext is stored alongside
the hash so the admin can view it. The hash is still used for login verification.
*/

ALTER TABLE teachers ADD COLUMN IF NOT EXISTS password_plain text;
ALTER TABLE students ADD COLUMN IF NOT EXISTS password_plain text;
