-- 1. Add ranked_points and courtesy_points to league_players if they don't exist
-- (In case they weren't fully applied to DB yet)
ALTER TABLE league_players 
ADD COLUMN IF NOT EXISTS ranked_points INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS courtesy_points INT DEFAULT 100;

-- 2. Modify invitation_codes table to match the new system requirements
-- Assuming invitation_codes exists as per table.md
ALTER TABLE invitation_codes 
ADD COLUMN IF NOT EXISTS league_id UUID REFERENCES leagues(id) ON DELETE CASCADE;

-- Rename usage_limit to max_uses if it exists
DO $$
BEGIN
  IF EXISTS(SELECT *
    FROM information_schema.columns
    WHERE table_name='invitation_codes' and column_name='usage_limit')
  THEN
      ALTER TABLE invitation_codes RENAME COLUMN usage_limit TO max_uses;
  END IF;
END $$;

ALTER TABLE invitation_codes
ADD COLUMN IF NOT EXISTS expires_at TIMESTAMP;
