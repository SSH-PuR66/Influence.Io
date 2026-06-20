import {
  sanitizeInput,
  truncate,
  formatDate,
  formatNumber,
  slugify,
  isValidEmail,
  isValidPassword,
  generateRandomString,
  calculateEngagementRate,
  getTimeAgo,
} from '../../src/utils/helpers';

describe('Utility Helpers', () => {
  describe('sanitizeInput', () => {
    it('should escape HTML entities', () => {
      expect(sanitizeInput('<script>alert("xss")</script>')).toBe(
        '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
      );
    });

    it('should escape ampersands', () => {
      expect(sanitizeInput('foo & bar')).toBe('foo &amp; bar');
    });

    it('should return empty string for empty input', () => {
      expect(sanitizeInput('')).toBe('');
    });
  });

  describe('truncate', () => {
    it('should not truncate short strings', () => {
      expect(truncate('hello', 10)).toBe('hello');
    });

    it('should truncate long strings with ellipsis', () => {
      expect(truncate('hello world this is a long string', 15)).toBe('hello world ...');
    });

    it('should handle exact length', () => {
      expect(truncate('hello', 5)).toBe('hello');
    });
  });

  describe('formatNumber', () => {
    it('should format millions', () => {
      expect(formatNumber(1500000)).toBe('1.5M');
    });

    it('should format thousands', () => {
      expect(formatNumber(1500)).toBe('1.5K');
    });

    it('should return string for small numbers', () => {
      expect(formatNumber(42)).toBe('42');
    });

    it('should handle zero', () => {
      expect(formatNumber(0)).toBe('0');
    });
  });

  describe('slugify', () => {
    it('should convert to lowercase', () => {
      expect(slugify('Hello World')).toBe('hello-world');
    });

    it('should remove special characters', () => {
      expect(slugify('Hello, World! @#$')).toBe('hello-world');
    });

    it('should handle multiple spaces', () => {
      expect(slugify('hello   world')).toBe('hello-world');
    });
  });

  describe('isValidEmail', () => {
    it('should validate correct emails', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('user.name+tag@domain.co')).toBe(true);
    });

    it('should reject invalid emails', () => {
      expect(isValidEmail('notanemail')).toBe(false);
      expect(isValidEmail('missing@domain')).toBe(false);
      expect(isValidEmail('@nouser.com')).toBe(false);
    });
  });

  describe('isValidPassword', () => {
    it('should validate strong passwords', () => {
      expect(isValidPassword('Password1')).toBe(true);
      expect(isValidPassword('StrongPass99')).toBe(true);
    });

    it('should reject weak passwords', () => {
      expect(isValidPassword('short')).toBe(false);
      expect(isValidPassword('alllowercase1')).toBe(false);
      expect(isValidPassword('NOUPPERCASE1')).toBe(false);
      expect(isValidPassword('NoNumberHere')).toBe(false);
    });
  });

  describe('generateRandomString', () => {
    it('should generate string of specified length', () => {
      expect(generateRandomString(10)).toHaveLength(10);
      expect(generateRandomString(32)).toHaveLength(32);
    });

    it('should generate different strings', () => {
      const a = generateRandomString(20);
      const b = generateRandomString(20);
      expect(a).not.toBe(b);
    });
  });

  describe('calculateEngagementRate', () => {
    it('should calculate engagement rate', () => {
      const rate = calculateEngagementRate(100, 50, 25, 10000);
      expect(rate).toBe(1.75);
    });

    it('should return 0 for zero impressions', () => {
      expect(calculateEngagementRate(100, 50, 25, 0)).toBe(0);
    });
  });

  describe('getTimeAgo', () => {
    it('should return "just now" for recent dates', () => {
      expect(getTimeAgo(new Date())).toBe('just now');
    });

    it('should return minutes ago', () => {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      expect(getTimeAgo(fiveMinutesAgo)).toBe('5 minutes ago');
    });

    it('should return hours ago', () => {
      const threeHoursAgo = new Date(Date.now() - 3 * 3600 * 1000);
      expect(getTimeAgo(threeHoursAgo)).toBe('3 hours ago');
    });

    it('should return days ago', () => {
      const twoDaysAgo = new Date(Date.now() - 2 * 86400 * 1000);
      expect(getTimeAgo(twoDaysAgo)).toBe('2 days ago');
    });
  });
});