import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, AreaChart, Area
} from 'recharts';
import { analyticsAPI } from '../services/api';
import { Download, TrendingUp, Eye, Heart, Repeat, MessageCircle } from 'lucide-react';
import type { Post, EngagementDataPoint } from '../types';

const COLORS = ['#0ea5e9', '#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const Analytics: React.FC = () => {
  const [engagementData, setEngagementData] = useState<EngagementDataPoint[]>([]);
  const [topPosts, setTopPosts] = useState<Post[]>([]);
  const [platformData, setPlatformData] = useState<any[]>([]);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const [engRes, topRes, platRes] = await Promise.all([
          analyticsAPI.getEngagement(days),
          analyticsAPI.getTopPosts(10),
          analyticsAPI.getPlatforms(),
        ]);
        setEngagementData(engRes.data.data || []);
        setTopPosts(topRes.data.posts || []);
        setPlatformData(platRes.data.platforms || []);
      } catch (err) {
        console.error('Failed to load analytics');
        setEngagementData(generateMockData(days));
        setPlatformData([
          { platform: 'twitter', posts: 120, impressions: 45000, likes: 3200, avg_engagement: 4.8 },
          { platform: 'linkedin', posts: 30, impressions: 12000, likes: 800, avg_engagement: 3.2 },
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [days]);

  const handleExport = async () => {
    try {
      const res = await analyticsAPI.exportData('csv');
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `influence-analytics-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed');
    }
  };

  return (
    <div className="max-w-6xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-500 text-sm mt-1">Track your content performance and growth.</p>
        </div>
        <div className="flex gap-3">
          <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
            {[7, 14, 30, 90].map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  days === d ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
          <button onClick={handleExport} className="btn-secondary text-sm">
            <Download className="h-4 w-4" /> Export CSV
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="card h-72 animate-pulse bg-gray-100" />
          <div className="grid grid-cols-2 gap-6">
            <div className="card h-64 animate-pulse bg-gray-100" />
            <div className="card h-64 animate-pulse bg-gray-100" />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Engagement over time */}
          <div className="card h-72">
            <h3 className="section-title">Engagement Over Time</h3>
            <ResponsiveContainer width="100%" height="85%">
              <AreaChart data={engagementData}>
                <defs>
                  <linearGradient id="engGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="impressions" stroke="#0ea5e9" strokeWidth={2} fill="url(#engGrad)" name="Impressions" />
                <Area type="monotone" dataKey="likes" stroke="#6366f1" strokeWidth={2} fill="transparent" name="Likes" />
                <Line type="monotone" dataKey="retweets" stroke="#10b981" strokeWidth={2} dot={false} name="Retweets" />
                <Legend iconType="circle" iconSize={8} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Platform breakdown */}
            <div className="card h-64">
              <h3 className="section-title">Platform Breakdown</h3>
              <ResponsiveContainer width="100%" height="75%">
                <PieChart>
                  <Pie
                    data={platformData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    dataKey="posts"
                    nameKey="platform"
                    paddingAngle={5}
                  >
                    {platformData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend iconType="circle" iconSize={8} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Likes bar chart */}
            <div className="card h-64">
              <h3 className="section-title">Daily Likes</h3>
              <ResponsiveContainer width="100%" height="75%">
                <BarChart data={engagementData.slice(-14)}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="likes" fill="#6366f1" radius={[4, 4, 0, 0]} name="Likes" />
                  <Bar dataKey="retweets" fill="#10b981" radius={[4, 4, 0, 0]} name="Retweets" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top posts */}
          <div className="card">
            <h3 className="section-title">Top Performing Posts</h3>
            <div className="space-y-3">
              {topPosts.map((post, i) => (
                <div key={post.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <span className="text-lg font-bold text-gray-300 w-6">#{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {post.title || post.content.substring(0, 60) + '...'}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(post.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-500 flex-shrink-0">
                    <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {post.impressions}</span>
                    <span className="flex items-center gap-1"><Heart className="h-3.5 w-3.5" /> {post.likes}</span>
                    <span className="flex items-center gap-1"><Repeat className="h-3.5 w-3.5" /> {post.retweets}</span>
                    <span className="flex items-center gap-1"><MessageCircle className="h-3.5 w-3.5" /> {post.replies}</span>
                  </div>
                </div>
              ))}
              {topPosts.length === 0 && (
                <p className="text-center text-sm text-gray-400 py-8">No published posts yet.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function generateMockData(days: number): EngagementDataPoint[] {
  const data: EngagementDataPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    data.push({
      date: date.toISOString().split('T')[0],
      posts: Math.floor(Math.random() * 5),
      impressions: Math.floor(Math.random() * 3000) + 500,
      likes: Math.floor(Math.random() * 300) + 50,
      retweets: Math.floor(Math.random() * 100) + 10,
      replies: Math.floor(Math.random() * 50) + 5,
    });
  }
  return data;
}

export default Analytics;