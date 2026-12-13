// Core data types for OLM Girls App

export type UserRole = 'coach' | 'player' | 'parent';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  approved: boolean;
  parent_id?: string; // For player accounts linked to a parent
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  user_id: string;
  name: string;
  role: UserRole;
  approved: boolean;
  parent_id?: string;
  created_at: string;
  updated_at: string;
}

// Formation and positions for 4-3-3 (11 players)
export type Position =
  | 'GK'
  | 'LB'
  | 'LCB'
  | 'RCB'
  | 'RB'
  | 'LCM'
  | 'CM'
  | 'RCM'
  | 'LW'
  | 'RW'
  | 'CF';

export const POSITION_LABELS: Record<Position, string> = {
  GK: 'Goalkeeper',
  LB: 'Left Back',
  LCB: 'Left Centre Back',
  RCB: 'Right Centre Back',
  RB: 'Right Back',
  LCM: 'Left Centre Mid',
  CM: 'Centre Midfield',
  RCM: 'Right Centre Mid',
  LW: 'Left Wing',
  RW: 'Right Wing',
  CF: 'Centre Forward',
};

export const POSITION_SHORT: Record<Position, string> = {
  GK: 'GK',
  LB: 'LB',
  LCB: 'CB',
  RCB: 'CB',
  RB: 'RB',
  LCM: 'CM',
  CM: 'CM',
  RCM: 'CM',
  LW: 'LW',
  RW: 'RW',
  CF: 'CF',
};

export const FORMATION_433: Position[] = [
  'GK',
  'LB', 'LCB', 'RCB', 'RB',
  'LCM', 'CM', 'RCM',
  'LW', 'CF', 'RW',
];

// Defensive shape coordinates (compact, deeper)
export const FORMATION_DEFENSIVE: Record<Position, { x: number; y: number }> = {
  GK:  { x: 50, y: 92 },
  LB:  { x: 12, y: 75 },
  LCB: { x: 37, y: 78 },
  RCB: { x: 63, y: 78 },
  RB:  { x: 88, y: 75 },
  LCM: { x: 28, y: 58 },
  CM:  { x: 50, y: 55 },
  RCM: { x: 72, y: 58 },
  LW:  { x: 18, y: 42 },
  CF:  { x: 50, y: 38 },
  RW:  { x: 82, y: 42 },
};

// Attacking shape coordinates (wide, pushed up)
export const FORMATION_ATTACKING: Record<Position, { x: number; y: number }> = {
  GK:  { x: 50, y: 92 },
  LB:  { x: 15, y: 55 },
  LCB: { x: 37, y: 72 },
  RCB: { x: 63, y: 72 },
  RB:  { x: 85, y: 55 },
  LCM: { x: 30, y: 42 },
  CM:  { x: 50, y: 45 },
  RCM: { x: 70, y: 42 },
  LW:  { x: 10, y: 22 },
  CF:  { x: 50, y: 15 },
  RW:  { x: 90, y: 22 },
};

// Drill / exercise types
export type DrillCategory =
  | 'passing'
  | 'shooting'
  | 'dribbling'
  | 'defending'
  | 'possession'
  | 'finishing'
  | 'control'
  | 'movement'
  | 'set-piece'
  | 'warm-up'
  | 'cool-down'
  | 'game'
  | 'fitness'
  | 'other';

export const DRILL_CATEGORY_LABELS: Record<DrillCategory, string> = {
  passing: 'Passing & Receiving',
  shooting: 'Shooting',
  dribbling: 'Dribbling & 1v1s',
  defending: 'Defending',
  possession: 'Possession',
  finishing: 'Finishing',
  control: 'Ball Control',
  movement: 'Movement & Shape',
  'set-piece': 'Set Pieces',
  'warm-up': 'Warm Up / Activation',
  'cool-down': 'Cool Down',
  game: 'Game / Match Play',
  fitness: 'Fitness & Conditioning',
  other: 'Other',
};

// Visual representation of a pitch element
export interface PitchElement {
  id: string;
  type: 'player' | 'cone' | 'ball' | 'goal' | 'arrow' | 'zone' | 'label';
  x: number; // percentage of pitch width (0-100)
  y: number; // percentage of pitch height (0-100)
  color?: string;
  label?: string;
  team?: 'A' | 'B' | 'neutral';
  // For arrows
  endX?: number;
  endY?: number;
  dashed?: boolean;
  // For zones
  width?: number;
  height?: number;
}

export interface Drill {
  id: string;
  title: string;
  description: string;
  category: DrillCategory;
  duration_minutes: number;
  min_players: number;
  max_players: number;
  setup: string;
  coaching_points: string[];
  progressions: string[];
  equipment: string[];
  pitch_elements: PitchElement[];
  pitch_width_m?: number;
  pitch_height_m?: number;
  tags: string[];
  created_by: string;
  created_by_name?: string;
  ai_generated: boolean;
  created_at: string;
  updated_at: string;
}

