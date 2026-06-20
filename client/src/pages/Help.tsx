import React, { useState } from 'react';
import {
  MessageSquare, BookOpen, Video, Mail, ChevronDown,
  ChevronUp, ExternalLink, Lightbulb, FileText, Zap, BarChart3
} from 'lucide-react';
import clsx from 'clsx';

const faqCategories = [
  {
    title: 'Getting Started',
    icon: <BookOpen className="h-5 w-5" />,
    items: [
      {
        q: 'How do I create my first post?',
        a: 'Navigate to the Posts page from the sidebar, then click "New Post". You can write your content manually or use the AI Thread Creator on the Dashboard to generate engaging threads automatically. Once you\'re happy with your content, click "Save Draft" to save it, or schedule it for publishing.',
      },
      {
        q: 'What is the AI Thread Creator?',
        a: 'The AI Thread Creator uses OpenAI\'s GPT-4 to generate viral Twitter/X threads based on a topic you provide. You can choose from 6 different tone presets (Viral, Professional, Casual, Educational, Humorous, Motivational) and even improve generated content with a single click. This feature requires a Pro subscription.',
      },
      {
        q: 'How do I connect my social media accounts?',
        a: 'Go to Settings, then Profile, and enter your Twitter handle. In the future, we\'ll support OAuth-based direct connection to Twitter/X, LinkedIn, and other platforms for automatic posting.',
      },
    ],
  },
  {
    title: 'Billing & Subscriptions',
    icon: <Zap className="h-5 w-5" />,
    items: [
      {
        q: 'What plans are available?',
        a: 'We offer three plans: Free (basic analytics, 5 AI threads/month), Pro ($29/month - unlimited AI, advanced analytics, scheduling, CSV export), and Enterprise ($99/month - API access, white-labeling, team collaboration, dedicated manager).',
      },
      {
        q: 'How do I upgrade or downgrade my plan?',
        a: 'Go to the Billing page and click on the plan you want to switch to. You\'ll be redirected to Stripe\'s checkout. Existing customers can also manage their subscription directly through the Stripe Customer Portal by clicking "Manage in Stripe" on the Billing page.',
      },
      {
        q: 'Can I cancel my subscription at any time?',
        a: 'Yes, you can cancel at any time. When you cancel, you\'ll retain access to your paid features until the end of your current billing period. After that, your account will revert to the Free tier. You can cancel through the Billing page or the Stripe portal.',
      },
    ],
  },
  {
    title: 'Analytics & Data',
    icon: <BarChart3 className="h-5 w-5" />,
    items: [
      {
        q: 'How are engagement scores calculated?',
        a: 'Engagement scores are calculated based on the total interactions (likes, retweets, replies, bookmarks) divided by impressions, giving you a percentage that indicates how well your content resonates with your audience.',
      },
      {
        q: 'Can I export my data?',
        a: 'Yes! Pro and Enterprise users can export their analytics data as CSV files. Go to the Analytics page and click "Export CSV". This includes all your post data, engagement metrics, and timestamps.',
      },
    ],
  },
];

const Help: React.FC = () => {
  const [openItem, setOpenItem] = useState<string | null>(null);

  const toggleItem = (key: string) => {
    setOpenItem(openItem === key ? null : key);
  };

  return (
    <div className="max-w-4xl mx-auto animate-fade-in">
      <div className="text-center mb-10">
        <h1 className="text-2xl font-bold text-gray-900">Help Center</h1>
        <p className="text-gray-500 mt-2">Everything you need to know about Influence.io</p>
      </div>

      {/* Quick links */}
      <div className="grid sm:grid-cols-3 gap-4 mb-10">
        {[
          { icon: <BookOpen className="h-6 w-6" />, title: 'Documentation', desc: 'Browse our complete guides', color: 'text-blue-600 bg-blue-50' },
          { icon: <Video className="h-6 w-6" />, title: 'Video Tutorials', desc: 'Step-by-step walkthroughs', color: 'text-purple-600 bg-purple-50' },
          { icon: <Mail className="h-6 w-6" />, title: 'Contact Support', desc: 'Get help from our team', color: 'text-green-600 bg-green-50' },
        ].map((item) => (
          <button key={item.title} className="card hover:shadow-md transition-shadow text-left group">
            <div className={clsx('p-3 rounded-lg w-fit mb-3', item.color)}>
              {item.icon}
            </div>
            <h3 className="font-semibold text-gray-900 group-hover:text-brand-600 transition-colors">{item.title}</h3>
            <p className="text-sm text-gray-500 mt-1">{item.desc}</p>
          </button>
        ))}
      </div>

      {/* FAQ Sections */}
      <div className="space-y-6">
        {faqCategories.map((category, catIdx) => (
          <div key={catIdx} className="card">
            <h2 className="section-title flex items-center gap-2">
              {category.icon}
              {category.title}
            </h2>
            <div className="divide-y divide-gray-100">
              {category.items.map((item, itemIdx) => {
                const key = `${catIdx}-${itemIdx}`;
                const isOpen = openItem === key;

                return (
                  <div key={key}>
                    <button
                      onClick={() => toggleItem(key)}
                      className="w-full flex items-center justify-between py-4 text-left group"
                    >
                      <span className="text-sm font-medium text-gray-900 group-hover:text-brand-600 transition-colors pr-4">
                        {item.q}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-gray-400 flex-shrink-0" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-gray-400 flex-shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="pb-4 animate-fade-in">
                        <p className="text-sm text-gray-600 leading-relaxed">{item.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Contact section */}
      <div className="card mt-8 text-center bg-gradient-to-r from-brand-50 to-indigo-50 border-brand-200">
        <MessageSquare className="h-10 w-10 text-brand-600 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-gray-900">Still need help?</h3>
        <p className="text-sm text-gray-600 mt-1 mb-4">
          Our support team is available Monday through Friday, 9am to 6pm EST.
        </p>
        <a
          href="mailto:support@influence.io"
          className="btn-primary inline-flex"
        >
          <Mail className="h-4 w-4" />
          Contact Support
        </a>
      </div>
    </div>
  );
};

export default Help;