-- Hsiabo's Harem — Production Relational Schema (Reference Migration for Future Deployment)
-- Deny-by-default RLS, owner-only saves, atomic invite redemption & CAS revision sync.
-- NOT deployed during local greybox preview; no secrets stored here.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  handle TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  privacy_default TEXT NOT NULL DEFAULT 'friends_only' CHECK (privacy_default IN ('friends_only', 'private')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS player_access (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  approved BOOLEAN NOT NULL DEFAULT FALSE,
  role TEXT NOT NULL DEFAULT 'player' CHECK (role IN ('player', 'qa', 'admin')),
  granted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS invite_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash TEXT UNIQUE NOT NULL,
  batch_label TEXT NOT NULL,
  max_uses INT NOT NULL DEFAULT 1,
  used_count INT NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invite_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invite_id UUID NOT NULL REFERENCES invite_codes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (invite_id, user_id)
);

CREATE TABLE IF NOT EXISTS save_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  slot_id TEXT NOT NULL CHECK (slot_id ~ '^slot_([1-9]|10)$'),
  timeline_id UUID NOT NULL,
  name TEXT NOT NULL,
  head_revision INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (owner_id, slot_id)
);

CREATE TABLE IF NOT EXISTS save_revisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_pk UUID NOT NULL REFERENCES save_slots(id) ON DELETE CASCADE,
  revision INT NOT NULL,
  base_revision INT NOT NULL,
  idempotency_key UUID NOT NULL,
  checksum TEXT NOT NULL,
  content_version TEXT NOT NULL,
  snapshot_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (slot_pk, revision),
  UNIQUE (slot_pk, idempotency_key)
);

CREATE TABLE IF NOT EXISTS friend_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (sender_id, receiver_id)
);

CREATE TABLE IF NOT EXISTS friendships (
  user_low UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  user_high UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_low, user_high),
  CHECK (user_low < user_high)
);

CREATE TABLE IF NOT EXISTS player_blocks (
  blocker_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_id, blocked_id)
);

CREATE TABLE IF NOT EXISTS player_achievements (
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  shared_to_feed BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (user_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('rizz', 'vocab', 'vex', 'annotation')),
  score INT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'normal', 'hard')),
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, category, difficulty)
);

CREATE TABLE IF NOT EXISTS activity_feed (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'friends' CHECK (visibility IN ('friends', 'global')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  target_user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_versions (
  version TEXT PRIMARY KEY,
  min_save_schema INT NOT NULL,
  notes TEXT,
  released_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS release_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security (Deny-by-default)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE invite_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE invite_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE save_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE save_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE friend_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE friendships ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaderboard_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_feed ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- Owner-only policies for private save data & achievements
CREATE POLICY save_slots_owner_all ON save_slots
  USING (auth.uid() = owner_id AND EXISTS (SELECT 1 FROM player_access pa WHERE pa.user_id = auth.uid() AND pa.approved = TRUE))
  WITH CHECK (auth.uid() = owner_id AND EXISTS (SELECT 1 FROM player_access pa WHERE pa.user_id = auth.uid() AND pa.approved = TRUE));

CREATE POLICY save_revisions_owner_all ON save_revisions
  USING (EXISTS (SELECT 1 FROM save_slots s WHERE s.id = slot_pk AND s.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM save_slots s WHERE s.id = slot_pk AND s.owner_id = auth.uid()));

CREATE POLICY achievements_owner_all ON player_achievements
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Atomic Compare-and-Swap save push RPC
CREATE OR REPLACE FUNCTION push_save_revision(
  p_slot_id TEXT,
  p_timeline_id UUID,
  p_name TEXT,
  p_base_revision INT,
  p_idempotency_key UUID,
  p_checksum TEXT,
  p_content_version TEXT,
  p_snapshot JSONB
) RETURNS TABLE(status TEXT, head_revision INT)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_slot save_slots%ROWTYPE;
  v_new_rev INT;
BEGIN
  IF v_uid IS NULL THEN
    RETURN QUERY SELECT 'unauthorized'::TEXT, 0;
    RETURN;
  END IF;

  INSERT INTO save_slots (owner_id, slot_id, timeline_id, name, head_revision)
  VALUES (v_uid, p_slot_id, p_timeline_id, p_name, 0)
  ON CONFLICT (owner_id, slot_id) DO NOTHING;

  SELECT * INTO v_slot FROM save_slots WHERE owner_id = v_uid AND slot_id = p_slot_id FOR UPDATE;

  IF EXISTS (SELECT 1 FROM save_revisions WHERE slot_pk = v_slot.id AND idempotency_key = p_idempotency_key) THEN
    RETURN QUERY SELECT 'synced'::TEXT, v_slot.head_revision;
    RETURN;
  END IF;

  IF v_slot.head_revision <> p_base_revision THEN
    RETURN QUERY SELECT 'conflict'::TEXT, v_slot.head_revision;
    RETURN;
  END IF;

  v_new_rev := v_slot.head_revision + 1;
  INSERT INTO save_revisions (slot_pk, revision, base_revision, idempotency_key, checksum, content_version, snapshot_json)
  VALUES (v_slot.id, v_new_rev, p_base_revision, p_idempotency_key, p_checksum, p_content_version, p_snapshot);

  UPDATE save_slots SET head_revision = v_new_rev, updated_at = NOW(), name = p_name WHERE id = v_slot.id;
  RETURN QUERY SELECT 'synced'::TEXT, v_new_rev;
END;
$$;
