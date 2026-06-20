import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { postAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import {
  ArrowLeft, Save, Send, Clock, Calendar, Tag,
  Loader2, Wand2, Sparkles, X, Plus
} from 'lucide-react';
import type { Post } from '../types';

const PLATFORMS = [
  { value: 'twitter', label: 'Twitter / X', color: 'bg-black text-white' },
  { value: 'linkedin', label: 'LinkedIn', color: 'bg-blue-700 text-white' },
  { value: 'instagram', label: 'Instagram', color: 'bg-gradient-to-r from-purple-500 to-pink-500 text-white' },
];

const PostEditor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isPro } = useAuth();
  const isEditing = !!id;

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState('twitter');
  const [status, setStatus] = useState<'draft' | 'scheduled' | 'published'>('draft');
  const [scheduledAt, setScheduledAt] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  useEffect(() => {
    if (isEditing) {
      const fetchPost = async () => {
        setLoading(true);
        try {
          const res = await postAPI.getById(Number(id));
          const post: Post = res.data;
          setTitle(post.title || '');
          setContent(post.content);
          setPlatform(post.platform);
          setStatus(post.status);
          setTags(post.tags || []);
          if (post.scheduled_at) {
            setScheduledAt(new Date(post.scheduled_at).toISOString().slice(0, 16));
            setStatus('scheduled');
          }
        } catch (err: any) {
          toast.error('Failed to load post');
          navigate('/posts');
        } finally {
          setLoading(false);
        }
      };
      fetchPost();
    }
  }, [id, isEditing, navigate]);

  const charCount = content.length;
  const isOverLimit = charCount > 280 && platform === 'twitter';

  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const handleSave = async (saveStatus: 'draft' | 'scheduled' | 'published') => {
    if (!content.trim()) {
      toast.error('Content cannot be empty');
      return;
    }

    setSaving(true);
    try {
      const postData: any = {
        title: title || undefined,
        content,
        platform,
        status: saveStatus,
        tags: tags.length > 0 ? tags : undefined,
      };

      if (saveStatus === 'scheduled' && scheduledAt) {
        postData.scheduled_at = new Date(scheduledAt).toISOString();
      }

      if (isEditing) {
        await postAPI.update(Number(id), postData);
        toast.success('Post updated successfully');
      } else {
        await postAPI.create(postData);
        toast.success(saveStatus === 'draft' ? 'Draft saved' : 'Post created');
      }

      if (saveStatus === 'published' || saveStatus === 'scheduled') {
        navigate('/posts');
      } else {
        toast.success('Draft saved');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to save post');
    } finally {
      setSaving(false);
    }
  };

  const handleAIImprove = async () => {
    if (!content.trim() || !isPro) return;
    setLoading(true);
    try {
      const res = await postAPI.improveContent({ content });
      setContent(res.data.content);
      toast.success('Content improved!');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'AI improvement failed');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto animate-pulse">
        <div className="card h-12 w-48 bg-gray-100 mb-6" />
        <div className="card h-96 bg-gray-100" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate('/posts')}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Posts
        </button>
        <h1 className="text-lg font-semibold text-gray-900">
          {isEditing ? 'Edit Post' : 'Create New Post'}
        </h1>
        <div className="w-24" />
      </div>

      <div className="card space-y-6">
        {/* Title */}
        <div>
          <label className="label">Title (optional)</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input-field"
            placeholder="Give your post a title..."
          />
        </div>

        {/* Platform selector */}
        <div>
          <label className="label">Platform</label>
          <div className="flex gap-2">
            {PLATFORMS.map((p) => (
              <button
                key={p.value}
                onClick={() => setPlatform(p.value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium border-2 transition-all ${
                  platform === p.value
                    ? `${p.color} border-transparent`
                    : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content editor */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="label mb-0">Content</label>
            <div className="flex items-center gap-3">
              {platform === 'twitter' && (
                <span className={`text-xs font-medium ${isOverLimit ? 'text-red-500' : 'text-gray-400'}`}>
                  {charCount}/280
                </span>
              )}
              {isPro && (
                <button
                  onClick={handleAIImprove}
                  disabled={loading || !content.trim()}
                  className="flex items-center gap-1.5 text-xs text-brand-600 hover:text-brand-700 font-medium disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Improve
                </button>
              )}
            </div>
          </div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={10}
            className={`input-field font-mono text-sm resize-y ${
              isOverLimit ? 'border-red-300 focus:ring-red-500' : ''
            }`}
            placeholder={platform === 'twitter' ? 'What\'s happening?' : 'Write your content here...'}
          />
          {isOverLimit && (
            <p className="text-xs text-red-500 mt-1">Tweet exceeds 280 character limit. Consider shortening or splitting into a thread.</p>
          )}
        </div>

        {/* Tags */}
        <div>
          <label className="label">Tags</label>
          <div className="flex gap-2 mb-2 flex-wrap">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-brand-50 text-brand-700 rounded-full text-xs font-medium"
              >
                #{tag}
                <button onClick={() => handleRemoveTag(tag)} className="hover:text-brand-900">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddTag();
                }
              }}
              className="input-field text-sm flex-1"
              placeholder="Add a tag..."
            />
            <button onClick={handleAddTag} className="btn-secondary text-sm">
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Schedule */}
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="status"
              checked={status === 'draft'}
              onChange={() => setStatus('draft')}
              className="text-brand-600 focus:ring-brand-500"
            />
            <span className="text-sm text-gray-700">Save as Draft</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="status"
              checked={status === 'scheduled'}
              onChange={() => setStatus('scheduled')}
              className="text-brand-600 focus:ring-brand-500"
            />
            <span className="text-sm text-gray-700">Schedule</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="status"
              checked={status === 'published'}
              onChange={() => setStatus('published')}
              className="text-brand-600 focus:ring-brand-500"
            />
            <span className="text-sm text-gray-700">Publish Now</span>
          </label>
        </div>

        {status === 'scheduled' && (
          <div>
            <label className="label flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-gray-400" />
              Schedule Date & Time
            </label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
              className="input-field"
            />
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <div className="text-xs text-gray-400">
            {isEditing ? 'Last edited: just now' : 'New post'}
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => handleSave('draft')}
              disabled={saving || !content.trim()}
              className="btn-secondary text-sm"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Draft
            </button>
            {status === 'scheduled' ? (
              <button
                onClick={() => handleSave('scheduled')}
                disabled={saving || !content.trim() || !scheduledAt}
                className="btn-primary text-sm"
              >
                <Clock className="h-4 w-4" />
                Schedule
              </button>
            ) : (
              <button
                onClick={() => handleSave('published')}
                disabled={saving || !content.trim()}
                className="btn-primary text-sm"
              >
                <Send className="h-4 w-4" />
                Publish
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PostEditor;