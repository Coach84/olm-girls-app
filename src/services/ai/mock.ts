import type {
  DrillPrompt,
  GeneratedDrill,
  SessionPrompt,
  GeneratedSession,
  PatternPrompt,
  GeneratedPattern,
  DrillCategory,
} from '../../types';
import type { AIProviderInterface } from './provider';

/**
 * Mock AI provider for demo/offline mode.
 * Generates realistic drills based on the input parameters without calling any API.
 */

const DRILL_TEMPLATES: Record<string, Partial<GeneratedDrill>> = {
  passing: {
    title: '4v1 Rondo — Quick Passing Under Pressure',
    description:
      'Players work in a 4v1 rondo formation to develop quick passing, movement off the ball, and decision-making under pressure. The defender in the middle must try to intercept passes. This is a staple warm-up drill used at every level of the game and builds the fundamentals of possession football.',
    category: 'passing',
    setup:
      'Set up a 5m x 5m square with cones. 4 players on the outside (one per side), 1 defender in the middle. Supply of footballs nearby for quick restarts.',
    coaching_points: [
      'Quality of pass — firm, along the ground, to the correct foot',
      'Body shape — open up to see all options before receiving',
      'Move after passing — don\'t stand still, create a new angle',
      'Communication — call for the ball, use eye contact',
      'Disguise — use hips and eyes to wrong-foot the defender',
    ],
    progressions: [
      'One-touch passing only — forces quicker decisions',
      'Two defenders in the middle — increases pressure on passing accuracy',
      'Expand to 6v2 in a larger area to work on longer switches of play',
    ],
    equipment: ['4 cones', 'footballs', 'bibs for defenders'],
    tags: ['warm-up', 'rondo', 'possession', 'quick passing', 'decision-making'],
    pitch_elements: [
      { id: 'c1', type: 'cone', x: 35, y: 35, color: '#ff6600' },
      { id: 'c2', type: 'cone', x: 65, y: 35, color: '#ff6600' },
      { id: 'c3', type: 'cone', x: 65, y: 65, color: '#ff6600' },
      { id: 'c4', type: 'cone', x: 35, y: 65, color: '#ff6600' },
      { id: 'p1', type: 'player', x: 50, y: 32, team: 'A', label: '1' },
      { id: 'p2', type: 'player', x: 68, y: 50, team: 'A', label: '2' },
      { id: 'p3', type: 'player', x: 50, y: 68, team: 'A', label: '3' },
      { id: 'p4', type: 'player', x: 32, y: 50, team: 'A', label: '4' },
      { id: 'p5', type: 'player', x: 50, y: 50, team: 'B', label: 'D' },
      { id: 'a1', type: 'arrow', x: 50, y: 32, endX: 68, endY: 50, dashed: false },
      { id: 'a2', type: 'arrow', x: 68, y: 50, endX: 50, endY: 68, dashed: true },
    ],
  },
  dribbling: {
    title: '1v1 Gate Dribble — Beat Your Defender',
    description:
      'Players compete in 1v1 situations, trying to dribble through one of two gates to score. This drill develops confidence on the ball, 1v1 skills, and decision-making about when to attack space vs use a skill move. Great for building the creativity and bravery we want to see in our players.',
    category: 'dribbling',
    setup:
      'Set up a 15m x 10m area. Place two 2m-wide gates (cones) at opposite ends. Players work in pairs — one attacks, one defends. Attacker starts with the ball and tries to dribble through either gate.',
    coaching_points: [
      'Attack with pace — get at the defender quickly',
      'Eyes up — look at the defender, not the ball',
      'Use body feints — drop shoulder, shift weight to unbalance defender',
      'Change of pace after the skill — accelerate through the gate',
      'Both feet — try skills on both sides to be unpredictable',
    ],
    progressions: [
      'Defender starts closer to attacker — less time to decide',
      'Add a third gate in the middle for more decision-making',
      'Make it a 2v1 — attacker gets a support player',
    ],
    equipment: ['8 cones', 'footballs', 'bibs'],
    tags: ['1v1', 'dribbling', 'skills', 'creativity', 'confidence'],
    pitch_elements: [
      { id: 'c1', type: 'cone', x: 25, y: 25, color: '#ff0000' },
      { id: 'c2', type: 'cone', x: 35, y: 25, color: '#ff0000' },
      { id: 'c3', type: 'cone', x: 65, y: 25, color: '#00ff00' },
      { id: 'c4', type: 'cone', x: 75, y: 25, color: '#00ff00' },
      { id: 'c5', type: 'cone', x: 20, y: 30, color: '#ff6600' },
      { id: 'c6', type: 'cone', x: 80, y: 30, color: '#ff6600' },
      { id: 'c7', type: 'cone', x: 20, y: 70, color: '#ff6600' },
      { id: 'c8', type: 'cone', x: 80, y: 70, color: '#ff6600' },
      { id: 'p1', type: 'player', x: 50, y: 70, team: 'A', label: 'ATT' },
      { id: 'p2', type: 'player', x: 50, y: 45, team: 'B', label: 'DEF' },
      { id: 'b1', type: 'ball', x: 50, y: 73 },
      { id: 'a1', type: 'arrow', x: 50, y: 70, endX: 30, endY: 25, dashed: true },
      { id: 'a2', type: 'arrow', x: 50, y: 70, endX: 70, endY: 25, dashed: true },
    ],
  },
  shooting: {
    title: 'Combination Finishing — Defender to Forward to Wide to Finish',
    description:
      'A realistic attacking pattern that rehearses combination play ending with a finish. The ball moves from defender to forward, who lays it off to the wide midfielder, who takes a touch and shoots or cuts back. This replicates our playing-out patterns and gets girls comfortable finishing from different positions.',
    category: 'finishing',
    setup:
      'Use one 7-a-side goal with goalkeeper. Set up cones for starting positions: defender (30m out), forward (20m out, central), wide midfielder (20m out, wide). Queue of players at each position. Supply of balls with the defenders.',
    coaching_points: [
      'Defender — firm, accurate pass into the forward\'s feet',
      'Forward — body shape open, first touch sets up the lay-off',
      'Wide midfielder — time your run, don\'t arrive too early',
      'Finish — accuracy over power, pick your corner',
      'Follow up rebounds — always expect the keeper to save',
    ],
    progressions: [
      'Add a recovering defender to put pressure on the finish',
      'Forward can choose to turn and shoot instead of laying off',
      'Increase pass distance by 5m each round to challenge technique',
    ],
    equipment: ['cones', 'footballs', '7-a-side goal', 'bibs'],
    tags: ['finishing', 'combination play', 'attacking pattern', 'shooting', 'movement'],
    pitch_elements: [
      { id: 'g1', type: 'goal', x: 50, y: 5 },
      { id: 'p1', type: 'player', x: 50, y: 75, team: 'A', label: 'DEF' },
      { id: 'p2', type: 'player', x: 50, y: 50, team: 'A', label: 'FWD' },
      { id: 'p3', type: 'player', x: 25, y: 50, team: 'A', label: 'WM' },
      { id: 'p4', type: 'player', x: 50, y: 8, team: 'neutral', label: 'GK' },
      { id: 'a1', type: 'arrow', x: 50, y: 75, endX: 50, endY: 52, dashed: false },
      { id: 'a2', type: 'arrow', x: 50, y: 50, endX: 27, endY: 50, dashed: false },
      { id: 'a3', type: 'arrow', x: 25, y: 50, endX: 35, endY: 15, dashed: false },
      { id: 'l1', type: 'label', x: 50, y: 63, label: '1. Pass' },
      { id: 'l2', type: 'label', x: 38, y: 47, label: '2. Lay off' },
      { id: 'l3', type: 'label', x: 25, y: 32, label: '3. Finish' },
    ],
  },
  defending: {
    title: 'Press & Recover — 2v1 Transition Defending',
    description:
      'A high-intensity drill that works on defensive transition. When possession is lost, the nearest player must press immediately while the second defender recovers goal-side. This builds the pressing habits and defensive discipline we need as a team.',
    category: 'defending',
    setup:
      'Set up a 20m x 15m area with a goal at one end. Two defenders start by the goal. Coach plays ball to two attackers at the halfway line. Defenders must press and recover.',
    coaching_points: [
      'First defender — press the ball quickly, slow down on approach',
      'Get side on — force the attacker one way, don\'t dive in',
      'Second defender — recover goal-side, cover the pass',
      'Communication — talk to each other, who is pressing who',
      'Win it and keep it — don\'t just boot it away when you win the ball',
    ],
    progressions: [
      'Start with 2v1, progress to 2v2',
      'Add time limit — attackers have 10 seconds to score',
      'If defenders win the ball, they can score in mini-goals at halfway',
    ],
    equipment: ['cones', 'footballs', '7-a-side goal', '2 mini-goals', 'bibs'],
    tags: ['defending', 'pressing', 'transition', 'recovery', '1v1 defending'],
    pitch_elements: [
      { id: 'g1', type: 'goal', x: 50, y: 5 },
      { id: 'p1', type: 'player', x: 40, y: 20, team: 'A', label: 'D1' },
      { id: 'p2', type: 'player', x: 60, y: 20, team: 'A', label: 'D2' },
      { id: 'p3', type: 'player', x: 40, y: 65, team: 'B', label: 'A1' },
      { id: 'p4', type: 'player', x: 60, y: 65, team: 'B', label: 'A2' },
      { id: 'b1', type: 'ball', x: 40, y: 68 },
      { id: 'a1', type: 'arrow', x: 40, y: 20, endX: 40, endY: 55, dashed: false },
      { id: 'a2', type: 'arrow', x: 40, y: 65, endX: 40, endY: 25, dashed: true },
      { id: 'l1', type: 'label', x: 50, y: 85, label: 'Coach feeds ball' },
    ],
  },
  'warm-up': {
    title: 'Reaction Race & Gate Dribble',
    description:
      'A fun, competitive warm-up that gets the girls moving with quick reactions and ball work. Players work in pairs facing each other with a ball between them. On the coach\'s call, both touch the ball, sprint to a cone and return to compete for the ball. First to win possession dribbles through opponent\'s gate to score.',
    category: 'warm-up',
    setup:
      'Two cones as gates about 1m wide, positioned 5m behind each player. Ball placed in the middle. Set up multiple stations running at once.',
    coaching_points: [
      'Quick reaction and acceleration off the mark',
      'Win the tackle strongly — be brave',
      'First touch away from the opponent',
      'Shield the ball when under pressure',
      'Attack space quickly after winning the ball',
    ],
    progressions: [
      'Add different starting positions (sitting, lying down, facing away)',
      'Two balls — both players start with a ball, dribble and swap',
      'Add skill move before going through the gate',
    ],
    equipment: ['cones', 'footballs'],
    tags: ['warm-up', 'activation', 'reaction', 'fun', 'competitive'],
    pitch_elements: [
      { id: 'c1', type: 'cone', x: 35, y: 25, color: '#ff0000' },
      { id: 'c2', type: 'cone', x: 45, y: 25, color: '#ff0000' },
      { id: 'c3', type: 'cone', x: 55, y: 75, color: '#0000ff' },
      { id: 'c4', type: 'cone', x: 65, y: 75, color: '#0000ff' },
      { id: 'p1', type: 'player', x: 40, y: 42, team: 'A', label: '1' },
      { id: 'p2', type: 'player', x: 60, y: 58, team: 'B', label: '2' },
      { id: 'b1', type: 'ball', x: 50, y: 50 },
      { id: 'c5', type: 'cone', x: 40, y: 15, color: '#ff6600' },
      { id: 'c6', type: 'cone', x: 60, y: 85, color: '#ff6600' },
      { id: 'a1', type: 'arrow', x: 40, y: 42, endX: 40, endY: 17, dashed: true },
      { id: 'a2', type: 'arrow', x: 60, y: 58, endX: 60, endY: 83, dashed: true },
      { id: 'l1', type: 'label', x: 40, y: 10, label: 'Sprint to cone' },
      { id: 'l2', type: 'label', x: 60, y: 92, label: 'Sprint to cone' },
    ],
  },
};

