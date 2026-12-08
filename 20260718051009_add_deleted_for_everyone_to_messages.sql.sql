/*
# Add deleted_for_everyone flag to messages

1. Modified Tables
- `messages`
  - New column `deleted_for_everyone` (boolean, default false).
  - When true, the message body is hidden from BOTH teacher and student,
    and the chat UI shows "You deleted this message" for the sender
    and "This message was deleted" for the receiver (WhatsApp-style).
2. Security
- No RLS policy changes. Existing policies already cover UPDATE on messages.
3. Important Notes
- This is a soft-delete flag; the row is NOT removed, so the message
  history and timestamps are preserved.
- The column is nullable-safe with a default of false so existing rows
  are unaffected.
*/

ALTER TABLE messages
  ADD COLUMN IF NOT EXISTS deleted_for_everyone boolean NOT NULL DEFAULT false;
