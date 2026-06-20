import OpenAI from 'openai';
import pool from '../config/database';
import { AppError } from '../middleware/error';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const TONE_PRESETS: Record<string, string> = {
  viral: 'highly engaging, controversial, thought-provoking, uses hooks and curiosity gaps',
  professional: 'authoritative, data-driven, polished, thought leadership',
  casual: 'conversational, relatable, friendly, uses emojis sparingly',
  educational: 'informative, clear, structured, uses examples',
  humorous: 'witty, uses wordplay, self-deprecating humor, relatable observations',
  motivational: 'inspiring, action-oriented, uses storytelling, emotionally resonant',
};

export const generateThread = async (topic: string, tone: string = 'professional', userId?: number) => {
  // Check AI credits if user is provided
  if (userId) {
    const userRes = await pool.query(
      'SELECT ai_credits_used, ai_credits_limit, subscription_tier FROM users WHERE id = $1',
      [userId]
    );
    if (userRes.rows.length === 0) {
      throw new AppError('User not found', 404);
    }

    const { ai_credits_used, ai_credits_limit, subscription_tier } = userRes.rows[0];
    if (subscription_tier === 'free' && ai_credits_used >= ai_credits_limit) {
      throw new AppError(
        `AI credit limit reached (${ai_credits_used}/${ai_credits_limit}). Upgrade to Pro for unlimited usage.`,
        403
      );
    }
  }

  const toneDescription = TONE_PRESETS[tone] || TONE_PRESETS.professional;

  const prompt = `You are a world-class social media strategist. Write a viral Twitter/X thread about: "${topic}".

Tone: ${toneDescription}
Requirements:
- 5-8 tweets in the thread
- Each tweet should be under 280 characters
- Start with a powerful hook tweet
- Use line breaks for readability
- Include a call-to-action in the last tweet
- Number each tweet like "1/" "2/" etc.

Format as a numbered list of tweets:`;

  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'system',
          content: 'You are a viral content strategist who specializes in creating engaging Twitter/X threads that get high engagement.',
        },
        { role: 'user', content: prompt },
      ],
      max_tokens: 800,
      temperature: 0.8,
    });

    const content = completion.choices[0]?.message?.content || '';

    // Increment AI credits
    if (userId) {
      await pool.query(
        'UPDATE users SET ai_credits_used = ai_credits_used + 1 WHERE id = $1',
        [userId]
      );
    }

    return content;
  } catch (error: any) {
    console.error('OpenAI Error:', error.message);
    throw new AppError('AI generation failed. Please try again.', 500);
  }
};

export const generateHook = async (topic: string, userId?: number) => {
  if (userId) {
    const userRes = await pool.query(
      'SELECT ai_credits_used, ai_credits_limit, subscription_tier FROM users WHERE id = $1',
      [userId]
    );
    if (userRes.rows.length === 0) throw new AppError('User not found', 404);
    const { ai_credits_used, ai_credits_limit, subscription_tier } = userRes.rows[0];
    if (subscription_tier === 'free' && ai_credits_used >= ai_credits_limit) {
      throw new AppError(`AI credit limit reached. Upgrade to Pro for unlimited usage.`, 403);
    }
  }

  const completion = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: 'You write irresistible Twitter/X hook tweets that stop the scroll.',
      },
      {
        role: 'user',
        content: `Write 5 variations of a hook tweet for a thread about: "${topic}". Each hook must be under 280 characters and compel the reader to keep reading. Format as a numbered list.`,
      },
    ],
    max_tokens: 400,
    temperature: 0.9,
  });

  const content = completion.choices[0]?.message?.content || '';

  if (userId) {
    await pool.query('UPDATE users SET ai_credits_used = ai_credits_used + 1 WHERE id = $1', [userId]);
  }

  return content;
};

export const improveContent = async (content: string, userId?: number) => {
  if (userId) {
    const userRes = await pool.query(
      'SELECT ai_credits_used, ai_credits_limit, subscription_tier FROM users WHERE id = $1',
      [userId]
    );
    if (userRes.rows.length === 0) throw new AppError('User not found', 404);
    const { ai_credits_used, ai_credits_limit, subscription_tier } = userRes.rows[0];
    if (subscription_tier === 'free' && ai_credits_used >= ai_credits_limit) {
      throw new AppError(`AI credit limit reached. Upgrade to Pro for unlimited usage.`, 403);
    }
  }

  const completion = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: 'You are an expert copywriter who improves social media content for maximum engagement.',
      },
      {
        role: 'user',
        content: `Improve this tweet/thread content for maximum engagement. Keep the same topic and tone but make it more compelling:\n\n${content}`,
      },
    ],
    max_tokens: 800,
    temperature: 0.7,
  });

  const improved = completion.choices[0]?.message?.content || '';

  if (userId) {
    await pool.query('UPDATE users SET ai_credits_used = ai_credits_used + 1 WHERE id = $1', [userId]);
  }

  return improved;
};

export const analyzeSentiment = async (content: string) => {
  const completion = await openai.chat.completions.create({
    model: 'gpt-4',
    messages: [
      {
        role: 'system',
        content: 'You are a sentiment analysis tool. Respond with a JSON object only.',
      },
      {
        role: 'user',
        content: `Analyze the sentiment and viral potential of this content. Return JSON with: { "sentiment": "positive/negative/neutral", "viral_score": 0-100, "improvements": ["suggestion1", "suggestion2"] }\n\nContent: ${content}`,
      },
    ],
    max_tokens: 200,
    temperature: 0.3,
  });

  const response = completion.choices[0]?.message?.content || '{}';
  try {
    return JSON.parse(response);
  } catch {
    return { sentiment: 'neutral', viral_score: 50, improvements: [] };
  }
};
