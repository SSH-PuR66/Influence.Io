/**
 * Twitter/X API Integration Service
 * Handles fetching analytics data, posting content, and syncing user profiles.
 * Uses Twitter API v2 for all operations.
 */

import axios, { AxiosInstance } from 'axios';
import pool from '../config/database';
import { AppError } from '../middleware/error';

interface TwitterConfig {
  bearerToken: string;
  clientId: string;
  clientSecret: string;
  callbackUrl: string;
}

class TwitterService {
  private client: AxiosInstance;
  private oauthClient: AxiosInstance;
  private config: TwitterConfig;

  constructor() {
    this.config = {
      bearerToken: process.env.TWITTER_BEARER_TOKEN || '',
      clientId: process.env.TWITTER_CLIENT_ID || '',
      clientSecret: process.env.TWITTER_CLIENT_SECRET || '',
      callbackUrl: `${process.env.CLIENT_URL}/api/twitter/callback`,
    };

    this.client = axios.create({
      baseURL: 'https://api.twitter.com/2',
      headers: {
        Authorization: `Bearer ${this.config.bearerToken}`,
        'Content-Type': 'application/json',
      },
      timeout: 15000,
    });

    this.oauthClient = axios.create({
      baseURL: 'https://api.twitter.com/2',
      headers: { 'Content-Type': 'application/json' },
      timeout: 15000,
    });
  }

  /**
   * Fetch user's Twitter profile data including follower count, following count, etc.
   * Stores the data in the analytics table for historical tracking.
   */
  async fetchUserProfile(userId: number, twitterHandle: string): Promise<any> {
    try {
      const response = await this.client.get(`/users/by/username/${twitterHandle}`, {
        params: {
          'user.fields': 'public_metrics,profile_image_url,description,created_at,verified',
        },
      });

      const userData = response.data?.data;
      if (!userData) {
        throw new AppError('Twitter profile not found', 404);
      }

      const metrics = userData.public_metrics;

      // Store in analytics table
      await pool.query(
        `INSERT INTO analytics (user_id, date, followers, following, tweets, impressions, profile_visits, mentions)
         VALUES ($1, CURRENT_DATE, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (user_id, date) DO UPDATE SET
           followers = EXCLUDED.followers,
           following = EXCLUDED.following,
           tweets = EXCLUDED.tweets,
           impressions = EXCLUDED.impressions,
           profile_visits = EXCLUDED.profile_visits,
           mentions = EXCLUDED.mentions`,
        [
          userId,
          metrics.followers_count,
          metrics.following_count,
          metrics.tweet_count,
          metrics.followers_count, // placeholder for actual impressions
          0, // profile visits
          0, // mentions
        ]
      );

      return {
        id: userData.id,
        name: userData.name,
        username: userData.username,
        description: userData.description,
        profileImageUrl: userData.profile_image_url,
        verified: userData.verified,
        followers: metrics.followers_count,
        following: metrics.following_count,
        tweets: metrics.tweet_count,
        createdAt: userData.created_at,
      };
    } catch (error: any) {
      if (error.response?.status === 429) {
        throw new AppError('Twitter API rate limit exceeded. Please try again later.', 429);
      }
      if (error.response?.status === 401) {
        throw new AppError('Twitter API authentication failed. Check your credentials.', 401);
      }
      console.error('Twitter API error:', error.message);
      throw new AppError('Failed to fetch Twitter profile', 500);
    }
  }

  /**
   * Fetch recent tweets for a user with engagement metrics.
   * Useful for importing historical data and updating post engagement scores.
   */
  async fetchUserTweets(userId: number, twitterUserId: string, maxResults: number = 100): Promise<any[]> {
    try {
      const response = await this.client.get(`/users/${twitterUserId}/tweets`, {
        params: {
          max_results: Math.min(maxResults, 100),
          'tweet.fields': 'public_metrics,created_at,conversation_id,in_reply_to_user_id',
          exclude: 'retweets,replies',
        },
      });

      const tweets = response.data?.data || [];

      // Update our posts table with fetched engagement data
      for (const tweet of tweets) {
        await pool.query(
          `UPDATE posts
           SET impressions = COALESCE(impressions, 0) + $2,
               likes = $3,
               retweets = $4,
               replies = $5,
               engagement_score = ($3 + $4 + $5)::float / NULLIF($2, 0) * 100,
               updated_at = CURRENT_TIMESTAMP
           WHERE user_id = $1 AND content LIKE '%' || $6 || '%'
           RETURNING id`,
          [
            userId,
            tweet.public_metrics?.impression_count || 0,
            tweet.public_metrics?.like_count || 0,
            tweet.public_metrics?.retweet_count || 0,
            tweet.public_metrics?.reply_count || 0,
            tweet.text?.substring(0, 50),
          ]
        );
      }

      return tweets.map((tweet: any) => ({
        twitterId: tweet.id,
        text: tweet.text,
        createdAt: tweet.created_at,
        metrics: tweet.public_metrics,
        isReply: !!tweet.in_reply_to_user_id,
      }));
    } catch (error: any) {
      console.error('Failed to fetch user tweets:', error.message);
      throw new AppError('Failed to fetch tweets from Twitter', 500);
    }
  }

