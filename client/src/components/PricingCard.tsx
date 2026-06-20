import React from 'react';
import { Check, Zap, Crown, Building2 } from 'lucide-react';
import clsx from 'clsx';

interface PricingCardProps {
  title: string;
  price: string;
  description?: string;
  features: string[];
  highlighted?: boolean;
  enterprise?: boolean;
  onSubscribe?: () => void;
  currentTier?: string;
}

const PricingCard: React.FC<PricingCardProps> = ({
  title, price, description, features, highlighted, enterprise, onSubscribe, currentTier
}) => {
  const isCurrentTier = currentTier && title.toLowerCase().includes(currentTier);

  return (
    <div
      className={clsx(
        'rounded-2xl p-8 flex flex-col transition-all duration-300 relative',
        highlighted
          ? 'bg-brand-900 text-white shadow-2xl scale-[1.02] border-2 border-brand-500'
          : enterprise
          ? 'bg-gray-900 text-white shadow-xl border border-gray-700'
          : 'bg-white text-gray-900 border border-gray-200 shadow-sm hover:shadow-md',
        isCurrentTier && 'ring-2 ring-green-400'
      )}
    >
      {highlighted && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2">
          <span className="bg-brand-500 text-white text-xs font-bold px-4 py-1 rounded-full">
            MOST POPULAR
          </span>
        </div>
      )}

      <div className="flex items-center gap-3 mb-2">
        {enterprise ? (
          <Building2 className={clsx('h-6 w-6', highlighted ? 'text-brand-300' : 'text-gray-400')} />
        ) : highlighted ? (
          <Zap className="text-brand-300 h-6 w-6" />
        ) : (
          <Crown className={clsx('h-6 w-6', highlighted ? 'text-brand-300' : 'text-gray-400')} />
        )}
        <h3 className="text-xl font-bold">{title}</h3>
      </div>

      <div className="mb-1">
        <span className="text-4xl font-extrabold">{price}</span>
        {price !== 'Free' && <span className="text-sm font-normal opacity-60">/month</span>}
      </div>

      {description && (
        <p className={clsx('text-sm mb-6', highlighted ? 'text-gray-300' : 'text-gray-500')}>
          {description}
        </p>
      )}

      <ul className="space-y-3 mb-8 flex-1">
        {features.map((feature, i) => (
          <li key={i} className="flex items-start space-x-3">
            <Check
              className={clsx(
                'h-5 w-5 mt-0.5 flex-shrink-0',
                highlighted ? 'text-brand-300' : enterprise ? 'text-gray-400' : 'text-brand-600'
              )}
            />
            <span className={clsx('text-sm', highlighted ? 'text-gray-200' : enterprise ? 'text-gray-300' : 'text-gray-600')}>
              {feature}
            </span>
          </li>
        ))}
      </ul>

      {isCurrentTier ? (
        <button
          disabled
          className={clsx(
            'w-full py-3 rounded-lg font-bold text-sm',
            highlighted ? 'bg-white/20 text-white' : enterprise ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-400'
          )}
        >
          Current Plan
        </button>
      ) : onSubscribe ? (
        <button
          onClick={onSubscribe}
          className={clsx(
            'w-full py-3 rounded-lg font-bold text-sm transition-all',
            highlighted
              ? 'bg-white text-brand-900 hover:bg-gray-100'
              : enterprise
              ? 'bg-white text-gray-900 hover:bg-gray-100'
              : 'bg-brand-50 text-brand-700 hover:bg-brand-100 border border-brand-200'
          )}
        >
          Get Started
        </button>
      ) : (
        <button
          disabled
          className={clsx(
            'w-full py-3 rounded-lg font-bold text-sm',
            highlighted ? 'bg-white/10 text-white/50' : enterprise ? 'bg-gray-700/50 text-gray-500' : 'bg-gray-50 text-gray-300'
          )}
        >
          Contact Sales
        </button>
      )}
    </div>
  );
};

export default PricingCard;