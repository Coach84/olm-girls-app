-- Bug reports and feature requests table
CREATE TABLE IF NOT EXISTS bug_reports (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('bug', 'feature')),
  title TEXT NOT NULL,
  description TEXT,
  reporter_id UUID REFERENCES profiles(id),
  reporter_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'done', 'wont_fix')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE bug_reports ENABLE ROW LEVEL SECURITY;
GRANT ALL ON bug_reports TO authenticated;

CREATE POLICY "Anyone can read bug reports" ON bug_reports FOR SELECT TO authenticated USING (true);
CREATE POLICY "Anyone can create bug reports" ON bug_reports FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Coaches can update bug reports" ON bug_reports FOR UPDATE TO authenticated USING (is_coach(auth.uid()));
CREATE POLICY "Coaches can delete bug reports" ON bug_reports FOR DELETE TO authenticated USING (is_coach(auth.uid()));
