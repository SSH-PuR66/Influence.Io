import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { subAPI, analyticsAPI } from '../services/api';
import PricingCard from '../components/PricingCard';
import toast from 'react-hot-toast';
import { CreditCard, ExternalLink, History, Loader2 } from 'lucide-react';
import clsx from 'clsx';
import type { Subscription } from '../types';

const Billing: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [billingHistory, setBillingHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [portalLoading, setPortalLoading] = useState(false);

  useEffect(() => {
    const fetchBillingData = async () => {
      try {
        const [subRes, historyRes] = await Promise.all([
          subAPI.getCurrent(),
          subAPI.getHistory(),
        ]);
        setSubscription(subRes.data);
        setBillingHistory(historyRes.data.history || []);
      } catch (err) {
        console.error('Failed to load billing data');
      } finally {
        setLoading(false);
      }
    };

    fetchBillingData();
  }, []);

  const handleSubscribe = async (planKey: string) => {
    try {
      const res = await subAPI.create(planKey);
      window.location.href = res.data.url;
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to create subscription');
    }
  };

  const handlePortal = async () => {
    setPortalLoading(true);
    try {
      const res = await subAPI.createPortal();
      window.location.href = res.data.url;
    } catch (err: any) {
      toast.error('Failed to open billing portal');
    } finally {
      setPortalLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Billing & Plans</h1>
          <p className="text-gray-500 text-sm mt-1">Manage your subscription and billing.</p>
        </div>
        {user?.subscription_tier !== 'free' && (
          <button onClick={handlePortal} disabled={portalLoading} className="btn-secondary">
            {portalLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ExternalLink className="h-4 w-4" />}
            Manage in Stripe
          </button>
        )}
      </div>

      {/* Current plan */}
      {user?.subscription_tier !== 'free' && (
        <div className="card mb-8 bg-gradient-to-r from-brand-50 to-indigo-50 border-brand-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-brand-700 font-medium">Current Plan</p>
              <p className="text-2xl font-bold text-brand-900 capitalize">{user?.subscription_tier}</p>
              <p className="text-sm text-brand-600 mt-1">Status: <span className="font-medium capitalize">{subscription?.status || 'Active'}</span></p>
            </div>
            <CreditCard className="h-16 w-16 text-brand-200" />
          </div>
        </div>
      )}

      {/* Pricing cards */}
      <div className="mb-12">
        <h2 className="text-lg font-semibold text-gray-900 mb-6 text-center">Choose Your Plan</h2>
        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          <PricingCard
            title="Starter"
            price="Free"
            description="Perfect for trying out the platform"
            features={[
              'Basic analytics dashboard',
              '5 AI-generated threads/month',
              'Up to 10 draft posts',
              'Community support',
              '1 social platform',
            ]}
            currentTier={user?.subscription_tier}
          />
          <PricingCard
            title="Pro Creator"
            price="$29"
            description="For serious creators who want to grow"
            highlighted
            features={[
              'Advanced analytics & charts',
              'Unlimited AI thread generation',
              'Unlimited drafts & posts',
              'AI content improvement',
              'Hook generator',
              'Sentiment analysis',
              'Content scheduling',
              'Priority support',
              'CSV data export',
            ]}
            onSubscribe={() => handleSubscribe('pro')}
            currentTier={user?.subscription_tier}
          />
          <PricingCard
            title="Enterprise"
            price="$99"
            description="For teams and agencies"
            enterprise
            features={[
              'Everything in Pro',
              'API access',
              'White-labeling',
              'Dedicated account manager',
              'Custom integrations',
              'Team collaboration',
              'SLA guarantee',
              'Invoice billing',
            ]}
            onSubscribe={() => handleSubscribe('enterprise')}
            currentTier={user?.subscription_tier}
          />
        </div>
      </div>

      {/* Billing history */}
      {billingHistory.length > 0 && (
        <div className="card">
          <h3 className="section-title flex items-center gap-2">
            <History className="h-5 w-5 text-gray-400" />
            Billing History
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Date</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Plan</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500">Amount</th>
                </tr>
              </thead>
              <tbody>
                {billingHistory.map((item: any) => (
                  <tr key={item.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-700">
                      {new Date(item.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-gray-700 capitalize">{item.stripe_price_id || 'N/A'}</td>
                    <td className="py-3 px-4">
                      <span className={clsx(
                        'badge',
                        item.status === 'active' && 'badge-green',
                        item.status === 'canceled' && 'badge-red',
                      )}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-gray-900">
                      ${item.amount ? (item.amount / 100).toFixed(2) : '0.00'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Billing;