import { describe, it, expect } from 'vitest';
import { moderateContent, containsPersonalInfo } from '../src/services/moderation';

describe('Content Moderation', () => {
  describe('moderateContent (local fallback)', () => {
    it('approves clean content', async () => {
      const result = await moderateContent('Great training session today!');
      expect(result.approved).toBe(true);
    });

    it('blocks profanity', async () => {
      const result = await moderateContent('That was a shit drill');
      expect(result.approved).toBe(false);
      expect(result.reason).toContain('inappropriate language');
    });

    it('blocks phone numbers', async () => {
      const result = await moderateContent('Call me on 07912345678');
      expect(result.approved).toBe(false);
      expect(result.reason).toContain('personal information');
    });

    it('blocks email addresses', async () => {
      const result = await moderateContent('Email me at test@example.com');
      expect(result.approved).toBe(false);
      expect(result.reason).toContain('personal information');
    });

    it('approves football coaching feedback', async () => {
      const result = await moderateContent(
        'The passing drill was really good. I think we should work more on first touch next time.'
      );
      expect(result.approved).toBe(true);
    });

    it('approves constructive criticism', async () => {
      const result = await moderateContent(
        'The transition drill was confusing. Maybe we should simplify it next time.'
      );
      expect(result.approved).toBe(true);
    });
  });

  describe('containsPersonalInfo', () => {
    it('detects UK phone numbers', () => {
      expect(containsPersonalInfo('Call 07912345678').hasPersonalInfo).toBe(true);
      expect(containsPersonalInfo('Call 07912345678').type).toBe('phone number');
    });

    it('detects email addresses', () => {
      expect(containsPersonalInfo('email@test.com').hasPersonalInfo).toBe(true);
      expect(containsPersonalInfo('email@test.com').type).toBe('email address');
    });

    it('detects UK postcodes', () => {
      expect(containsPersonalInfo('I live at G12 8QQ').hasPersonalInfo).toBe(true);
      expect(containsPersonalInfo('I live at G12 8QQ').type).toBe('postcode');
    });

    it('does not flag normal text', () => {
      expect(containsPersonalInfo('Great session!').hasPersonalInfo).toBe(false);
    });
  });
});
