import { generateThread, generateHook, improveContent, analyzeSentiment } from '../../src/services/aiService';

// Mock the database
jest.mock('../../src/config/database', () => ({
  __esModule: true,
  default: {
    query: jest.fn(),
  },
}));

// Mock OpenAI
jest.mock('openai', () => {
  return {
    __esModule: true,
    default: class MockOpenAI {
      chat = {
        completions: {
          create: jest.fn().mockResolvedValue({
            choices: [{ message: { content: '1/ Thread tweet about AI\n2/ AI is changing everything\n3/ Here is why...' } }],
          }),
        },
      };
    },
  };
});

describe('AI Service', () => {
  describe('generateThread', () => {
    it('should throw error if user has exceeded free tier credits', async () => {
      const pool = require('../../src/config/database').default;
      pool.query.mockResolvedValue({
        rows: [{ ai_credits_used: 5, ai_credits_limit: 5, subscription_tier: 'free' }],
      });

      await expect(generateThread('test topic', 'professional', 1)).rejects.toThrow();
    });

    it('should allow pro users unlimited generation', async () => {
      const pool = require('../../src/config/database').default;
      pool.query
        .mockResolvedValueOnce({
          rows: [{ ai_credits_used: 100, ai_credits_limit: 999, subscription_tier: 'pro' }],
        })
        .mockResolvedValueOnce({}); // increment credits

      const result = await generateThread('test topic', 'professional', 1);
      expect(result).toContain('Thread');
    });

    it('should work without userId (no credit check)', async () => {
      const result = await generateThread('test topic', 'viral');
      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
    });
  });

  describe('generateHook', () => {
    it('should generate hook variations', async () => {
      const result = await generateHook('AI startup tips');
      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
    });
  });

  describe('improveContent', () => {
    it('should improve existing content', async () => {
      const result = await improveContent('Some basic tweet content');
      expect(result).toBeDefined();
      expect(typeof result).toBe('string');
    });
  });

  describe('analyzeSentiment', () => {
    it('should return sentiment analysis object', async () => {
      // Override mock for this test
      const OpenAI = require('openai').default;
      const mockCreate = jest.fn().mockResolvedValue({
        choices: [{
          message: {
            content: JSON.stringify({
              sentiment: 'positive',
              viral_score: 75,
              improvements: ['Add a hook', 'Use more emojis'],
            }),
          },
        }],
      });
      OpenAI.prototype.chat.completions.create = mockCreate;

      const result = await analyzeSentiment('Great content about AI!');
      expect(result).toHaveProperty('sentiment');
      expect(result).toHaveProperty('viral_score');
      expect(result).toHaveProperty('improvements');
    });
  });
});