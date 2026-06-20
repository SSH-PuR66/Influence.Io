import React, { useEffect, useState } from 'react';
import {
  Plus, Search, Filter, MoreVertical, Edit2, Trash2,
  Calendar, Clock, FileText, Zap, Eye, ArrowUpDown
} from 'lucide-react';
import { postAPI } from '../services/api';
import type { Post, Pagination } from '../types';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const Posts: React.FC = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [openMenu, setOpenMenu] = useState<number | null>(null);

  useEffect(() => {
    fetchPosts();
  }, [filter, pagination.page]);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const params: any = { page: pagination.page, limit: 20 };
      if (filter !== 'all') params.status = filter;

      const res = await postAPI.getAll(params);
      setPosts(res.data.posts);
      setPagination(res.data.pagination);
    } catch (err) {
      console.error('Failed to fetch posts');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this post?')) return;
    try {
      await postAPI.delete(id);
      toast.success('Post deleted');
      fetchPosts();
    } catch (err) {
      toast.error('Failed to delete post');
    }
  };

  const statusFilters = [
    { value: 'all', label: 'All Posts' },
    { value: 'draft', label: 'Drafts' },
    { value: 'scheduled', label: 'Scheduled' },
    { value: 'published', label: 'Published' },
    { value: 'archived', label: 'Archived' },
  ];

  return (
    <div className="max-w-5xl mx-auto animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Posts</h1>
          <p className="text-gray-500 text-sm mt-1">Manage your content and threads.</p>
        </div>
        <button className="btn-primary">
          <Plus className="h-4 w-4" /> New Post
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search posts..."
            className="input-field pl-10"
          />
        </div>
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
          {statusFilters.map((f) => (
            <button
              key={f.value}
              onClick={() => { setFilter(f.value); setPagination((p) => ({ ...p, page: 1 })); }}
              className={clsx(
                'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                filter === f.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Posts list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="card h-20 animate-pulse bg-gray-100" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="card text-center py-12">
          <FileText className="h-12 w-12 mx-auto mb-3 text-gray-300" />
          <h3 className="font-medium text-gray-900">No posts found</h3>
          <p className="text-sm text-gray-500 mt-1">Create your first post to get started.</p>
          <button className="btn-primary text-sm mt-4">
            <Plus className="h-4 w-4" /> Create Post
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <div key={post.id} className="card hover:shadow-md transition-shadow group">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className={clsx(
                    'h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5',
                    post.is_ai_generated ? 'bg-yellow-50' : 'bg-gray-100'
                  )}>
                    {post.is_ai_generated ? (
                      <Zap className="h-4 w-4 text-yellow-500" />
                    ) : (
                      <FileText className="h-4 w-4 text-gray-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-gray-900 text-sm truncate">
                        {post.title || 'Untitled Post'}
                      </h3>
                      {post.is_ai_generated && <span className="badge-purple text-[10px]">AI</span>}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                      {post.content.substring(0, 120)}...
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-400">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(post.created_at).toLocaleDateString()}
                      </span>
                      {post.scheduled_at && (
                        <span className="flex items-center gap-1 text-yellow-600">
                          <Calendar className="h-3 w-3" />
                          Scheduled: {new Date(post.scheduled_at).toLocaleString()}
                        </span>
                      )}
                      {post.engagement_score > 0 && (
                        <span className="flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          Score: {post.engagement_score}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className={clsx(
                    'text-xs font-medium px-2.5 py-1 rounded-full',
                    post.status === 'published' && 'badge-green',
                    post.status === 'draft' && 'badge-blue',
                    post.status === 'scheduled' && 'badge-yellow',
                    post.status === 'archived' && 'bg-gray-100 text-gray-600',
                  )}>
                    {post.status.charAt(0).toUpperCase() + post.status.slice(1)}
                  </span>

                  <div className="relative">
                    <button
                      onClick={() => setOpenMenu(openMenu === post.id ? null : post.id)}
                      className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>

                    {openMenu === post.id && (
                      <div className="absolute right-0 mt-1 w-40 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10">
                        <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
                          <Edit2 className="h-4 w-4" /> Edit
                        </button>
                        <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
                          <Eye className="h-4 w-4" /> View
                        </button>
                        <hr className="my-1" />
                        <button
                          onClick={() => handleDelete(post.id)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => setPagination((p) => ({ ...p, page: Math.max(1, p.page - 1) }))}
            disabled={pagination.page === 1}
            className="btn-secondary text-sm disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-sm text-gray-500">
            Page {pagination.page} of {pagination.pages}
          </span>
          <button
            onClick={() => setPagination((p) => ({ ...p, page: Math.min(p.pages, p.page + 1) }))}
            disabled={pagination.page === pagination.pages}
            className="btn-secondary text-sm disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default Posts;