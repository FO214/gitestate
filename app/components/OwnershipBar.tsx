'use client';

import { motion } from 'framer-motion';

interface OwnershipBarProps {
  percentage: number;
  label?: string;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  animated?: boolean;
  delay?: number;
}

export default function OwnershipBar({
  percentage,
  label,
  showLabel = true,
  size = 'md',
  animated = true,
  delay = 0,
}: OwnershipBarProps) {
  const heights = {
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-3',
  };

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex items-center justify-between mb-1.5">
          {label && (
            <span className="text-sm text-[var(--foreground-muted)] truncate mr-2">
              {label}
            </span>
          )}
          <span className="text-sm font-semibold gradient-text whitespace-nowrap">
            {percentage.toFixed(1)}%
          </span>
        </div>
      )}
      <div className={`ownership-bar ${heights[size]}`}>
        {animated ? (
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(percentage, 100)}%` }}
            transition={{ duration: 0.8, delay, ease: 'easeOut' }}
            className="ownership-bar-fill"
          />
        ) : (
          <div
            className="ownership-bar-fill"
            style={{ width: `${Math.min(percentage, 100)}%` }}
          />
        )}
      </div>
    </div>
  );
}

