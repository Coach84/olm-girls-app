/**
 * Session Block Model
 * 
 * A session is made up of ordered blocks. Each block can be:
 * - 'single': One drill, all girls together
 * - 'parallel': Multiple drills running at same time, girls split into groups
 * 
 * Parallel blocks support rotation: groups cycle through drills.
 */

import type { Drill } from '../types';

export type SplitMethod = 'random' | 'by-position' | 'custom';

export interface SessionBlock {
  id: string;
  order: number;
  type: 'single' | 'parallel';
  duration_minutes: number; // total duration for this block (including rotations)
  title?: string; // optional label e.g. "Warm Up", "Main Drills", "Game"
  
  // For single blocks
  drill?: SessionBlockDrill;
  
  // For parallel blocks
  parallel_drills?: SessionBlockDrill[];
  split_method?: SplitMethod;
  split_description?: string; // e.g. "defenders/midfielders/forwards"
  rotation: boolean; // do groups rotate through the drills?
  rotation_duration_minutes?: number; // time per rotation (e.g. 15 min each)
}

export interface SessionBlockDrill {
  id: string;
  drill_id?: string; // linked to drill library (optional for placeholder)
  drill?: Drill; // populated drill data
  title: string; // drill title or placeholder name
  is_placeholder: boolean; // true = needs a coach to volunteer
  coach_lead: string; // coach name or empty
  coach_volunteer_needed: boolean; // show as "needs volunteer"
  notes: string;
  
  // For position-based splits
  target_positions?: string[]; // e.g. ['LB','LCB','RCB','RB'] for defenders group
  target_group_name?: string; // e.g. "Defenders", "Group A"
}

export interface SessionPlan {
  id: string;
  title: string;
  theme: string;
  date: string;
  day_type: 'monday' | 'thursday' | 'other';
  blocks: SessionBlock[];
  tldr?: string;
  notes?: string;
  created_by: string;
  created_by_name: string;
  status: 'draft' | 'published' | 'completed';
  created_at: string;
  updated_at: string;
}

// Helper to create a new single block
export function createSingleBlock(order: number): SessionBlock {
  return {
    id: crypto.randomUUID(),
    order,
    type: 'single',
    duration_minutes: 15,
    rotation: false,
    drill: createBlockDrill(),
  };
}

// Helper to create a new parallel block
export function createParallelBlock(order: number, numDrills: number = 2): SessionBlock {
  return {
    id: crypto.randomUUID(),
    order,
    type: 'parallel',
    duration_minutes: 30,
    rotation: true,
    rotation_duration_minutes: 15,
    split_method: 'random',
    parallel_drills: Array.from({ length: numDrills }, () => createBlockDrill()),
  };
}

// Helper to create a block drill (or placeholder)
export function createBlockDrill(placeholder: boolean = false): SessionBlockDrill {
  return {
    id: crypto.randomUUID(),
    title: placeholder ? '⏳ Needs a drill — volunteer to lead!' : '',
    is_placeholder: placeholder,
    coach_lead: '',
    coach_volunteer_needed: placeholder,
    notes: '',
  };
}

// Generate TLDR from session plan
export function generateSessionTLDR(plan: SessionPlan): string {
  const dayLabel = plan.day_type === 'monday' ? 'Monday' : plan.day_type === 'thursday' ? 'Thursday' : '';
  const lines: string[] = [];
  
  lines.push(`⚽ *OLM Girls ${dayLabel} Training — ${plan.date}*`);
  lines.push(`🎯 Theme: ${plan.theme}`);
  lines.push('');
  
  plan.blocks.forEach((block, i) => {
    const num = `${i + 1}️⃣`;
    if (block.type === 'single' && block.drill) {
      const coach = block.drill.coach_lead ? ` — ${block.drill.coach_lead}` : '';
      const placeholder = block.drill.is_placeholder ? ' ⚠️ NEEDS COACH' : '';
      lines.push(`${num} ${block.title || block.drill.title} (${block.duration_minutes} min)${coach}${placeholder}`);
    } else if (block.type === 'parallel' && block.parallel_drills) {
      lines.push(`${num} ${block.title || 'Parallel Drills'} (${block.duration_minutes} min total${block.rotation ? `, rotate every ${block.rotation_duration_minutes} min` : ''})`);
      block.parallel_drills.forEach((d, j) => {
        const coach = d.coach_lead ? ` — ${d.coach_lead}` : '';
        const placeholder = d.is_placeholder ? ' ⚠️ NEEDS COACH' : '';
        const group = d.target_group_name ? ` [${d.target_group_name}]` : '';
        lines.push(`   ${String.fromCharCode(65 + j)}) ${d.title}${group}${coach}${placeholder}`);
      });
      if (block.rotation) {
        lines.push(`   🔄 Groups rotate every ${block.rotation_duration_minutes} min`);
      }
      if (block.split_method) {
        const splitLabel = block.split_method === 'random' ? 'Random groups' : block.split_method === 'by-position' ? 'By position' : 'Custom groups';
        lines.push(`   👥 Split: ${block.split_description || splitLabel}`);
      }
    }
  });
  
  const totalMin = plan.blocks.reduce((sum, b) => sum + b.duration_minutes, 0);
  lines.push('');
  lines.push(`⏱ Total: ${totalMin} min`);
  
  const volunteers = plan.blocks.flatMap((b) => {
    if (b.type === 'single' && b.drill?.coach_volunteer_needed) return [b.drill.title];
    if (b.type === 'parallel') return (b.parallel_drills || []).filter((d) => d.coach_volunteer_needed).map((d) => d.title);
    return [];
  });
  if (volunteers.length > 0) {
    lines.push(`\n🙋 Coaches needed for: ${volunteers.join(', ')}`);
  }
  
  lines.push('\n💪 Let\'s go! 🏴󠁧󠁢󠁳󠁣󠁴󠁿');
  
  return lines.join('\n');
}
