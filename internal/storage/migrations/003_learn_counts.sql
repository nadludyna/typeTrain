-- How many times a typist opened every letter of Learn, and started it over.
-- Starting Learn over keeps both.
ALTER TABLE progress ADD COLUMN finished INTEGER NOT NULL DEFAULT 0;
ALTER TABLE progress ADD COLUMN restarts INTEGER NOT NULL DEFAULT 0;
