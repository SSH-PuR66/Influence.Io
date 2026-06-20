/**
 * Database Seed Script
 * Populates the database with sample data for development and demo purposes.
 * Run with: npx ts-node src/seed.ts
 */

import bcrypt from 'bcryptjs';
import pool from './config/database';

const SEED_USERS = [
  {
    email: 'admin@influence.io',
    password: 'Admin123!',
    username: 'admin',
    full_name: 'Admin User',
    role: 'admin',
    subscription_tier: 'enterprise',
    subscription_status: 'active',
    email_verified: true,
    bio: 'Platform administrator. Managing Influence.io operations.',
    twitter_handle: 'influenceio_admin',
    avatar_url: null,
    ai_credits_used: 0,
    ai_credits_limit: 9999,
  },
  {
    email: 'creator@influence.io',
    password: 'Creator123!',
    username: 'procreator',
    full_name: 'Sarah Chen',
    role: 'user',
    subscription_tier: 'pro',
    subscription_status: 'active',
    email_verified: true,
    bio: 'Content strategist and social media expert. Helping creators grow their audience with data-driven strategies.',
    twitter_handle: 'sarahcreates',
    avatar_url: null,
    ai_credits_used: 47,
    ai_credits_limit: 9999,
  },
  {
    email: 'starter@influence.io',
    password: 'Starter123!',
    username: 'newbie',
    full_name: 'Alex Rivera',
    role: 'user',
    subscription_tier: 'free',
    subscription_status: 'inactive',
    email_verified: true,
    bio: 'Aspiring content creator. Just getting started on my journey!',
    twitter_handle: 'alexcreates',
    avatar_url: null,
    ai_credits_used: 2,
    ai_credits_limit: 5,
  },
  {
    email: 'enterprise@influence.io',
    password: 'Enterprise123!',
    username: 'brandco',
    full_name: 'Brand Co.',
    role: 'user',
    subscription_tier: 'enterprise',
    subscription_status: 'active',
    email_verified: true,
    bio: 'Digital marketing agency. We manage 50+ creator accounts.',
    twitter_handle: 'brandco',
    avatar_url: null,
    ai_credits_used: 230,
    ai_credits_limit: 9999,
  },
  {
    email: 'moderator@influence.io',
    password: 'Mod123!',
    username: 'mod_jane',
    full_name: 'Jane Doe',
    role: 'moderator',
    subscription_tier: 'pro',
    subscription_status: 'active',
    email_verified: true,
    bio: 'Community moderator. Keeping the platform safe and helpful.',
    twitter_handle: null,
    avatar_url: null,
    ai_credits_used: 12,
    ai_credits_limit: 9999,
  },
];

