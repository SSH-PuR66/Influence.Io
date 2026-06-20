import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { authAPI, postAPI, analyticsAPI } from '../services/api';
import {
  User as UserIcon, MapPin, Calendar, Link as LinkIcon,
  Twitter, FileText, TrendingUp, Users, Eye,
  Heart, Repeat, MessageCircle, Bookmark
} from 'lucide-react';
import type { User, Post, DashboardStats } from '../types';
import clsx from 'clsx';

const Profile: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'posts' | 'analytics'>('posts');

  useEffect(() => {
    const fetchProfileData = async () => {
      setLoading(true);
      try {
        if (userId) {
          // Fetch another user's profile (admin view)
          // In a full implementation, this would call an admin API
        } else {
          // Fetch current user's profile
          const [meRes, postsRes, dashRes] = await Promise.all([
            authAPI.getMe(),
            postAPI.getAll({ limit: 10 }),
            analyticsAPI.getDashboard(),
          ]);
          setUser(meRes.data.user);
          setPosts(postsRes.data.posts);
          setStats(dashRes.data);
        }
      } catch (err) {
        console.error('Failed to load profile');
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [userId]);

  const statItems = [
    {
      label: 'Posts',
      value: stats?.stats?.total_posts || 0,
      icon: <FileText className="h-4 w-4 text-blue-500" />,
    },
    {
      label: 'Impressions',
      value: formatNumber(Number(stats?.stats?.total_impressions || 0)),
      icon: <Eye className="h-4 w-4 text-purple-500" />,
    },
    {
      label: 'Likes',
      value: formatNumber(Number(stats?.stats?.total_likes || 0)),
      icon: <Heart className="h-4 w-4 text-red-500" />,
    },
    {
      label: 'Retweets',
      value: formatNumber(Number(stats?.stats?.total_retweets || 0)),
      icon: <Repeat className="h-4 w-4 text-green-500" />,
    },
  ];

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto animate-pulse space-y-6">
        <div className="card h-48 bg-gray-100" />
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="card h-20 bg-gray-100" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto animate-fade-in">
      {/* Profile header */}
      <div className="card">
        <div className="h-32 bg-gradient-to-r from-brand-500 to-indigo-500 rounded-t-xl -mx-6 -mt-6 mb-4" />
        <div className="flex items-start gap-4 -mt-12">
          <div className="h-24 w-24 bg-white rounded-full border-4 border-white shadow-md flex items-center justify-center flex-shrink-0">
            <span className="text-3xl font-bold text-brand-600">
              {user?.full_name?.[0] || user?.email?.[0] || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0 pt-10">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-bold text-gray-900">
                {user?.full_name || user?.username || 'User'}
              </h1>
              {user?.subscription_tier !== 'free' && (
                <span className="badge-blue text-[10px]">{user?.subscription_tier}</span>
              )}
              {user?.email_verified && (
                <span className="badge-green text-[10px]">Verified</span>
              )}
            </div>
            <p className="text-sm text-gray-500 mt-1">@{user?.username || 'user'}</p>
            {user?.bio && (
              <p className="text-sm text-gray-700 mt-2">{user.bio}</p>
            )}
            <div className="flex items-center gap-4 mt-3 text-xs text-gray-400">
              {user?.twitter_handle && (
                <span className="flex items-center gap-1">
                  <Twitter className="h-3.5 w-3.5" /> @{user.twitter_handle}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Joined {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-3 mt-6 pt-6 border-t border-gray-100">
          {statItems.map((stat, i) => (
            <div key={i} className="text-center">
              <p className="text-lg font-bold text-gray-900">{stat.value}</p>
              <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
                {stat.icon}
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg mt-6 mb-4">
        <button
          onClick={() => setActiveTab('posts')}
          className={clsx(
            'flex-1 py-2 rounded-md text-sm font-medium transition-colors',
            activeTab === 'posts' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
          )}
        >
          Posts ({posts.length})
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={clsx(
            'flex-1 py-2 rounded-md text-sm font-medium transition-colors',
            activeTab === 'analytics' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'
          )}
        >
          Analytics
        </button>
      </div>

      {/* Posts tab */}
      {activeTab === 'posts' && (
        <div className="space-y-3">
          {posts.length === 0 ? (
            <div className="card text-center py-12">
              <FileText className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p className="text-sm text-gray-400">No posts yet.</p>
            </div>
          ) : (
            posts.map((post) => (
              <div key={post.id} className="card hover:shadow-sm transition-shadow">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-gray-400">
                    {new Date(post.created_at).toLocaleDateString()}
                  </span>
                  <div className="flex gap-3">
                    {post.is_ai_generated && <span className="badge-purple text-[10px]">AI Generated</span>}
                    <span className={clsx(
                      'text-[10px] font-medium px-2 py-0.5 rounded-full',
                      post.status === 'published' && 'bg-green-50 text-green-700',
                      post.status === 'draft' && 'bg-blue-50 text-blue-700',
                      post.status === 'scheduled' && 'bg-yellow-50 text-yellow-700',
                    )}>
                      {post.status}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-gray-800 whitespace-pre-wrap line-clamp-3">{post.content}</p>
                {post.tags && post.tags.length > 0 && (
                  <div className="flex gap-1.5 mt-3">
                    {post.tags.map((tag) => (
                      <span key={tag} className="text-[10px] text-brand-600 bg-brand-50 px-2 py-0.5 rounded-full">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
                {post.status === 'published' && (
                  <div className="flex gap-4 mt-3 pt-3 border-t border-gray-50 text-xs text-gray-400">
                    <span className="flex items-center gap-1"><Eye className="h-3 w-3" /> {post.impressions}</span>
                    <span className="flex items-center gap-1"><Heart className="h-3 w-3" /> {post.likes}</span>
                    <span className="flex items-center gap-1"><Repeat className="h-3 w-3" /> {post.retweets}</span>
                    <span className="flex items-center gap-1"><MessageCircle className="h-3 w-3" /> {post.replies}</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Analytics tab */}
      {activeTab === 'analytics' && (
        <div className="grid grid-cols-2 gap-4">
          <div className="card text-center">
            <p className="text-3xl font-bold text-brand-600">
              {stats?.stats?.published || 0}
            </p>
            <p className="text-sm text-gray-500 mt-1">Published Posts</p>
          </div>
          <div className="card text-center">
            <p className="text-3xl font-bold text-yellow-600">
              {stats?.stats?.scheduled || 0}
            </p>
            <p className="text-sm text-gray-500 mt-1">Scheduled Posts</p>
          </div>
          <div className="card text-center">
            <p className="text-3xl font-bold text-blue-600">
              {stats?.stats?.drafts || 0}
            </p>
            <p className="text-sm text-gray-500 mt-1">Drafts</p>
          </div>
          <div className="card text-center">
            <p className="text-3xl font-bold text-green-600">
              {stats?.stats?.avg_engagement
                ? `${Number(stats.stats.avg_engagement).toFixed(1)}%`
                : '0%'}
            </p>
            <p className="text-sm text-gray-500 mt-1">Avg. Engagement</p>
          </div>
        </div>
      )}
    </div>
  );
};

function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
}

export default Profile;