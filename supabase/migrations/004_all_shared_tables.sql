-- Migration 004: Move all data to Supabase
-- Patterns of Play, Team Setup, Challenges, Game Day, Approvals

-- Patterns of Play
CREATE TABLE IF NOT EXISTS patterns (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  pattern_type TEXT NOT NULL CHECK (pattern_type IN ('offensive', 'defensive', 'transition', 'set-piece')),
  instructions TEXT DEFAULT '',
  frames JSONB NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'draft',
  vote_deadline TIMESTAMPTZ,
  created_by TEXT,
  created_by_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pattern_votes (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  pattern_id UUID REFERENCES patterns(id) ON DELETE CASCADE NOT NULL,
  user_id TEXT NOT NULL,
  vote TEXT NOT NULL CHECK (vote IN ('approve', 'reject', 'suggest_changes')),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(pattern_id, user_id)
);

-- Team Players
CREATE TABLE IF NOT EXISTS team_players (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  position1 TEXT DEFAULT '',
  position2 TEXT DEFAULT '',
  position3 TEXT DEFAULT '',
  is_registered BOOLEAN DEFAULT FALSE,
  user_id TEXT,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Formation Scenarios
CREATE TABLE IF NOT EXISTS formation_scenarios (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('defensive', 'offensive')),
  description TEXT DEFAULT '',
  player_positions JSONB NOT NULL DEFAULT '{}',
  created_by TEXT,
  created_by_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Training Challenges
CREATE TABLE IF NOT EXISTS challenges (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  target_group TEXT DEFAULT 'all',
  target_positions JSONB DEFAULT '[]',
  target_player_ids JSONB DEFAULT '[]',
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  created_by TEXT,
  created_by_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS training_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  player_id TEXT NOT NULL,
  player_name TEXT NOT NULL,
  challenge_id TEXT,
  activity TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  notes TEXT,
  date TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Game Day
CREATE TABLE IF NOT EXISTS games (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  date TEXT NOT NULL,
  opponent TEXT NOT NULL,
  venue TEXT DEFAULT '',
  warm_ups JSONB NOT NULL DEFAULT '[]',
  result TEXT,
  notes TEXT,
  created_by_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Content Approvals
CREATE TABLE IF NOT EXISTS approvals (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  content_type TEXT NOT NULL,
  content_id TEXT NOT NULL,
  content_title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  proposed_by TEXT,
  proposed_by_name TEXT,
  proposed_at TIMESTAMPTZ,
  deadline TIMESTAMPTZ,
  approved_by JSONB DEFAULT '[]',
  rejected_by JSONB DEFAULT '[]',
  edit_summary TEXT,
  history JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(content_type, content_id)
);

-- Enable RLS on all tables
ALTER TABLE patterns ENABLE ROW LEVEL SECURITY;
ALTER TABLE pattern_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE formation_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE approvals ENABLE ROW LEVEL SECURITY;

-- Grant access
GRANT ALL ON patterns TO authenticated;
GRANT ALL ON pattern_votes TO authenticated;
GRANT ALL ON team_players TO authenticated;
GRANT ALL ON formation_scenarios TO authenticated;
GRANT ALL ON challenges TO authenticated;
GRANT ALL ON training_logs TO authenticated;
GRANT ALL ON games TO authenticated;
GRANT ALL ON approvals TO authenticated;

-- Simple policies: authenticated can read all, coaches can write
-- Patterns
CREATE POLICY "read_patterns" ON patterns FOR SELECT TO authenticated USING (true);
CREATE POLICY "write_patterns" ON patterns FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_patterns" ON patterns FOR UPDATE TO authenticated USING (true);
CREATE POLICY "delete_patterns" ON patterns FOR DELETE TO authenticated USING (is_coach(auth.uid()));

-- Pattern votes
CREATE POLICY "read_votes" ON pattern_votes FOR SELECT TO authenticated USING (true);
CREATE POLICY "write_votes" ON pattern_votes FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_votes" ON pattern_votes FOR UPDATE TO authenticated USING (true);
CREATE POLICY "delete_votes" ON pattern_votes FOR DELETE TO authenticated USING (true);

-- Team players
CREATE POLICY "read_players" ON team_players FOR SELECT TO authenticated USING (true);
CREATE POLICY "write_players" ON team_players FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_players" ON team_players FOR UPDATE TO authenticated USING (true);
CREATE POLICY "delete_players" ON team_players FOR DELETE TO authenticated USING (is_coach(auth.uid()));

-- Formation scenarios
CREATE POLICY "read_scenarios" ON formation_scenarios FOR SELECT TO authenticated USING (true);
CREATE POLICY "write_scenarios" ON formation_scenarios FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_scenarios" ON formation_scenarios FOR UPDATE TO authenticated USING (true);
CREATE POLICY "delete_scenarios" ON formation_scenarios FOR DELETE TO authenticated USING (is_coach(auth.uid()));

-- Challenges
CREATE POLICY "read_challenges" ON challenges FOR SELECT TO authenticated USING (true);
CREATE POLICY "write_challenges" ON challenges FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_challenges" ON challenges FOR UPDATE TO authenticated USING (true);
CREATE POLICY "delete_challenges" ON challenges FOR DELETE TO authenticated USING (is_coach(auth.uid()));

-- Training logs
CREATE POLICY "read_logs" ON training_logs FOR SELECT TO authenticated USING (true);
CREATE POLICY "write_logs" ON training_logs FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "delete_logs" ON training_logs FOR DELETE TO authenticated USING (true);

-- Games
CREATE POLICY "read_games" ON games FOR SELECT TO authenticated USING (true);
CREATE POLICY "write_games" ON games FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_games" ON games FOR UPDATE TO authenticated USING (true);
CREATE POLICY "delete_games" ON games FOR DELETE TO authenticated USING (is_coach(auth.uid()));

-- Approvals
CREATE POLICY "read_approvals" ON approvals FOR SELECT TO authenticated USING (true);
CREATE POLICY "write_approvals" ON approvals FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_approvals" ON approvals FOR UPDATE TO authenticated USING (true);
CREATE POLICY "delete_approvals" ON approvals FOR DELETE TO authenticated USING (is_coach(auth.uid()));