const generatePosts = (userId: number, count: number) => {
  const topics = [
    { title: 'The Future of AI in Content Creation', content: 'AI is revolutionizing how creators think about content. Here are 5 ways it will change everything:\n\n1/ AI-assisted brainstorming will become the norm\n2/ Personalized content at scale\n3/ Real-time optimization of publish timing\n4/ Automated A/B testing of headlines\n5/ Predictive engagement scoring', tags: ['ai', 'content-creation', 'future'] },
    { title: 'How I Grew from 0 to 10K Followers', content: '6 months ago I had 200 followers. Today I have 10,000. Here\'s exactly what I did:\n\n1/ Picked a niche (AI/tech) and stuck with it\n2/ Posted 3x daily threads\n3/ Engaged with every reply in the first hour\n4/ Used data to find my best posting times\n5/ Collaborated with 5 other creators in my niche', tags: ['growth', 'twitter', 'strategy'] },
    { title: 'The 3-3-3 Rule for Viral Threads', content: 'After analyzing 1,000+ viral threads, I found a pattern:\n\nHook (first tweet): Must create a knowledge gap\nBody (middle tweets): 3-5 actionable insights\nCTA (last tweet): Clear next step\n\nExample of a perfect hook: "Most people think X is true. They\'re wrong. Here\'s why:"', tags: ['viral', 'strategy', 'threads'] },
    { title: 'Tools Every Creator Needs in 2024', content: 'My top 10 tools for content creation:\n\n1. ChatGPT - for ideation\n2. Notion - for content calendar\n3. Canva - for visuals\n4. Buffer - for scheduling\n5. SparkToro - for audience research\n6. Typefully - for thread drafting\n7. Typefully - for thread analytics\n8. Substack - for newsletter\n9. Gumroad - for digital products\n10. Calendly - for collabs', tags: ['tools', 'productivity', '2024'] },
    { title: 'Why Most Creator Brands Fail', content: 'I\'ve seen 100s of creators try to build a personal brand. Most fail for 3 reasons:\n\n1/ They try to be everything to everyone\n2/ They focus on vanity metrics, not real impact\n3/ They don\'t have a monetization strategy from day 1\n\nThe fix: Pick one topic, one audience, one revenue stream. Master it.', tags: ['branding', 'mistakes', 'advice'] },
  ];

  const posts = [];
  const statuses: Array<'draft' | 'scheduled' | 'published'> = ['published', 'published', 'published', 'draft', 'scheduled'];

  for (let i = 0; i < count; i++) {
    const topic = topics[i % topics.length];
    const daysAgo = Math.floor(Math.random() * 90);
    const date = new Date(Date.now() - daysAgo * 86400000);
    const impressions = Math.floor(Math.random() * 50000) + 1000;
    const likes = Math.floor(impressions * (Math.random() * 0.05 + 0.01));
    const retweets = Math.floor(likes * (Math.random() * 0.3 + 0.1));
    const replies = Math.floor(likes * (Math.random() * 0.2 + 0.05));
    const bookmarks = Math.floor(likes * (Math.random() * 0.15 + 0.05));

    posts.push({
      user_id: userId,
      title: topic.title,
      content: topic.content,
      platform: 'twitter',
      status: statuses[i % statuses.length],
      scheduled_at: statuses[i % statuses.length] === 'scheduled'
        ? new Date(Date.now() + (i + 1) * 86400000).toISOString()
        : null,
      published_at: statuses[i % statuses.length] === 'published' ? date.toISOString() : null,
      engagement_score: impressions > 0
        ? parseFloat((((likes + retweets + replies) / impressions) * 100).toFixed(2))
        : 0,
      impressions,
      likes,
      retweets,
      replies,
      bookmarks,
      thread_count: Math.floor(Math.random() * 8) + 1,
      tags: topic.tags,
      is_ai_generated: Math.random() > 0.5,
      created_at: date.toISOString(),
    });
  }

  return posts;
};

const generateAnalytics = (userId: number) => {
  const analytics = [];
  for (let i = 90; i >= 0; i--) {
    const date = new Date(Date.now() - i * 86400000);
    analytics.push({
      user_id: userId,
      date: date.toISOString().split('T')[0],
      followers: Math.floor(1000 + (90 - i) * 50 + Math.random() * 200),
      following: Math.floor(200 + Math.random() * 100),
      tweets: Math.floor(Math.random() * 5) + 1,
      impressions: Math.floor(Math.random() * 10000) + 500,
      profile_visits: Math.floor(Math.random() * 500) + 50,
      mentions: Math.floor(Math.random() * 20),
    });
  }
  return analytics;
};

const generateNotifications = (userId: number) => {
  return [
    { user_id: userId, type: 'post', title: 'Post Published', message: 'Your thread "The Future of AI" has been published successfully.', is_read: true },
    { user_id: userId, type: 'ai', title: 'AI Credits Low', message: 'You have used 80% of your monthly AI credits. Consider upgrading for unlimited access.', is_read: false },
    { user_id: userId, type: 'billing', title: 'Payment Received', message: 'Your Pro subscription payment of $29.00 has been processed successfully.', is_read: true },
    { user_id: userId, type: 'post', title: 'Viral Thread!', message: 'Your post "How I Grew from 0 to 10K" reached 5,000 impressions!', is_read: false },
    { user_id: userId, type: 'system', title: 'New Feature: Content Calendar', message: 'We\'ve launched a new Content Calendar feature. Schedule your posts for optimal engagement.', is_read: false },
  ];
};