function getDrillForTheme(theme: string, prompt: DrillPrompt): GeneratedDrill {
  const lower = theme.toLowerCase();

  // Try to match a template
  let template: Partial<GeneratedDrill> | undefined;
  if (lower.includes('pass') || lower.includes('rondo') || lower.includes('possession')) {
    template = DRILL_TEMPLATES.passing;
  } else if (lower.includes('dribbl') || lower.includes('1v1') || lower.includes('skill')) {
    template = DRILL_TEMPLATES.dribbling;
  } else if (lower.includes('shoot') || lower.includes('finish') || lower.includes('combination')) {
    template = DRILL_TEMPLATES.shooting;
  } else if (lower.includes('defend') || lower.includes('press') || lower.includes('tackl')) {
    template = DRILL_TEMPLATES.defending;
  } else if (lower.includes('warm') || lower.includes('activ') || lower.includes('reaction')) {
    template = DRILL_TEMPLATES['warm-up'];
  } else {
    // Default to passing
    template = DRILL_TEMPLATES.passing;
  }

  return {
    title: template.title || `${theme} Drill`,
    description: template.description || `A training drill focused on ${theme}.`,
    category: (prompt.category || template.category || 'other') as DrillCategory,
    duration_minutes: prompt.duration_minutes,
    min_players: Math.max(2, Math.floor(prompt.num_players * 0.3)),
    max_players: prompt.num_players,
    setup: template.setup || 'Set up according to the diagram.',
    coaching_points: template.coaching_points || ['Focus on technique', 'Communication', 'Movement'],
    progressions: template.progressions || ['Increase speed', 'Add defenders'],
    equipment: template.equipment || ['cones', 'footballs'],
    pitch_elements: template.pitch_elements || [],
    tags: [...(template.tags || []), theme.toLowerCase()],
  };
}

