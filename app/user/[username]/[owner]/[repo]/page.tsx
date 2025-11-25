'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import Navbar from '@/app/components/Navbar';
import OwnershipBar from '@/app/components/OwnershipBar';
import StatsCard from '@/app/components/StatsCard';

interface RepoStats {
  user: {
    login: string;
    name: string | null;
    avatar_url: string;
  };
  repo: {
    name: string;
    full_name: string;
    description: string | null;
    html_url: string;
    stargazers_count: number;
    forks_count: number;
    language: string | null;
    default_branch: string;
  };
  ownership: {
    percentage: number;
    totalLines: number;
    userLines: number;
  };
  contributors: Array<{
    login: string;
    avatar_url: string;
    percentage: number;
    lines: number;
    commits: number;
  }>;
  topCommits: Array<{
    sha: string;
    message: string;
    date: string;
    additions: number;
    deletions: number;
    total: number;
    author: {
      login: string;
      avatar_url: string;
    } | null;
  }>;
  languages: Record<string, number>;
  recentCommits: Array<{
    sha: string;
    message: string;
    date: string;
    additions: number;
    deletions: number;
    author: {
      login: string;
      avatar_url: string;
    } | null;
  }>;
  funStats: {
    biggestCommit: { sha: string; message: string; total: number; author: string | null } | null;
    longestStreak: number;
    firstCommitDate: string | null;
    totalCommits: number;
    avgCommitsPerWeek: number;
    mostActiveDay: string | null;
  };
  error?: string;
}

