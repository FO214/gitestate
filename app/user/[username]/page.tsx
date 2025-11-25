'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import Navbar from '@/app/components/Navbar';
import SearchInput from '@/app/components/SearchInput';
import RepoCard from '@/app/components/RepoCard';
import StatsCard from '@/app/components/StatsCard';

interface UserData {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
}

interface RepoData {
  id: number;
  name: string;
  owner: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  isPrivate: boolean;
  pushedAt: string;
  ownershipPercentage: number;
  totalLines: number;
  userLines: number;
}

interface RateLimitInfo {
  remaining: number;
  reset: number;
  limit: number;
}

interface ApiResponse {
  user: UserData;
  repos: RepoData[];
  soloProjects: RepoData[];
  totalRepos: number;
  isOwnProfile: boolean;
  rateLimit?: RateLimitInfo;
  error?: string;
  rateLimited?: boolean;
}

type SortOption = 'ownership' | 'stars' | 'recent' | 'name';

export default function UserPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  const [data, setData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('ownership');
  const [filterLanguage, setFilterLanguage] = useState<string>('all');

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(`/api/github/repos/${username}`);
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'Failed to fetch data');
        }

        setData(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [username]);

  // Get unique languages
  const languages = data?.repos
    ? [...new Set(data.repos.map(r => r.language).filter(Boolean))]
    : [];

  // Sort and filter repos
  const sortedRepos = data?.repos
    ? [...data.repos]
        .filter(r => filterLanguage === 'all' || r.language === filterLanguage)
        .sort((a, b) => {
          switch (sortBy) {
            case 'ownership':
              return b.ownershipPercentage - a.ownershipPercentage;
            case 'stars':
              return b.stars - a.stars;
            case 'recent':
              return new Date(b.pushedAt).getTime() - new Date(a.pushedAt).getTime();
            case 'name':
              return a.name.localeCompare(b.name);
            default:
              return 0;
          }
        })
    : [];

  // Calculate overall stats (include both collaborative and solo projects)
  const allRepos = [...(data?.repos || []), ...(data?.soloProjects || [])];
  const totalOwnership = allRepos.length > 0
    ? allRepos.reduce((sum, r) => sum + r.ownershipPercentage, 0) / allRepos.length
    : 0;

  const totalStars = allRepos.reduce((sum, r) => sum + r.stars, 0) || 0;
  const totalLines = allRepos.reduce((sum, r) => sum + r.userLines, 0) || 0;

  if (loading) {
    return (
      <div className="min-h-screen">
        <div className="animated-gradient-bg grid-pattern" />
        <Navbar />
        <main className="relative z-10 pt-24 px-6 pb-12">
          <div className="max-w-6xl mx-auto">
            <LoadingSkeleton />
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    const isRateLimited = error.toLowerCase().includes('rate limit');
    return (
      <div className="min-h-screen">
        <div className="animated-gradient-bg grid-pattern" />
        <Navbar />
        <main className="relative z-10 pt-24 px-6 pb-12">
          <div className="max-w-6xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card p-12"
            >
              <div className={`w-16 h-16 mx-auto mb-6 rounded-full ${isRateLimited ? 'bg-[var(--warning)]/20' : 'bg-[var(--error)]/20'} flex items-center justify-center`}>
                {isRateLimited ? (
                  <svg className="w-8 h-8 text-[var(--warning)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                ) : (
                  <svg className="w-8 h-8 text-[var(--error)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                )}
              </div>
              <h1 className="text-2xl font-bold mb-4">
                {isRateLimited ? 'Rate Limited' : 'Oops! Something went wrong'}
              </h1>
              <p className="text-[var(--foreground-muted)] mb-4">{error}</p>
              {isRateLimited && (
                <p className="text-sm text-[var(--foreground-dim)] mb-8">
                  GitHub limits unauthenticated requests to 60/hour. Sign in with GitHub for 5,000 requests/hour, 
                  or add a <code className="bg-[var(--background-tertiary)] px-1 rounded">GITHUB_TOKEN</code> to your environment.
                </p>
              )}
              <div className="max-w-md mx-auto">
                <SearchInput />
              </div>
            </motion.div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="animated-gradient-bg grid-pattern" />
      <Navbar />
      
      <main className="relative z-10 pt-24 px-6 pb-12">
        <div className="max-w-6xl mx-auto">
          {/* User Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-8 mb-8"
          >
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
              <img
                src={data?.user.avatar_url}
                alt={data?.user.login}
                className="w-24 h-24 rounded-full border-2 border-[var(--accent-primary)]/30"
              />
              <div className="flex-1 text-center md:text-left">
                <h1 className="text-3xl font-bold mb-1">
                  {data?.user.name || data?.user.login}
                </h1>
                <p className="text-[var(--foreground-muted)] mb-3">@{data?.user.login}</p>
                {data?.user.bio && (
                  <p className="text-[var(--foreground-muted)] max-w-2xl">{data.user.bio}</p>
                )}
              </div>
              <div className="flex gap-6 text-center">
                <div>
                  <div className="text-2xl font-bold gradient-text">{data?.user.followers}</div>
                  <div className="text-sm text-[var(--foreground-muted)]">Followers</div>
                </div>
                <div>
                  <div className="text-2xl font-bold gradient-text">{data?.user.following}</div>
                  <div className="text-sm text-[var(--foreground-muted)]">Following</div>
                </div>
                <div>
                  <div className="text-2xl font-bold gradient-text">{data?.totalRepos}</div>
                  <div className="text-sm text-[var(--foreground-muted)]">Repos</div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Rate Limit Warning */}
          {data?.rateLimit && data.rateLimit.remaining < 100 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 px-4 py-3 rounded-lg bg-[var(--warning)]/10 border border-[var(--warning)]/30 flex items-center gap-3"
            >
              <svg className="w-5 h-5 text-[var(--warning)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="text-sm text-[var(--warning)]">
                API Rate Limit: {data.rateLimit.remaining}/{data.rateLimit.limit} requests remaining. 
                {data.rateLimit.remaining < 20 && ' Sign in with GitHub for higher limits.'}
              </span>
            </motion.div>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <StatsCard
              title="Average Ownership"
              value={`${totalOwnership.toFixed(1)}%`}
              subtitle="Across all repositories"
              index={0}
              icon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              }
            />
            <StatsCard
              title="Total Stars"
              value={totalStars.toLocaleString()}
              subtitle="Combined star count"
              index={1}
              icon={
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              }
            />
            <StatsCard
              title="Lines Owned"
              value={totalLines > 1000000 ? `${(totalLines / 1000000).toFixed(1)}M` : totalLines > 1000 ? `${(totalLines / 1000).toFixed(1)}K` : totalLines.toString()}
              subtitle="Total lines of code"
              index={2}
              icon={
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                </svg>
              }
            />
          </div>

          {/* Solo Projects Section */}
          {data?.soloProjects && data.soloProjects.length > 0 && (
            <SoloProjectsSection 
              soloProjects={data.soloProjects} 
              targetUser={username} 
            />
          )}

          {/* Collaborative Projects Section */}
          {sortedRepos.length > 0 && (
            <>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="flex items-center gap-3 mb-4"
              >
                <div className="w-8 h-8 rounded-lg bg-[var(--background-tertiary)] flex items-center justify-center">
                  <svg className="w-4 h-4 text-[var(--foreground-muted)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-semibold">Collaborative Projects</h2>
                  <p className="text-sm text-[var(--foreground-muted)]">
                    Repos with other contributors
                  </p>
                </div>
              </motion.div>

              {/* Filters */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className="flex flex-col sm:flex-row gap-4 mb-6"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm text-[var(--foreground-muted)]">Sort by:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="glass-input py-2 px-3 text-sm"
                  >
                    <option value="ownership">Ownership %</option>
                    <option value="stars">Stars</option>
                    <option value="recent">Recently Updated</option>
                    <option value="name">Name</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-[var(--foreground-muted)]">Language:</span>
                  <select
                    value={filterLanguage}
                    onChange={(e) => setFilterLanguage(e.target.value)}
                    className="glass-input py-2 px-3 text-sm"
                  >
                    <option value="all">All Languages</option>
                    {languages.map((lang) => (
                      <option key={lang} value={lang!}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="text-sm text-[var(--foreground-dim)] ml-auto self-center">
                  {sortedRepos.length} {sortedRepos.length === 1 ? 'repository' : 'repositories'}
                </div>
              </motion.div>

              {/* Repos Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sortedRepos.map((repo, index) => (
                  <RepoCard
                    key={repo.id}
                    name={repo.name}
                    owner={repo.owner}
                    description={repo.description}
                    language={repo.language}
                    stars={repo.stars}
                    forks={repo.forks}
                    ownershipPercentage={repo.ownershipPercentage}
                    targetUser={username}
                    isPrivate={repo.isPrivate}
                    index={index}
                  />
                ))}
              </div>
            </>
          )}

          {sortedRepos.length === 0 && (!data?.soloProjects || data.soloProjects.length === 0) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <p className="text-[var(--foreground-muted)]">
                No repositories found.
              </p>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-8">
      {/* Header skeleton */}
      <div className="glass-card p-8">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
          <div className="w-24 h-24 rounded-full bg-[var(--background-tertiary)] animate-pulse" />
          <div className="flex-1 space-y-3">
            <div className="h-8 w-48 bg-[var(--background-tertiary)] rounded animate-pulse" />
            <div className="h-4 w-32 bg-[var(--background-tertiary)] rounded animate-pulse" />
            <div className="h-4 w-64 bg-[var(--background-tertiary)] rounded animate-pulse" />
          </div>
        </div>
      </div>

      {/* Stats skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="glass-card p-5">
            <div className="h-4 w-24 bg-[var(--background-tertiary)] rounded animate-pulse mb-3" />
            <div className="h-8 w-16 bg-[var(--background-tertiary)] rounded animate-pulse" />
          </div>
        ))}
      </div>

      {/* Repos skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="glass-card p-5">
            <div className="h-5 w-32 bg-[var(--background-tertiary)] rounded animate-pulse mb-3" />
            <div className="h-4 w-full bg-[var(--background-tertiary)] rounded animate-pulse mb-4" />
            <div className="h-2 w-full bg-[var(--background-tertiary)] rounded animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

// Solo Projects Section with expandable functionality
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

function SoloProjectsSection({
  soloProjects,
  targetUser,
}: {
  soloProjects: RepoData[];
  targetUser: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const COLLAPSED_COUNT = 8;
  
  const displayedProjects = expanded ? soloProjects : soloProjects.slice(0, COLLAPSED_COUNT);
  const hasMore = soloProjects.length > COLLAPSED_COUNT;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="mb-10"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center">
            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <h2 className="text-sm font-semibold">Solo Projects</h2>
          <span className="text-xs text-[var(--foreground-dim)] bg-[var(--background-tertiary)] px-2 py-0.5 rounded-full">
            {soloProjects.length}
          </span>
        </div>
        {hasMore && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-xs text-[var(--accent-secondary)] hover:underline flex items-center gap-1"
          >
            {expanded ? 'Show less' : `Show all ${soloProjects.length}`}
            <svg 
              className={`w-3 h-3 transition-transform ${expanded ? 'rotate-180' : ''}`} 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        )}
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2">
        {displayedProjects.map((repo) => (
          <SoloRepoCard
            key={repo.id}
            name={repo.name}
            owner={repo.owner}
            language={repo.language}
            targetUser={targetUser}
            isPrivate={repo.isPrivate}
          />
        ))}
      </div>
    </motion.div>
  );
}

// Compact mini card for solo projects
function SoloRepoCard({
  name,
  owner,
  language,
  targetUser,
  isPrivate,
}: {
  name: string;
  owner: string;
  language: string | null;
  targetUser: string;
  isPrivate: boolean;
}) {
  const langColor = language ? languageColors[language] || '#888888' : '#888888';

  return (
    <Link href={`/user/${targetUser}/${owner}/${name}`}>
      <motion.div
        whileHover={{ scale: 1.03 }}
        className="glass-card px-2.5 py-2 cursor-pointer group"
      >
        <div className="flex items-center gap-1.5 mb-1">
          {language && (
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: langColor }}
            />
          )}
          <h3 className="font-medium text-xs truncate group-hover:text-[var(--accent-secondary)] transition-colors">
            {name}
          </h3>
        </div>
        {isPrivate && (
          <span className="text-[9px] text-[var(--foreground-dim)]">Private</span>
        )}
      </motion.div>
    </Link>
  );
}

