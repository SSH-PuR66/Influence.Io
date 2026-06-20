import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, Legend
} from 'recharts';
import { analyticsAPI } from '../services/api';
import clsx from 'clsx';
import type { EngagementDataPoint } from '../types';

const AnalyticsChart: React.FC = () => {
  const [data, setData] = useState<EngagementDataPoint[]>([]);
  const [timeRange, setTimeRange] = useState(7);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEngagement = async () => {
      try {
        const res = await analyticsAPI.getEngagement(timeRange);
        setData(res.data.data || []);
      } catch (err) {
        console.error('Failed to fetch engagement data');
        // Use mock data for demo
        setData(generateMockData(timeRange));
      } finally {
        setLoading(false);
      }
    };

    fetchEngagement();
  }, [timeRange]);

  return (
    <div className="card h-80">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Engagement Overview</h3>
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
          {[7, 14, 30].map((days) => (
            <button
              key={days}
              onClick={() => setTimeRange(days)}
              className={clsx(
                'px-3 py-1 rounded-md text-xs font-medium transition-colors',
                timeRange === days
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              )}
            >
              {days}d
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-full flex items-center justify-center">
          <div className="animate-pulse text-gray-400">Loading chart data...</div>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height="90%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorImpressions" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorEngagement" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#9ca3af', fontSize: 12 }}
              tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                borderRadius: '12px',
                border: '1px solid #e5e7eb',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                padding: '12px',
              }}
              labelFormatter={(label) => new Date(label).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            />
            <Area
              type="monotone"
              dataKey="impressions"
              stroke="#0ea5e9"
              strokeWidth={2}
              fill="url(#colorImpressions)"
              dot={false}
              name="Impressions"
            />
            <Area
              type="monotone"
              dataKey="likes"
              stroke="#6366f1"
              strokeWidth={2}
              fill="url(#colorEngagement)"
              dot={false}
              name="Likes"
            />
            <Legend
              verticalAlign="top"
              height={36}
              iconType="circle"
              iconSize={8}
              formatter={(value) => <span className="text-xs text-gray-500">{value}</span>}
            />
          </AreaChart>
        </ResponsiveContainer>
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
      impressions: Math.floor(Math.random() * 2000) + 500,
      likes: Math.floor(Math.random() * 200) + 50,
      retweets: Math.floor(Math.random() * 80) + 10,
      replies: Math.floor(Math.random() * 40) + 5,
    });
  }
  return data;
}

export default AnalyticsChart;