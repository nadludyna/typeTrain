-- The accuracy a typist picked for a mastered letter, in %; 0 is the usual one.
ALTER TABLE progress ADD COLUMN mastery INTEGER NOT NULL DEFAULT 0;
