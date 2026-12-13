import type {
  DrillPrompt,
  GeneratedDrill,
  SessionPrompt,
  GeneratedSession,
  PatternPrompt,
  GeneratedPattern,
} from '../../types';
import type { AIProviderInterface } from './provider';

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

function buildDrillSystemPrompt(): string {
  return `You are an expert youth football (soccer) coach specializing in U14 girls' football in Scotland. 
You create training drills that are:
- Age-appropriate for 12-13 year old girls
- Fun, competitive, and engaging
- Progressive (can be made easier or harder)
- Practical with the equipment available
- Based on Scottish FA coaching principles (the coaching process: plan, deliver, reflect)

When generating drills, always include:
1. A clear, descriptive title
2. Detailed description of the drill
3. Setup instructions (how to arrange cones, players, etc.)
4. 3-5 specific coaching points
5. 2-3 progressions to make it harder/easier
6. Equipment needed
7. Pitch element positions for a 2D visualization (players, cones, goals, arrows for movement)

For pitch elements, use x,y coordinates as percentages (0-100) where:
- x=0 is left edge, x=100 is right edge
- y=0 is top (goal end), y=100 is bottom (other goal end)
- x=50, y=50 is centre of pitch

Always respond with valid JSON matching the requested schema.`;
}

function buildDrillPrompt(prompt: DrillPrompt): string {
  return `Generate a football training drill with these parameters:
- Theme: ${prompt.theme}
${prompt.category ? `- Category: ${prompt.category}` : ''}
- Duration: ${prompt.duration_minutes} minutes
- Number of players: ${prompt.num_players}
- Pitch size: ${prompt.pitch_width_m}m x ${prompt.pitch_height_m}m
${prompt.equipment?.length ? `- Equipment available: ${prompt.equipment.join(', ')}` : '- Equipment: cones, flat markers, footballs, goals'}
${prompt.specific_focus ? `- Specific focus: ${prompt.specific_focus}` : ''}
${prompt.additional_context ? `- Additional context: ${prompt.additional_context}` : ''}
- Age group: U14 girls

Respond with ONLY a JSON object (no markdown, no code fences) matching this schema:
{
  "title": "string",
  "description": "string (2-3 paragraphs)",
  "category": "one of: passing|shooting|dribbling|defending|possession|finishing|control|movement|set-piece|warm-up|cool-down|game|fitness|other",
  "duration_minutes": number,
  "min_players": number,
  "max_players": number,
  "setup": "string (clear setup instructions)",
  "coaching_points": ["string", "string", ...],
  "progressions": ["string", "string", ...],
  "equipment": ["string", ...],
  "pitch_elements": [
    {"id": "p1", "type": "player", "x": 50, "y": 80, "team": "A", "label": "GK"},
    {"id": "c1", "type": "cone", "x": 30, "y": 50, "color": "#ff0000"},
    {"id": "a1", "type": "arrow", "x": 50, "y": 80, "endX": 50, "endY": 60, "dashed": false}
  ],
  "tags": ["string", ...]
}`;
}

function buildSessionPrompt(prompt: SessionPrompt): string {
  const isMonday = prompt.day_type === 'monday';
  return `Generate a complete football training session:
- Theme: ${prompt.theme}
- Day: ${prompt.day_type} (${isMonday ? 'Main training - large pitch first hour, 5-a-side pitch second 45 mins' : 'Smaller pitch, shared space, 90 minutes total'})
- Total duration: ${prompt.total_duration_minutes} minutes
- Players expected: ${prompt.num_players}
- Coaches available: ${prompt.num_coaches}
- Pitch: ${prompt.pitch_width_m}m x ${prompt.pitch_height_m}m
${prompt.specific_focus ? `- Focus: ${prompt.specific_focus}` : ''}
${prompt.previous_session_feedback ? `- Feedback from last session: ${prompt.previous_session_feedback}` : ''}

The session should follow this structure:
${isMonday ? `
1. Activation/warm-up (5-10 mins)
2. 2-3 drills that can run in parallel with different coach groups (15-20 mins each)
3. Game (final 45 mins - fives, sevens, or combination)
` : `
1. Activation/warm-up (5-10 mins)
2. 2-3 drills (15-20 mins each, can run in parallel if space allows)
3. Small-sided game (30 mins)
`}

For each drill, include pitch_elements for 2D visualization.

Also generate a TLDR summary suitable for sharing on WhatsApp - short, friendly, with emoji.

Respond with ONLY a JSON object (no markdown, no code fences):
{
  "title": "string",
  "theme": "string",
  "drills": [
    {
      "title": "string",
      "description": "string",
      "category": "string",
      "duration_minutes": number,
      "min_players": number,
      "max_players": number,
      "setup": "string",
      "coaching_points": ["string"],
      "progressions": ["string"],
      "equipment": ["string"],
      "pitch_elements": [...],
      "tags": ["string"]
    }
  ],
  "tldr": "string (WhatsApp-friendly summary with emoji)"
}`;
}

async function callGemini(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const url = `${GEMINI_API_URL}/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [{ parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.7,
        topP: 0.9,
        maxOutputTokens: 4096,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${error}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error('No content in Gemini response');
  }

  return text;
}

function parseJSON<T>(text: string): T {
  // Strip any markdown code fences if present
  const cleaned = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch (e) {
    throw new Error(`Failed to parse AI response as JSON: ${(e as Error).message}`);
  }
}

export class GeminiProvider implements AIProviderInterface {
  readonly id = 'gemini';
  readonly name = 'Google Gemini';
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model: string = 'gemini-2.0-flash') {
    this.apiKey = apiKey;
    this.model = model;
  }

  async generateDrill(prompt: DrillPrompt): Promise<GeneratedDrill> {
    const systemPrompt = buildDrillSystemPrompt();
    const userPrompt = buildDrillPrompt(prompt);
    const response = await callGemini(this.apiKey, this.model, systemPrompt, userPrompt);
    return parseJSON<GeneratedDrill>(response);
  }

  async generateSession(prompt: SessionPrompt): Promise<GeneratedSession> {
    const systemPrompt = buildDrillSystemPrompt();
    const userPrompt = buildSessionPrompt(prompt);
    const response = await callGemini(this.apiKey, this.model, systemPrompt, userPrompt);
    return parseJSON<GeneratedSession>(response);
  }

  async generatePattern(prompt: PatternPrompt): Promise<GeneratedPattern> {
    const systemPrompt = buildDrillSystemPrompt();
    const userPrompt = `Generate an animated pattern of play:
- Type: ${prompt.pattern_type}
- Formation: ${prompt.formation}
- Description: ${prompt.description}
${prompt.specific_scenario ? `- Scenario: ${prompt.specific_scenario}` : ''}

Create 3-5 animation frames showing player movement. Each frame has pitch_elements showing where players/ball are at that point.

Respond with ONLY a JSON object:
{
  "title": "string",
  "description": "string",
  "instructions": "string (step by step)",
  "frames": [
    {
      "frame_index": 0,
      "pitch_elements": [...],
      "description": "Starting positions",
      "duration_ms": 2000
    }
  ]
}`;
    const response = await callGemini(this.apiKey, this.model, systemPrompt, userPrompt);
    return parseJSON<GeneratedPattern>(response);
  }
}
