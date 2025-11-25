'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';

interface RepoCardProps {
  name: string;
  owner: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  ownershipPercentage: number;
  targetUser: string;
  isPrivate: boolean;
  index: number;
}

const languageColors: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f7df1e',
  Python: '#3572A5',
  Rust: '#dea584',
  Go: '#00ADD8',
  Java: '#b07219',
  'C++': '#f34b7d',
  C: '#555555',
  Ruby: '#701516',
  PHP: '#4F5D95',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  Dart: '#00B4AB',
  Vue: '#41B883',
  Svelte: '#FF3E00',
  CSS: '#563d7c',
  HTML: '#e34c26',
  Shell: '#89e051',
};

export default function RepoCard({
  name,
  owner,
  description,
  language,
  stars,
  forks,
  ownershipPercentage,
  targetUser,
  isPrivate,
  index,
}: RepoCardProps) {
  const langColor = language ? languageColors[language] || '#888888' : '#888888';
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
    >
      <Link href={`/user/${targetUser}/${owner}/${name}`}>
        <div className="glass-card glass-card-hover p-5 h-full cursor-pointer group">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <svg
                className="w-5 h-5 text-[var(--foreground-muted)]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                />
              </svg>
              <h3 className="font-semibold text-[var(--foreground)] group-hover:text-[var(--accent-secondary)] transition-colors">
                {owner !== targetUser && (
                  <span className="text-[var(--foreground-muted)]">{owner}/</span>
                )}
                {name}
              </h3>
              {isPrivate && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--background-tertiary)] text-[var(--foreground-muted)] border border-[var(--glass-border)]">
                  Private
                </span>
              )}
            </div>
          </div>

          {description && (
            <p className="text-sm text-[var(--foreground-muted)] mb-4 line-clamp-2">
              {description}
            </p>
          )}

          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[var(--foreground-muted)]">Your ownership</span>
              {ownershipPercentage === -1 ? (
                <span className="text-sm text-[var(--foreground-dim)]">
                  Unable to load
                </span>
              ) : (
                <span className="text-sm font-bold gradient-text">
                  {ownershipPercentage.toFixed(1)}%
                </span>
              )}
            </div>
            <div className="ownership-bar">
              {ownershipPercentage === -1 ? (
                <div className="ownership-bar-fill bg-[var(--foreground-dim)]/30" style={{ width: '100%' }} />
              ) : (
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${ownershipPercentage}%` }}
                  transition={{ duration: 0.8, delay: index * 0.05 + 0.2 }}
                  className="ownership-bar-fill"
                />
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-[var(--foreground-dim)]">
            {language && (
              <div className="flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: langColor }}
                />
                <span>{language}</span>
              </div>
            )}
            {typeof stars === 'number' && (
              <div className="flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
                <span>{stars.toLocaleString()}</span>
              </div>
            )}
            {typeof forks === 'number' && (
              <div className="flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
                  />
                </svg>
                <span>{forks.toLocaleString()}</span>
              </div>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

