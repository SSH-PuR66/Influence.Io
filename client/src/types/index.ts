export interface User {
  id: number;
  email: string;
  username: string | null;
  full_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  twitter_handle: string | null;
  subscription_tier: 'free' | 'pro' | 'enterprise';
  subscription_status: 'inactive' | 'active' | 'canceled' | 'past_due';
  ai_credits_used: number;
  ai_credits_limit: number;
  email_verified: boolean;
  role: 'user' | 'admin' | 'moderator';
  last_login: string | null;
  created_at: string;
}

export interface Post {
  id: number;
  user_id: number;
  title: string | null;
  content: string;
  platform: 'twitter' | 'linkedin' | 'instagram';
  status: 'draft' | 'scheduled' | 'published' | 'archived';
  scheduled_at: string | null;
  published_at: string | null;
  engagement_score: number;
  impressions: number;
  likes: number;
  retweets: number;
  replies: number;
  bookmarks: number;
  thread_count: number;
  tags: string[] | null;
  is_ai_generated: boolean;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: number;
  user_id: number;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  data: any;
  created_at: string;
}

export interface Subscription {
  id: number;
  user_id: number;
  stripe_subscription_id: string;
  stripe_price_id: string;
  status: string;
  current_period_start: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  amount: number;
  currency: string;
  created_at: string;
}

export interface DashboardStats {
  user: Partial<User>;
  stats: {
    total_posts: number;
    published: number;
    drafts: number;
    scheduled: number;
    avg_engagement: number;
    total_likes: number;
    total_retweets: number;
    total_impressions: number;
  };
  recentActivity: Partial<Post>[];
  aiCredits: {
    ai_credits_used: number;
    ai_credits_limit: number;
  };
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  message?: string;
}

export interface Plan {
  name: string;
  priceId: string;
  amount: number;
}

export interface AdminUser extends User {
  ai_credits_limit: number;
  is_active: boolean;
}

export interface AdminStats {
  users: {
    total_users: number;
    free_users: number;
    pro_users: number;
    enterprise_users: number;
    active_users: number;
    verified_users: number;
  };
  posts: {
    total_posts: number;
    published_posts: number;
    ai_posts: number;
    total_impressions: number;
    avg_engagement: number;
  };
  revenue: {
    byPlan: Array<{ subscription_tier: string; count: number; monthly_revenue: number }>;
    totalMonthly: number;
  };
}

export interface EngagementDataPoint {
  date: string;
  posts: number;
  impressions: number;
  likes: number;
  retweets: number;
  replies: number;
}