-- An import marks the typist's rounds deleted instead of deleting them, so a
-- backup imported by mistake loses no history for good. No read returns a
-- deleted round, and a round id is kept once among the live rounds only, so
-- the same backup can be imported again.
ALTER TABLE rounds ADD COLUMN deleted_at TIMESTAMPTZ;
DROP INDEX rounds_once;
CREATE UNIQUE INDEX rounds_once ON rounds (user_id, round_id) WHERE deleted_at IS NULL;
