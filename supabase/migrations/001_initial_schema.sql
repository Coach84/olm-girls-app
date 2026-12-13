-- OLM Girls App - Database Schema
-- Run this in Supabase SQL Editor to set up the database

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table (extends Supabase Auth)
CREATE TABLE profiles (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('coach', 'player', 'parent')),
  approved BOOLEAN DEFAULT FALSE,
  parent_id UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Drills table
CREATE TABLE drills (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'other',
  duration_minutes INTEGER NOT NULL DEFAULT 15,
  min_players INTEGER NOT NULL DEFAULT 2,
  max_players INTEGER NOT NULL DEFAULT 12,
  setup TEXT NOT NULL DEFAULT '',
  coaching_points JSONB NOT NULL DEFAULT '[]',
  progressions JSONB NOT NULL DEFAULT '[]',
  equipment JSONB NOT NULL DEFAULT '[]',
  pitch_elements JSONB NOT NULL DEFAULT '[]',
  pitch_width_m INTEGER,
  pitch_height_m INTEGER,
  tags JSONB NOT NULL DEFAULT '[]',
  created_by UUID REFERENCES profiles(id) NOT NULL,
  created_by_name TEXT,
  ai_generated BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Training sessions table
CREATE TABLE training_sessions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  theme TEXT NOT NULL DEFAULT '',
  date DATE,
  day_type TEXT CHECK (day_type IN ('monday', 'thursday', 'other')),
  total_duration_minutes INTEGER NOT NULL DEFAULT 90,
  tldr TEXT,
  notes TEXT,
  created_by UUID REFERENCES profiles(id) NOT NULL,
  created_by_name TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'completed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Session drills (junction table)
CREATE TABLE session_drills (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  session_id UUID REFERENCES training_sessions(id) ON DELETE CASCADE NOT NULL,
  drill_id UUID REFERENCES drills(id) ON DELETE CASCADE NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  duration_override INTEGER,
  coach_lead UUID REFERENCES profiles(id),
  coach_lead_name TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Feedback table
CREATE TABLE feedback (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  target_type TEXT NOT NULL CHECK (target_type IN ('session', 'drill', 'pattern', 'general')),
  target_id UUID,
  user_id UUID REFERENCES profiles(id) NOT NULL,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL,
  content TEXT NOT NULL,
  rating INTEGER CHECK (rating BETWEEN 1 AND 5),
  moderation_status TEXT NOT NULL DEFAULT 'pending' CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
  moderation_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE drills ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_drills ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read all approved profiles, update their own
CREATE POLICY "Anyone can read approved profiles"
  ON profiles FOR SELECT
  USING (approved = TRUE OR user_id = auth.uid());

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING (user_id = auth.uid());

-- Coaches can update any profile (for approvals)
CREATE POLICY "Coaches can update any profile"
  ON profiles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coach' AND approved = TRUE
    )
  );

-- Coaches can read all profiles (including unapproved)
CREATE POLICY "Coaches can read all profiles"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coach' AND approved = TRUE
    )
  );

-- Drills: anyone authenticated can read, coaches can write
CREATE POLICY "Authenticated users can read drills"
  ON drills FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Coaches can insert drills"
  ON drills FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coach' AND approved = TRUE
    )
  );

CREATE POLICY "Coaches can update drills"
  ON drills FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coach' AND approved = TRUE
    )
  );

CREATE POLICY "Coaches can delete drills"
  ON drills FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coach' AND approved = TRUE
    )
  );

-- Training sessions: same as drills
CREATE POLICY "Authenticated users can read sessions"
  ON training_sessions FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Coaches can manage sessions"
  ON training_sessions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coach' AND approved = TRUE
    )
  );

-- Session drills: same as sessions
CREATE POLICY "Authenticated users can read session drills"
  ON session_drills FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Coaches can manage session drills"
  ON session_drills FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coach' AND approved = TRUE
    )
  );

-- Feedback: anyone can insert (moderated), coaches can read all
CREATE POLICY "Anyone can insert feedback"
  ON feedback FOR INSERT
  TO authenticated
  WITH CHECK (TRUE);

CREATE POLICY "Users can read approved feedback"
  ON feedback FOR SELECT
  TO authenticated
  USING (moderation_status = 'approved' OR user_id = (SELECT id FROM profiles WHERE user_id = auth.uid()));

CREATE POLICY "Coaches can read all feedback"
  ON feedback FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coach' AND approved = TRUE
    )
  );

CREATE POLICY "Coaches can update feedback status"
  ON feedback FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'coach' AND approved = TRUE
    )
  );

-- Create index for common queries
CREATE INDEX idx_drills_category ON drills(category);
CREATE INDEX idx_drills_created_by ON drills(created_by);
CREATE INDEX idx_drills_created_at ON drills(created_at DESC);
CREATE INDEX idx_sessions_date ON training_sessions(date DESC);
CREATE INDEX idx_feedback_target ON feedback(target_type, target_id);
CREATE INDEX idx_profiles_user_id ON profiles(user_id);
CREATE INDEX idx_profiles_role ON profiles(role);