export class MockAIProvider implements AIProviderInterface {
  readonly id = 'mock';
  readonly name = 'Demo AI (Offline)';

  async generateDrill(prompt: DrillPrompt): Promise<GeneratedDrill> {
    // Simulate API latency
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return getDrillForTheme(prompt.theme, prompt);
  }

  async generateSession(prompt: SessionPrompt): Promise<GeneratedSession> {
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const warmUp = getDrillForTheme('warm-up activation', {
      ...prompt,
      theme: 'warm-up',
      duration_minutes: 10,
    });
    warmUp.duration_minutes = 10;

    const mainDrill = getDrillForTheme(prompt.theme, {
      ...prompt,
      duration_minutes: 20,
    });
    mainDrill.duration_minutes = 20;

    const game: GeneratedDrill = {
      title: 'Conditioned Small-Sided Game',
      description: `Small-sided game focusing on the session theme of ${prompt.theme}. Encourage the girls to try what they practised in the drills.`,
      category: 'game',
      duration_minutes: prompt.day_type === 'monday' ? 45 : 30,
      min_players: 6,
      max_players: prompt.num_players,
      setup: 'Set up pitch with 7-a-side goals. Split into two teams with bibs.',
      coaching_points: [
        'Encourage applying the drill learning in the game',
        'Minimal stoppages — let the game flow',
        'Praise effort and bravery on the ball',
      ],
      progressions: [
        'Add conditions (e.g., must play through each third)',
        'Limit touches to encourage quick passing',
      ],
      equipment: ['goals', 'bibs', 'footballs', 'cones for pitch'],
      pitch_elements: [],
      tags: ['game', 'match play'],
    };

    const isMonday = prompt.day_type === 'monday';
    const tldr = `⚽ *OLM Girls ${isMonday ? 'Monday' : 'Thursday'} Training*
🎯 Theme: ${prompt.theme}

1️⃣ ${warmUp.title} (10 min)
2️⃣ ${mainDrill.title} (20 min)
3️⃣ ${game.title} (${game.duration_minutes} min)

💪 Let's go! 🏴󠁧󠁢󠁳󠁣󠁴󠁿`;

    return {
      title: `${prompt.theme} — ${isMonday ? 'Monday' : 'Thursday'} Session`,
      theme: prompt.theme,
      drills: [warmUp, mainDrill, game],
      tldr,
    };
  }

