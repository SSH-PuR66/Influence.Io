import React from 'react';
import clsx from 'clsx';

/**
 * Reusable skeleton loading components for better UX during data fetching.
 */

export const SkeletonLine: React.FC<{ width?: string; className?: string }> = ({
  width = '100%',
  className,
}) => (
  <div
    className={clsx('h-4 bg-gray-200 rounded animate-pulse', className)}
    style={{ width }}
  />
);

export const SkeletonText: React.FC<{ lines?: number; gap?: string; className?: string }> = ({
  lines = 3,
  gap = '8px',
  className,
}) => (
  <div className={clsx('space-y-2', className)} style={{ gap }}>
    {Array.from({ length: lines }).map((_, i) => (
      <SkeletonLine key={i} width={i === lines - 1 ? '60%' : '100%'} />
    ))}
  </div>
);

export const SkeletonCard: React.FC<{ className?: string }> = ({ className }) => (
  <div className={clsx('card animate-pulse space-y-4', className)}>
    <div className="h-4 bg-gray-200 rounded w-3/4" />
    <SkeletonText lines={2} />
    <div className="flex gap-2">
      <div className="h-6 w-16 bg-gray-200 rounded-full" />
      <div className="h-6 w-20 bg-gray-200 rounded-full" />
    </div>
  </div>
);

export const SkeletonAvatar: React.FC<{ size?: number; className?: string }> = ({
  size = 40,
  className,
}) => (
  <div
    className={clsx('bg-gray-200 rounded-full animate-pulse flex-shrink-0', className)}
    style={{ width: size, height: size }}
  />
);

export const SkeletonStatCard: React.FC = () => (
  <div className="card animate-pulse">
    <div className="flex items-center justify-between">
      <div className="space-y-2 flex-1">
        <div className="h-3 bg-gray-200 rounded w-20" />
        <div className="h-6 bg-gray-200 rounded w-16" />
      </div>
      <div className="h-10 w-10 bg-gray-200 rounded-full" />
    </div>
  </div>
);

export const SkeletonChart: React.FC<{ height?: string }> = ({ height = '320px' }) => (
  <div className="card animate-pulse">
    <div className="h-5 bg-gray-200 rounded w-40 mb-4" />
    <div className="flex items-end gap-1" style={{ height }}>
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="flex-1 bg-gray-200 rounded-t"
          style={{ height: `${30 + Math.random() * 70}%` }}
        />
      ))}
    </div>
  </div>
);

export const SkeletonTable: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 5,
  cols = 4,
}) => (
  <div className="card animate-pulse overflow-hidden">
    {/* Header */}
    <div className="flex gap-4 px-4 py-3 border-b border-gray-100">
      {Array.from({ length: cols }).map((_, i) => (
        <div key={i} className="h-3 bg-gray-200 rounded flex-1" />
      ))}
    </div>
    {/* Rows */}
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex gap-4 px-4 py-3 border-b border-gray-50">
        {Array.from({ length: cols }).map((_, j) => (
          <div key={j} className="h-3 bg-gray-100 rounded flex-1" />
        ))}
      </div>
    ))}
  </div>
);

export const SkeletonPostItem: React.FC = () => (
  <div className="card animate-pulse flex items-center gap-3">
    <div className="h-10 w-10 bg-gray-200 rounded-lg flex-shrink-0" />
    <div className="flex-1 space-y-2">
      <div className="h-4 bg-gray-200 rounded w-2/3" />
      <div className="h-3 bg-gray-100 rounded w-full" />
      <div className="h-3 bg-gray-100 rounded w-1/2" />
    </div>
    <div className="h-6 w-16 bg-gray-200 rounded-full" />
  </div>
);

export const SkeletonCalendar: React.FC = () => (
  <div className="card animate-pulse">
    <div className="h-5 bg-gray-200 rounded w-40 mb-6" />
    <div className="grid grid-cols-7 gap-1">
      {Array.from({ length: 35 }).map((_, i) => (
        <div
          key={i}
          className={clsx(
            'h-16 bg-gray-100 rounded',
            Math.random() > 0.7 && 'bg-gray-200'
          )}
        />
      ))}
    </div>
  </div>
);

export const SkeletonDashboard: React.FC = () => (
  <div className="space-y-6 animate-pulse">
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <SkeletonStatCard />
      <SkeletonStatCard />
      <SkeletonStatCard />
      <SkeletonStatCard />
    </div>
    <SkeletonChart />
    <div className="space-y-3">
      <SkeletonPostItem />
      <SkeletonPostItem />
      <SkeletonPostItem />
    </div>
  </div>
);