const seed = async () => {
  console.log('🌱 Seeding database...');

  // Clear existing data (in reverse dependency order)
  await pool.query('DELETE FROM audit_logs');
  await pool.query('DELETE FROM notifications');
  await pool.query('DELETE FROM analytics');
  await pool.query('DELETE FROM posts');
  await pool.query('DELETE FROM subscriptions');
  await pool.query('DELETE FROM users');
  console.log('  Cleared existing data');

  // Insert users
  for (const userData of SEED_USERS) {
    const passwordHash = await bcrypt.hash(userData.password, 12);
    await pool.query(
      `INSERT INTO users (email, password_hash, username, full_name, role, subscription_tier,
         subscription_status, email_verified, bio, twitter_handle, ai_credits_used, ai_credits_limit)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        userData.email, passwordHash, userData.username, userData.full_name, userData.role,
        userData.subscription_tier, userData.subscription_status, userData.email_verified,
        userData.bio, userData.twitter_handle, userData.ai_credits_used, userData.ai_credits_limit,
      ]
    );
    console.log(`  ✅ User: ${userData.email} (${userData.role})`);
  }

  // Get inserted user IDs
  const usersResult = await pool.query('SELECT id, email FROM users ORDER BY id');
  const users = usersResult.rows;

  // Insert posts for non-admin users
  let totalPosts = 0;
  for (const user of users) {
    if (user.email === 'admin@influence.io') continue;
    const postCount = user.email.includes('enterprise') ? 25 : user.email.includes('pro') ? 15 : 5;
    const posts = generatePosts(user.id, postCount);

    for (const post of posts) {
      await pool.query(
        `INSERT INTO posts (user_id, title, content, platform, status, scheduled_at, published_at,
           engagement_score, impressions, likes, retweets, replies, bookmarks, thread_count, tags,
           is_ai_generated, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
        [
          post.user_id, post.title, post.content, post.platform, post.status,
          post.scheduled_at, post.published_at, post.engagement_score,
          post.impressions, post.likes, post.retweets, post.replies, post.bookmarks,
          post.thread_count, post.tags, post.is_ai_generated, post.created_at,
        ]
      );
      totalPosts++;
    }
  }
  console.log(`  ✅ Inserted ${totalPosts} posts`);

  // Insert analytics for pro and enterprise users
  let totalAnalytics = 0;
  for (const user of users) {
    if (user.email === 'admin@influence.io' || user.email === 'starter@influence.io') continue;
    const analytics = generateAnalytics(user.id);
    for (const entry of analytics) {
      await pool.query(
        `INSERT INTO analytics (user_id, date, followers, following, tweets, impressions, profile_visits, mentions)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [entry.user_id, entry.date, entry.followers, entry.following, entry.tweets,
         entry.impressions, entry.profile_visits, entry.mentions]
      );
      totalAnalytics++;
    }
  }
  console.log(`  ✅ Inserted ${totalAnalytics} analytics entries`);

  // Insert notifications for all users
  let totalNotifications = 0;
  for (const user of users) {
    const notifications = generateNotifications(user.id);
    for (const notif of notifications) {
      await pool.query(
        `INSERT INTO notifications (user_id, type, title, message, is_read)
         VALUES ($1, $2, $3, $4, $5)`,
        [notif.user_id, notif.type, notif.title, notif.message, notif.is_read]
      );
      totalNotifications++;
    }
  }
  console.log(`  ✅ Inserted ${totalNotifications} notifications`);

  console.log('\n✨ Seed completed successfully!');
  console.log(`\nLogin credentials:`);
  console.log('  Admin:     admin@influence.io / Admin123!');
  console.log('  Pro User:  creator@influence.io / Creator123!');
  console.log('  Free User: starter@influence.io / Starter123!');
  console.log('  Enterprise: enterprise@influence.io / Enterprise123!');
  console.log('  Moderator: moderator@influence.io / Mod123!');

  await pool.end();
  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
