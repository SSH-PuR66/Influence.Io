import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users, TrendingUp, MessageSquare, CreditCard,
  Zap, ArrowUpRight, Clock, FileText
} from 'lucide-react';
import AnalyticsChart from './AnalyticsChart';
import ThreadEditor from './ThreadEditor';
import { analyticsAPI, subAPI, postAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import clsx from 'clsx';
import type { DashboardStats, Post } from '../types';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentPosts, setRecentPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashboardRes, postsRes] = await Promise.all([
          analyticsAPI.getDashboard(),
          postAPI.getAll({ limit: 5 }),
        ]);
        setStats(dashboardRes.data);
        setRecentPosts(postsRes.data.posts);
      } catch (err) {
        console.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const statCards = [
    {
      label: 'Total Posts',
      value: stats?.stats?.total_posts || '0',
      change: `+${stats?.stats?.published || 0} published`,
      icon: <FileText className="h-5 w-5 text-blue-500" />,
      bgColor: 'bg-blue-50',
    },
    {
      label: 'Engagement Rate',
      value: stats?.stats?.avg_engagement ? `${Number(stats.stats.avg_engagement).toFixed(1)}%` : '0%',
      change: 'Based on all posts',
      icon: <TrendingUp className="h-5 w-5 text-green-500" />,
      bgColor: 'bg-green-50',
    },
    {
      label: 'Total Impressions',
      value: formatNumber(Number(stats?.stats?.total_impressions || 0)),
      change: 'All time',
      icon: <Users className="h-5 w-5 text-purple-500" />,
      bgColor: 'bg-purple-50',
    },
    {
      label: 'AI Credits',
      value: `${stats?.aiCredits?.ai_credits_used || 0}/${stats?.aiCredits?.ai_credits_limit || 5}`,
      change: user?.subscription_tier === 'free' ? 'Upgrade for unlimited' : 'Unlimited',
      icon: <Zap className="h-5 w-5 text-yellow-500" />,
      bgColor: 'bg-yellow-50',
      action: user?.subscription_tier === 'free' ? () => navigate('/billing') : undefined,
    },
  ];

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card h-28 bg-gray-100" />
          ))}
        </div>
        <div className="card h-80 bg-gray-100" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.full_name || user?.username || 'Creator'}
          </h1>
          <p className="text-gray-500 mt-1">Here's what's happening with your content today.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/posts" className="btn-secondary text-sm">
            <FileText className="h-4 w-4" /> View Posts
          </Link>
          {user?.subscription_tier === 'free' && (
            <Link to="/billing" className="btn-primary text-sm">
              <CreditCard className="h-4 w-4" /> Upgrade Plan
            </Link>
          )}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <div
            key={i}
            onClick={stat.action}
            className={clsx(
              'card flex items-center gap-4 transition-all duration-200',
              stat.action && 'cursor-pointer hover:shadow-md hover:border-brand-200'
            )}
          >
            <div className={clsx('p-3 rounded-full', stat.bgColor)}>
              {stat.icon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm text-gray-500 font-medium">{stat.label}</div>
              <div className="text-xl font-bold text-gray-900">{stat.value}</div>
              <div className="text-xs text-gray-400 mt-0.5">{stat.change}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Main content grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Chart */}
          <AnalyticsChart />

          {/* Recent Posts */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title mb-0">Recent Posts</h3>
              <Link to="/posts" className="text-sm text-brand-600 hover:underline flex items-center gap-1">
                View all <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="space-y-3">
              {recentPosts.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <FileText className="h-12 w-12 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">No posts yet. Create your first post!</p>
                  <Link to="/posts/new" className="btn-primary text-sm mt-4 inline-flex">
                    Create Post
                  </Link>
                </div>
              ) : (
                recentPosts.map((post) => (
                  <div
                    key={post.id}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="h-10 w-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                        {post.is_ai_generated ? (
                          <Zap className="h-4 w-4 text-yellow-500" />
                        ) : (
                          <MessageSquare className="h-4 w-4 text-gray-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-sm text-gray-900 truncate">
                          {post.title || post.content.substring(0, 50) + '...'}
                        </div>
                        <div className="text-xs text-gray-400 flex items-center gap-2 mt-0.5">
                          <Clock className="h-3 w-3" />
                          {new Date(post.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                      {post.status === 'published' && <span className="badge-green">Published</span>}
                      {post.status === 'draft' && <span className="badge-blue">Draft</span>}
                      {post.status === 'scheduled' && <span className="badge-yellow">Scheduled</span>}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* AI Thread Editor */}
          <ThreadEditor />

          {/* Quick Stats */}
          <div className="card">
            <h3 className="section-title">Content Breakdown</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Published</span>
                <span className="text-sm font-semibold">{stats?.stats?.published || 0}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full transition-all duration-500"
                  style={{
                    width: `${stats?.stats?.total_posts ? ((stats.stats.published / stats.stats.total_posts) * 100) : 0}%`,
                  }}
                />
              </div>

              <div className="flex items-center justify-between mt-3">
                <span className="text-sm text-gray-600">Drafts</span>
                <span className="text-sm font-semibold">{stats?.stats?.drafts || 0}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                  style={{
                    width: `${stats?.stats?.total_posts ? ((stats.stats.drafts / stats.stats.total_posts) * 100) : 0}%`,
                  }}
                />
              </div>

              <div className="flex items-center justify-between mt-3">
                <span className="text-sm text-gray-600">Scheduled</span>
                <span className="text-sm font-semibold">{stats?.stats?.scheduled || 0}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-yellow-500 h-2 rounded-full transition-all duration-500"
                  style={{
                    width: `${stats?.stats?.total_posts ? ((stats.stats.scheduled / stats.stats.total_posts) * 100) : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
}

export default Dashboard;