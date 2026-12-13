import { describe, it, expect } from 'vitest';
import {
  formatDeadline,
  isDeadlinePassed,
  getAllowedTransitions,
  calculatePatternDeadline,
} from '../src/lib/lifecycle';

describe('Lifecycle Helpers', () => {
  describe('isDeadlinePassed', () => {
    it('returns true for past dates', () => {
      expect(isDeadlinePassed('2020-01-01T00:00:00Z')).toBe(true);
    });
    it('returns false for future dates', () => {
      const future = new Date();
      future.setFullYear(future.getFullYear() + 1);
      expect(isDeadlinePassed(future.toISOString())).toBe(false);
    });
  });

  describe('formatDeadline', () => {
    it('shows Overdue for past dates', () => {
      expect(formatDeadline('2020-01-01T00:00:00Z')).toBe('Overdue');
    });
    it('shows days for far future', () => {
      const future = new Date();
      future.setDate(future.getDate() + 3);
      expect(formatDeadline(future.toISOString())).toContain('days left');
    });
  });

  describe('getAllowedTransitions', () => {
    it('draft can go to proposed or archived', () => {
      expect(getAllowedTransitions('draft')).toContain('proposed');
      expect(getAllowedTransitions('draft')).toContain('archived');
    });
    it('proposed can go to approved or draft', () => {
      expect(getAllowedTransitions('proposed')).toContain('approved');
      expect(getAllowedTransitions('proposed')).toContain('draft');
    });
    it('approved can go to edit_proposed or archived', () => {
      expect(getAllowedTransitions('approved')).toContain('edit_proposed');
      expect(getAllowedTransitions('approved')).toContain('archived');
    });
  });

  describe('calculatePatternDeadline', () => {
    it('returns a date 5 days in the future by default', () => {
      const deadline = calculatePatternDeadline();
      const diff = new Date(deadline).getTime() - Date.now();
      // Should be roughly 5 days (allow some ms variance)
      expect(diff).toBeGreaterThan(4.9 * 24 * 60 * 60 * 1000);
      expect(diff).toBeLessThan(5.1 * 24 * 60 * 60 * 1000);
    });
  });
});

describe('Position Types', () => {
  it('FORMATION_433 has 11 positions', async () => {
    const { FORMATION_433 } = await import('../src/types');
    expect(FORMATION_433).toHaveLength(11);
  });

  it('has correct positions for 4-3-3', async () => {
    const { FORMATION_433 } = await import('../src/types');
    expect(FORMATION_433).toContain('GK');
    expect(FORMATION_433).toContain('LCB');
    expect(FORMATION_433).toContain('RCB');
    expect(FORMATION_433).toContain('LCM');
    expect(FORMATION_433).toContain('CM');
    expect(FORMATION_433).toContain('RCM');
    expect(FORMATION_433).toContain('CF');
  });

  it('every position has a label', async () => {
    const { FORMATION_433, POSITION_LABELS } = await import('../src/types');
    for (const pos of FORMATION_433) {
      expect(POSITION_LABELS[pos]).toBeDefined();
      expect(POSITION_LABELS[pos].length).toBeGreaterThan(0);
    }
  });

  it('defensive and attacking coords exist for all positions', async () => {
    const { FORMATION_433, FORMATION_DEFENSIVE, FORMATION_ATTACKING } = await import('../src/types');
    for (const pos of FORMATION_433) {
      expect(FORMATION_DEFENSIVE[pos]).toBeDefined();
      expect(FORMATION_DEFENSIVE[pos].x).toBeGreaterThanOrEqual(0);
      expect(FORMATION_ATTACKING[pos]).toBeDefined();
      expect(FORMATION_ATTACKING[pos].x).toBeGreaterThanOrEqual(0);
    }
  });
});