  /**
   * Post a tweet/thread to Twitter on behalf of the user.
   * For threads, this creates a chain of replies.
   */
  async postTweet(accessToken: string, content: string, inReplyTo?: string): Promise<any> {
    try {
      const payload: any = { text: content };
      if (inReplyTo) {
        payload.reply = { in_reply_to_tweet_id: inReplyTo };
      }

      const response = await this.oauthClient.post('/tweets', payload, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      return {
        tweetId: response.data?.data?.id,
        text: content,
      };
    } catch (error: any) {
      console.error('Failed to post tweet:', error.message);
      throw new AppError('Failed to post to Twitter', 500);
    }
  }

  /**
   * Post a complete thread (series of tweets).
   * Each tweet after the first is posted as a reply to the previous.
   */
  async postThread(accessToken: string, tweets: string[]): Promise<any[]> {
    const results: any[] = [];
    let previousTweetId: string | undefined;

    for (const tweetContent of tweets) {
      const result = await this.postTweet(accessToken, tweetContent, previousTweetId);
      results.push(result);
      previousTweetId = result.tweetId;

      // Small delay between tweets to avoid rate limiting
      if (tweets.indexOf(tweetContent) < tweets.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }

    return results;
  }

  /**
   * Generate OAuth 2.0 authorization URL for Twitter login.
   */
  getAuthorizationUrl(state: string): string {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.config.clientId,
      redirect_uri: this.config.callbackUrl,
      scope: 'tweet.read users.read tweet.write offline.access',
      state: state,
      code_challenge_method: 'S256',
      code_challenge: 'challenge_placeholder', // In production, generate PKCE challenge
    });

    return `https://twitter.com/i/oauth2/authorize?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token.
   */
  async exchangeCodeForToken(code: string): Promise<any> {
    try {
      const response = await axios.post(
        'https://api.twitter.com/2/oauth2/token',
        new URLSearchParams({
          code,
          grant_type: 'authorization_code',
          client_id: this.config.clientId,
          redirect_uri: this.config.callbackUrl,
          code_verifier: 'verifier_placeholder', // Must match code_challenge
        }).toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          auth: {
            username: this.config.clientId,
            password: this.config.clientSecret,
          },
        }
      );

      return {
        accessToken: response.data.access_token,
        refreshToken: response.data.refresh_token,
        expiresIn: response.data.expires_in,
      };
    } catch (error: any) {
      console.error('Token exchange failed:', error.message);
      throw new AppError('Failed to exchange authorization code', 500);
    }
  }

  /**
   * Get follower growth data for analytics charts.
   */
  async getFollowerGrowth(userId: number, days: number = 30): Promise<any[]> {
    const result = await pool.query(
      `SELECT date, followers, following
       FROM analytics
       WHERE user_id = $1
         AND date >= CURRENT_DATE - ($2 || ' days')::interval
       ORDER BY date ASC`,
      [userId, days]
    );

    return result.rows;
  }

  /**
   * Refresh stored Twitter data by fetching latest profile info.
   * Designed to be called by the scheduler service.
   */
  async refreshUserData(userId: number): Promise<void> {
    const userRes = await pool.query(
      'SELECT twitter_handle FROM users WHERE id = $1 AND twitter_handle IS NOT NULL',
      [userId]
    );

    if (userRes.rows.length === 0) return;

    try {
      await this.fetchUserProfile(userId, userRes.rows[0].twitter_handle);
      console.log(`Refreshed Twitter data for user ${userId}`);
    } catch (error) {
      console.error(`Failed to refresh Twitter data for user ${userId}:`, error);
    }
  }
}

export default new TwitterService();
