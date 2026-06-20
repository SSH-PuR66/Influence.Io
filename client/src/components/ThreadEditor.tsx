import React, { useState } from 'react';
import { Wand2, Send, Loader2, Sparkles, ChevronDown } from 'lucide-react';
import { postAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const TONES = [
  { value: 'viral', label: 'Viral', emoji: '🔥' },
  { value: 'professional', label: 'Professional', emoji: '💼' },
  { value: 'casual', label: 'Casual', emoji: '😊' },
  { value: 'educational', label: 'Educational', emoji: '📚' },
  { value: 'humorous', label: 'Humorous', emoji: '😄' },
  { value: 'motivational', label: 'Motivational', emoji: '💪' },
];

const ThreadEditor: React.FC = () => {
  const { isPro } = useAuth();
  const [topic, setTopic] = useState('');
  const [tone, setTone] = useState('viral');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [showTones, setShowTones] = useState(false);

  const selectedTone = TONES.find((t) => t.value === tone) || TONES[0];

  const handleGenerate = async () => {
    if (!topic.trim()) return toast.error('Please enter a topic');
    if (!isPro) return toast.error('AI generation requires Pro plan. Upgrade to continue.');

    setLoading(true);
    try {
      const res = await postAPI.generateAI({ topic, tone });
      setContent(res.data.content);
      toast.success('Thread generated successfully!');
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Generation failed. Please try again.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleImprove = async () => {
    if (!content.trim()) return toast.error('No content to improve');
    setLoading(true);
    try {
      const res = await postAPI.improveContent({ content });
      setContent(res.data.content);
      toast.success('Content improved!');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to improve content');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!content.trim()) return toast.error('No content to save');
    try {
      await postAPI.create({
        content,
        platform: 'twitter',
        status: 'draft',
        is_ai_generated: true,
        title: topic || 'AI Generated Thread',
      });
      toast.success('Saved to drafts!');
      setContent('');
      setTopic('');
    } catch (err) {
      toast.error('Failed to save draft');
    }
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-yellow-500" />
          AI Thread Creator
        </h3>
        {!isPro && (
          <span className="badge-purple">PRO FEATURE</span>
        )}
      </div>

      {/* Topic input + tone selector */}
      <div className="space-y-3 mb-4">
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Enter topic (e.g., The Future of AI)..."
          className="input-field"
          onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
        />

        {/* Tone selector */}
        <div className="relative">
          <button
            onClick={() => setShowTones(!showTones)}
            className="w-full flex items-center justify-between px-4 py-2.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors"
          >
            <span className="flex items-center gap-2">
              <span>{selectedTone.emoji}</span>
              <span className="text-gray-700">Tone: {selectedTone.label}</span>
            </span>
            <ChevronDown className="h-4 w-4 text-gray-400" />
          </button>

          {showTones && (
            <div className="absolute z-10 mt-1 w-full bg-white rounded-lg shadow-lg border border-gray-200 py-1">
              {TONES.map((t) => (
                <button
                  key={t.value}
                  onClick={() => { setTone(t.value); setShowTones(false); }}
                  className={`w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 transition-colors ${
                    tone === t.value ? 'bg-brand-50 text-brand-700' : 'text-gray-700'
                  }`}
                >
                  <span>{t.emoji}</span>
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={handleGenerate}
          disabled={loading || !isPro}
          className="flex-1 bg-gray-900 text-white py-2.5 rounded-lg hover:bg-gray-800 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium transition-colors"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Wand2 className="h-4 w-4" />
          )}
          {loading ? 'Generating...' : 'Generate Thread'}
        </button>
      </div>

      {/* Content area */}
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={8}
        className="w-full bg-gray-50 border border-gray-300 rounded-lg p-4 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500 mb-3 resize-none scrollbar-thin"
        placeholder="Generated thread will appear here. You can also type directly..."
      />

      {/* Bottom actions */}
      <div className="flex gap-2">
        <button
          onClick={handleImprove}
          disabled={loading || !content.trim()}
          className="btn-secondary text-sm flex-1"
        >
          <Sparkles className="h-4 w-4" /> Improve
        </button>
        <button
          onClick={handleSave}
          disabled={!content.trim()}
          className="btn-primary text-sm flex-1"
        >
          <Send className="h-4 w-4" /> Save Draft
        </button>
      </div>
    </div>
  );
};

export default ThreadEditor;