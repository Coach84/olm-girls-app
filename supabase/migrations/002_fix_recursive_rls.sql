-- FIX: Remove recursive RLS policies on profiles
-- Run this in Supabase SQL Editor

-- Drop the problematic policies
DROP POLICY IF EXISTS "Anyone can read approved profiles" ON profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Coaches can update any profile" ON profiles;
DROP POLICY IF EXISTS "Coaches can read all profiles" ON profiles;

-- Create a security definer function to check if user is a coach
-- This avoids the recursive RLS issue
CREATE OR REPLACE FUNCTION is_coach(checking_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = checking_user_id 
    AND role = 'coach' 
    AND approved = TRUE
  );
$$;

-- New non-recursive policies for profiles
CREATE POLICY "Users can read own profile"
  ON profiles FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Coaches can read all profiles"
  ON profiles FOR SELECT
  USING (is_coach(auth.uid()));

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (user_id = auth.uid());

CREATE POLICY "Coaches can update any profile"
  ON profiles FOR UPDATE
  USING (is_coach(auth.uid()));

-- Also fix drill/session/feedback policies to use the function
DROP POLICY IF EXISTS "Coaches can insert drills" ON drills;
DROP POLICY IF EXISTS "Coaches can update drills" ON drills;
DROP POLICY IF EXISTS "Coaches can delete drills" ON drills;
DROP POLICY IF EXISTS "Coaches can manage sessions" ON training_sessions;
DROP POLICY IF EXISTS "Coaches can manage session drills" ON session_drills;
DROP POLICY IF EXISTS "Coaches can read all feedback" ON feedback;
DROP POLICY IF EXISTS "Coaches can update feedback status" ON feedback;

CREATE POLICY "Coaches can insert drills"
  ON drills FOR INSERT TO authenticated
  WITH CHECK (is_coach(auth.uid()));

CREATE POLICY "Coaches can update drills"
  ON drills FOR UPDATE TO authenticated
  USING (is_coach(auth.uid()));

CREATE POLICY "Coaches can delete drills"
  ON drills FOR DELETE TO authenticated
  USING (is_coach(auth.uid()));

CREATE POLICY "Coaches can manage sessions"
  ON training_sessions FOR ALL TO authenticated
  USING (is_coach(auth.uid()));

CREATE POLICY "Coaches can manage session drills"
  ON session_drills FOR ALL TO authenticated
  USING (is_coach(auth.uid()));

CREATE POLICY "Coaches can read all feedback"
  ON feedback FOR SELECT TO authenticated
  USING (is_coach(auth.uid()));

CREATE POLICY "Coaches can update feedback status"
  ON feedback FOR UPDATE TO authenticated
  USING (is_coach(auth.uid()));
