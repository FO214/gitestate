'use client';

import { motion } from 'framer-motion';
import { ReactNode } from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: string;
  index?: number;
}

export default function StatsCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  trendValue,
  index = 0,
}: StatsCardProps) {
  const trendColors = {
    up: 'text-[var(--success)]',
    down: 'text-[var(--error)]',
    neutral: 'text-[var(--foreground-muted)]',
  };

  const trendIcons = {
    up: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
      </svg>
    ),
    down: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
      </svg>
    ),
    neutral: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14" />
      </svg>
    ),
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.1 }}
      className="glass-card p-5"
    >
      <div className="flex items-start justify-between mb-3">
        <span className="text-sm text-[var(--foreground-muted)]">{title}</span>
        {icon && (
          <div className="text-[var(--accent-primary)] opacity-60">{icon}</div>
        )}
      </div>
      
      <div className="flex items-end gap-2">
        <span className="text-3xl font-bold gradient-text">{value}</span>
        {trend && trendValue && (
          <div className={`flex items-center gap-1 mb-1 ${trendColors[trend]}`}>
            {trendIcons[trend]}
            <span className="text-sm font-medium">{trendValue}</span>
          </div>
        )}
      </div>
      
      {subtitle && (
        <p className="text-sm text-[var(--foreground-dim)] mt-1">{subtitle}</p>
      )}
    </motion.div>
  );
}

