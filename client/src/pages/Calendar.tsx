import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Clock, FileText, Zap } from 'lucide-react';
import { postAPI } from '../services/api';
import type { Post } from '../types';
import clsx from 'clsx';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, addMonths, subMonths } from 'date-fns';

const Calendar: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchScheduledPosts = async () => {
      setLoading(true);
      try {
        const res = await postAPI.getAll({ status: 'scheduled', limit: 100 });
        setPosts(res.data.posts);
      } catch (err) {
        console.error('Failed to fetch posts');
      } finally {
        setLoading(false);
      }
    };
    fetchScheduledPosts();
  }, []);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);

  const days: Date[] = [];
  let day = calendarStart;
  while (day <= calendarEnd) {
    days.push(day);
    day = addDays(day, 1);
  }

  const getPostsForDate = (date: Date) => {
    return posts.filter((post) => {
      if (!post.scheduled_at) return false;
      return isSameDay(new Date(post.scheduled_at), date);
    });
  };

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Content Calendar</h1>
          <p className="text-gray-500 text-sm mt-1">Schedule and manage your content pipeline.</p>
        </div>
      </div>

      <div className="card">
        {/* Calendar header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">
            {format(currentDate, 'MMMM yyyy')}
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentDate(subMonths(currentDate, 1))}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <ChevronLeft className="h-5 w-5 text-gray-500" />
            </button>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-3 py-1.5 text-sm font-medium text-brand-600 hover:bg-brand-50 rounded-lg transition-colors"
            >
              Today
            </button>
            <button
              onClick={() => setCurrentDate(addMonths(currentDate, 1))}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <ChevronRight className="h-5 w-5 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 gap-px mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div key={day} className="text-center text-xs font-medium text-gray-500 py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-px bg-gray-200 rounded-lg overflow-hidden">
          {days.map((date, i) => {
            const dayPosts = getPostsForDate(date);
            const isCurrentMonth = isSameMonth(date, currentDate);
            const isToday = isSameDay(date, new Date());

            return (
              <div
                key={i}
                className={clsx(
                  'bg-white min-h-[80px] p-1.5 transition-colors',
                  !isCurrentMonth && 'bg-gray-50',
                  isToday && 'bg-brand-50/50',
                )}
              >
                <div className={clsx(
                  'text-xs font-medium h-6 w-6 flex items-center justify-center rounded-full',
                  !isCurrentMonth && 'text-gray-300',
                  isCurrentMonth && 'text-gray-700',
                  isToday && 'bg-brand-600 text-white',
                )}>
                  {format(date, 'd')}
                </div>

                <div className="space-y-0.5 mt-1">
                  {dayPosts.slice(0, 2).map((post) => (
                    <div
                      key={post.id}
                      className={clsx(
                        'text-[10px] px-1 py-0.5 rounded truncate',
                        post.is_ai_generated
                          ? 'bg-yellow-50 text-yellow-700 border border-yellow-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-200'
                      )}
                    >
                      {post.is_ai_generated && <Zap className="inline h-2.5 w-2.5 mr-0.5" />}
                      {post.title || 'Untitled'}
                    </div>
                  ))}
                  {dayPosts.length > 2 && (
                    <div className="text-[10px] text-gray-400 px-1">
                      +{dayPosts.length - 2} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Calendar;