  async generatePattern(prompt: PatternPrompt): Promise<GeneratedPattern> {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return {
      title: `${prompt.pattern_type} Pattern — ${prompt.description}`,
      description: prompt.description,
      instructions: `1. Players take starting positions in 4-3-3\n2. ${prompt.description}\n3. Execute the pattern at walking pace first\n4. Build up to full speed`,
      frames: [
        {
          frame_index: 0,
          pitch_elements: [
            { id: 'gk', type: 'player', x: 50, y: 92, team: 'A', label: 'GK' },
            { id: 'lb', type: 'player', x: 20, y: 75, team: 'A', label: 'LB' },
            { id: 'cb', type: 'player', x: 50, y: 78, team: 'A', label: 'CB' },
            { id: 'rb', type: 'player', x: 80, y: 75, team: 'A', label: 'RB' },
            { id: 'cm', type: 'player', x: 50, y: 55, team: 'A', label: 'CM' },
            { id: 'lw', type: 'player', x: 15, y: 35, team: 'A', label: 'LW' },
            { id: 'rw', type: 'player', x: 85, y: 35, team: 'A', label: 'RW' },
            { id: 'cf', type: 'player', x: 50, y: 25, team: 'A', label: 'CF' },
          ],
          description: 'Starting positions — 4-3-3 formation',
          duration_ms: 2000,
        },
      ],
    };
  }
}