export default function RepoDetailPage({
  params,
}: {
  params: Promise<{ username: string; owner: string; repo: string }>;
}) {
  const { username, owner, repo } = use(params);
  const [data, setData] = useState<RepoStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError(null);
        const response = await fetch(
          `/api/github/blame/${owner}/${repo}?user=${username}`
        );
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
  }, [username, owner, repo]);

  // Calculate language percentages
  const totalLangBytes = data?.languages
    ? Object.values(data.languages).reduce((a, b) => a + b, 0)
    : 0;

  const languagePercentages = data?.languages
    ? Object.entries(data.languages)
        .map(([lang, bytes]) => ({
          name: lang,
          percentage: (bytes / totalLangBytes) * 100,
        }))
        .sort((a, b) => b.percentage - a.percentage)
        .slice(0, 6)
    : [];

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
    return (
      <div className="min-h-screen">
        <div className="animated-gradient-bg grid-pattern" />
        <Navbar />
        <main className="relative z-10 pt-24 px-6 pb-12">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card p-12 text-center"
            >
              <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-[var(--error)]/20 flex items-center justify-center">
                <svg className="w-8 h-8 text-[var(--error)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold mb-4">Failed to load repository</h1>
              <p className="text-[var(--foreground-muted)] mb-8">{error}</p>
              <Link
                href={`/user/${username}`}
                className="text-[var(--accent-secondary)] hover:underline"
              >
                ← Back to profile
              </Link>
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
          {/* Breadcrumb */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-6"
          >
            <Link
              href={`/user/${username}`}
              className="text-[var(--foreground-muted)] hover:text-[var(--accent-secondary)] transition-colors inline-flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to {username}&apos;s profile
            </Link>
          </motion.div>

          {/* Repo Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-8 mb-8"
          >
            <div className="flex flex-col md:flex-row gap-6 items-start">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <svg className="w-6 h-6 text-[var(--foreground-muted)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                  </svg>
                  <h1 className="text-2xl font-bold">
                    <span className="text-[var(--foreground-muted)]">{owner}/</span>
                    {repo}
                  </h1>
                </div>
                {data?.repo.description && (
                  <p className="text-[var(--foreground-muted)] mb-4">{data.repo.description}</p>
                )}
                <div className="flex items-center gap-4 text-sm text-[var(--foreground-dim)]">
                  {data?.repo.language && (
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-[var(--accent-primary)]" />
                      {data.repo.language}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                    {data?.repo.stargazers_count?.toLocaleString() ?? 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                    </svg>
                    {data?.repo.forks_count?.toLocaleString() ?? 0}
                  </span>
                  <a
                    href={data?.repo.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--accent-secondary)] hover:underline ml-auto"
                  >
                    View on GitHub →
                  </a>
                </div>
              </div>

              {/* Big ownership stat */}
              <div className="glass-card p-6 text-center min-w-[180px]">
                <div className="text-5xl font-bold gradient-text mb-1">
                  {data?.ownership.percentage.toFixed(1)}%
                </div>
                <div className="text-sm text-[var(--foreground-muted)]">
                  {username}&apos;s ownership
                </div>
              </div>
            </div>
          </motion.div>

          {/* Main stats grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatsCard
              title="Lines Owned"
              value={formatNumber(data?.ownership.userLines || 0)}
              subtitle={`of ${formatNumber(data?.ownership.totalLines || 0)} total`}
              index={0}
              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" /></svg>}
            />
            <StatsCard
              title="Total Commits"
              value={data?.funStats.totalCommits || 0}
              subtitle="To this repository"
              index={1}
              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>}
            />
            <StatsCard
              title="Longest Streak"
              value={`${data?.funStats.longestStreak || 0} weeks`}
              subtitle="Consecutive activity"
              index={2}
              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>}
            />
            <StatsCard
              title="Most Active"
              value={data?.funStats.mostActiveDay || 'N/A'}
              subtitle="Day of the week"
              index={3}
              icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Contributors */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card p-6"
            >
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-[var(--accent-primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                Top Contributors
              </h2>
              <div className="space-y-4">
                {data?.contributors.slice(0, 8).map((contributor, index) => (
                  <div key={contributor.login} className="flex items-center gap-3">
                    <img
                      src={contributor.avatar_url}
                      alt={contributor.login}
                      className="w-8 h-8 rounded-full"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`text-sm font-medium truncate ${
                            contributor.login.toLowerCase() === username.toLowerCase()
                              ? 'gradient-text'
                              : ''
                          }`}
                        >
                          {contributor.login}
                        </span>
                        <span className="text-sm text-[var(--foreground-muted)]">
                          {contributor.percentage.toFixed(1)}%
                        </span>
                      </div>
                      <OwnershipBar
                        percentage={contributor.percentage}
                        showLabel={false}
                        size="sm"
                        delay={index * 0.05}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Top 5 Biggest Commits (from entire repo) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="glass-card p-6"
            >
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-[var(--accent-primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                Biggest Commits
                <span className="text-xs font-normal text-[var(--foreground-dim)]">(repo-wide)</span>
              </h2>
              <div className="space-y-3">
                {data?.topCommits && data.topCommits.length > 0 ? (
                  data.topCommits.map((commit, index) => (
                    <div key={commit.sha} className="flex gap-3 items-start">
                      <div className="flex items-center justify-center w-6 h-6 rounded-full bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] text-white text-xs font-bold flex-shrink-0">
                        {index + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {commit.author && (
                            <img
                              src={commit.author.avatar_url}
                              alt={commit.author.login}
                              className="w-4 h-4 rounded-full"
                            />
                          )}
                          <span className={`text-xs font-medium ${
                            commit.author?.login.toLowerCase() === username.toLowerCase()
                              ? 'text-[var(--accent-secondary)]'
                              : 'text-[var(--foreground-muted)]'
                          }`}>
                            {commit.author?.login || 'Unknown'}
                          </span>
                        </div>
                        <p className="text-sm truncate mb-1">{commit.message}</p>
                        <div className="flex items-center gap-3 text-xs text-[var(--foreground-dim)]">
                          <span className="text-[var(--success)]">+{commit.additions}</span>
                          <span className="text-[var(--error)]">-{commit.deletions}</span>
                          <span className="text-[var(--foreground-muted)]">{commit.total} changes</span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-[var(--foreground-muted)]">No commits found</p>
                )}
              </div>
            </motion.div>

            {/* Languages */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="glass-card p-6"
            >
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-[var(--accent-primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
                Language Breakdown
              </h2>
              {/* Language bar */}
              <div className="h-4 rounded-full overflow-hidden flex mb-4">
                {languagePercentages.map((lang, index) => (
                  <motion.div
                    key={lang.name}
                    initial={{ width: 0 }}
                    animate={{ width: `${lang.percentage}%` }}
                    transition={{ duration: 0.8, delay: index * 0.1 }}
                    className="h-full"
                    style={{
                      backgroundColor: getLanguageColor(lang.name),
                    }}
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {languagePercentages.map((lang) => (
                  <div key={lang.name} className="flex items-center gap-2 text-sm">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: getLanguageColor(lang.name) }}
                    />
                    <span className="text-[var(--foreground-muted)]">{lang.name}</span>
                    <span className="ml-auto font-medium">{lang.percentage.toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Recent Commits */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="glass-card p-6"
            >
              <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <svg className="w-5 h-5 text-[var(--accent-primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Recent Commits
              </h2>
              <div className="space-y-3">
                {data?.recentCommits.slice(0, 6).map((commit) => (
                  <div key={commit.sha} className="flex gap-3">
                    <div className="w-2 h-2 rounded-full bg-[var(--accent-primary)] mt-2 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm truncate">{commit.message}</p>
                      <div className="flex items-center gap-2 text-xs text-[var(--foreground-dim)]">
                        <span>{formatDate(commit.date)}</span>
                        {(commit.additions > 0 || commit.deletions > 0) && (
                          <>
                            <span className="text-[var(--success)]">+{commit.additions}</span>
                            <span className="text-[var(--error)]">-{commit.deletions}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {(!data?.recentCommits || data.recentCommits.length === 0) && (
                  <p className="text-sm text-[var(--foreground-muted)]">No recent commits found</p>
                )}
              </div>
            </motion.div>
          </div>

          {/* Fun Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mt-8 glass-card p-6"
          >
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-[var(--accent-primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
              Fun Facts
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {data?.funStats.biggestCommit && (
                <div>
                  <p className="text-sm text-[var(--foreground-muted)] mb-1">Biggest Commit</p>
                  <p className="font-medium text-sm truncate">{data.funStats.biggestCommit.message}</p>
                  <p className="text-xs text-[var(--accent-secondary)]">{data.funStats.biggestCommit.total} changes</p>
                </div>
              )}
              {data?.funStats.firstCommitDate && (
                <div>
                  <p className="text-sm text-[var(--foreground-muted)] mb-1">First Contribution</p>
                  <p className="font-medium">{formatDate(data.funStats.firstCommitDate)}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-[var(--foreground-muted)] mb-1">Activity Streak</p>
                <p className="font-medium">{data?.funStats.longestStreak || 0} consecutive weeks</p>
              </div>
              <div>
                <p className="text-sm text-[var(--foreground-muted)] mb-1">Avg Commits/Week</p>
                <p className="font-medium">{data?.funStats.avgCommitsPerWeek || 0}</p>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-8">
      <div className="glass-card p-8">
        <div className="h-8 w-64 bg-[var(--background-tertiary)] rounded animate-pulse mb-4" />
        <div className="h-4 w-full bg-[var(--background-tertiary)] rounded animate-pulse mb-4" />
        <div className="h-4 w-1/2 bg-[var(--background-tertiary)] rounded animate-pulse" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass-card p-5">
            <div className="h-4 w-24 bg-[var(--background-tertiary)] rounded animate-pulse mb-3" />
            <div className="h-8 w-16 bg-[var(--background-tertiary)] rounded animate-pulse" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {[1, 2].map((i) => (
          <div key={i} className="glass-card p-6">
            <div className="h-6 w-32 bg-[var(--background-tertiary)] rounded animate-pulse mb-4" />
            <div className="space-y-3">
              {[1, 2, 3, 4].map((j) => (
                <div key={j} className="h-8 bg-[var(--background-tertiary)] rounded animate-pulse" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toString();
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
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
  SCSS: '#c6538c',
  Lua: '#000080',
  R: '#198CE7',
};

function getLanguageColor(lang: string): string {
  return languageColors[lang] || '#888888';
}