export interface TrainingSession {
  id: string;
  title: string;
  theme: string;
  date: string;
  day_type: 'monday' | 'thursday' | 'other';
  total_duration_minutes: number;
  session_drills: SessionDrill[];
  tldr?: string;
  notes?: string;
  created_by: string;
  created_by_name?: string;
  status: 'draft' | 'published' | 'completed';
  created_at: string;
  updated_at: string;
}

export interface SessionDrill {
  id: string;
  session_id: string;
  drill_id: string;
  drill?: Drill;
  order_index: number;
  duration_override?: number;
  coach_lead?: string;
  coach_lead_name?: string;
  notes?: string;
}

// Feedback
export interface Feedback {
  id: string;
  target_type: 'session' | 'drill' | 'pattern' | 'general';
  target_id?: string;
  user_id: string;
  user_name: string;
  user_role: UserRole;
  content: string;
  rating?: number; // 1-5
  moderation_status: 'pending' | 'approved' | 'rejected';
  moderation_reason?: string;
  created_at: string;
}

// Patterns of play
export type PatternType = 'offensive' | 'defensive' | 'transition' | 'set-piece';

export interface PatternOfPlay {
  id: string;
  title: string;
  description: string;
  pattern_type: PatternType;
  instructions: string;
  frames: PatternFrame[]; // animation frames
  status: 'draft' | 'proposed' | 'voting' | 'approved' | 'rejected';
  vote_deadline?: string;
  created_by: string;
  created_by_name?: string;
  created_at: string;
  updated_at: string;
}

export interface PatternFrame {
  id: string;
  frame_index: number;
  pitch_elements: PitchElement[];
  description?: string;
  duration_ms: number; // how long this frame shows before transitioning
}

export interface PatternVote {
  id: string;
  pattern_id: string;
  user_id: string;
  vote: 'approve' | 'reject' | 'suggest_changes';
  comment?: string;
  created_at: string;
}

// AI Provider abstraction
export interface AIProvider {
  id: string;
  name: string;
  generateDrill: (prompt: DrillPrompt) => Promise<GeneratedDrill>;
  generateSession: (prompt: SessionPrompt) => Promise<GeneratedSession>;
  generatePattern: (prompt: PatternPrompt) => Promise<GeneratedPattern>;
}

export interface DrillPrompt {
  theme: string;
  category?: DrillCategory;
  duration_minutes: number;
  num_players: number;
  pitch_width_m: number;
  pitch_height_m: number;
  equipment?: string[];
  specific_focus?: string;
  age_group?: string;
  additional_context?: string;
}

export interface GeneratedDrill {
  title: string;
  description: string;
  category: DrillCategory;
  duration_minutes: number;
  min_players: number;
  max_players: number;
  setup: string;
  coaching_points: string[];
  progressions: string[];
  equipment: string[];
  pitch_elements: PitchElement[];
  tags: string[];
}

export interface SessionPrompt {
  theme: string;
  day_type: 'monday' | 'thursday' | 'other';
  total_duration_minutes: number;
  num_players: number;
  num_coaches: number;
  pitch_width_m: number;
  pitch_height_m: number;
  equipment?: string[];
  specific_focus?: string;
  previous_session_feedback?: string;
}

export interface GeneratedSession {
  title: string;
  theme: string;
  drills: GeneratedDrill[];
  tldr: string;
}

export interface PatternPrompt {
  pattern_type: PatternType;
  formation: string;
  description: string;
  specific_scenario?: string;
}

export interface GeneratedPattern {
  title: string;
  description: string;
  instructions: string;
  frames: Omit<PatternFrame, 'id'>[];
}

// Training conditions (from your existing template)
export interface TrainingConditions {
  day_type: 'monday' | 'thursday';
  duration_minutes: number;
  pitch_width_m: number;
  pitch_height_m: number;
  goals_description: string;
  num_footballs: number;
  num_cones: number;
  num_flat_markers: number;
  expected_players: number;
  num_coaches: number;
}

export const DEFAULT_MONDAY_CONDITIONS: TrainingConditions = {
  day_type: 'monday',
  duration_minutes: 105,
  pitch_width_m: 50,
  pitch_height_m: 70,
  goals_description: '7-a-side goals (moveable), 1x full-size 11-a-side goal',
  num_footballs: 20,
  num_cones: 50,
  num_flat_markers: 20,
  expected_players: 25,
  num_coaches: 5,
};

export const DEFAULT_THURSDAY_CONDITIONS: TrainingConditions = {
  day_type: 'thursday',
  duration_minutes: 90,
  pitch_width_m: 75,
  pitch_height_m: 55,
  goals_description: '2x 7-a-side goals (moveable), 1x 11-a-side goal',
  num_footballs: 20,
  num_cones: 50,
  num_flat_markers: 20,
  expected_players: 8,
  num_coaches: 3,
};
