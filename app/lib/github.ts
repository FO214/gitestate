import { shouldExcludeFile } from './constants';

const GITHUB_API_BASE = 'https://api.github.com';

// Server-side token for higher rate limits (fallback when user not authenticated)
const SERVER_GITHUB_TOKEN = process.env.GITHUB_TOKEN;

// Get the best available token
function getToken(userToken?: string): string | undefined {
  return userToken || SERVER_GITHUB_TOKEN;
}

interface GitHubUser {
  login: string;
  avatar_url: string;
  name: string | null;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
}

interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  owner: {
    login: string;
    avatar_url: string;
  };
  description: string | null;
  private: boolean;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  size: number;
  default_branch: string;
  pushed_at: string;
  created_at: string;
}

interface ContributorStats {
  author: {
    login: string;
    avatar_url: string;
  } | null;
  total: number;
  weeks: Array<{
    w: number;
    a: number;
    d: number;
    c: number;
  }>;
}

interface SearchCommitResult {
  total_count: number;
  items: Array<{
    repository: {
      id: number;
      name: string;
      full_name: string;
      owner: {
        login: string;
        avatar_url: string;
      };
      description: string | null;
      private: boolean;
      html_url: string;
      language: string | null;
      stargazers_count: number;
      forks_count: number;
      default_branch: string;
      pushed_at: string;
    };
    commit: {
      author: {
        date: string;
      };
    };
  }>;
}

interface CommitDetail {
  sha: string;
  commit: {
    message: string;
    author: {
      name: string;
      date: string;
    };
  };
  author?: {
    login: string;
    avatar_url: string;
  } | null;
  stats?: {
    additions: number;
    deletions: number;
    total: number;
  };
  files?: Array<{
    filename: string;
    additions: number;
    deletions: number;
    changes: number;
    status: string;
  }>;
}

export interface RepoStats {
  repo: GitHubRepo;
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
}

// Rate limit info
interface RateLimitInfo {
  remaining: number;
  reset: number;
  limit: number;
}

let cachedRateLimit: RateLimitInfo | null = null;

// Helper to make authenticated requests with rate limit handling
async function githubFetch<T>(
  endpoint: string,
  accessToken?: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken(accessToken);
  
  // Check if we're rate limited
  if (cachedRateLimit && cachedRateLimit.remaining < 5) {
    const resetTime = new Date(cachedRateLimit.reset * 1000);
    const now = new Date();
    if (resetTime > now) {
      throw new Error(`Rate limited. Resets at ${resetTime.toLocaleTimeString()}. ${token ? '' : 'Sign in with GitHub for higher limits!'}`);
    }
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${GITHUB_API_BASE}${endpoint}`, {
    ...options,
    headers,
    next: { revalidate: 300 }, // Cache for 5 minutes
  });

  // Update rate limit info
  const remaining = response.headers.get('x-ratelimit-remaining');
  const reset = response.headers.get('x-ratelimit-reset');
  const limit = response.headers.get('x-ratelimit-limit');
  
  if (remaining && reset && limit) {
    cachedRateLimit = {
      remaining: parseInt(remaining, 10),
      reset: parseInt(reset, 10),
      limit: parseInt(limit, 10),
    };
  }

  if (response.status === 403) {
    const error = await response.json().catch(() => ({}));
    if (error.message?.includes('rate limit')) {
      throw new Error(`GitHub API rate limited. ${token ? 'Try again in a few minutes.' : 'Sign in with GitHub for 5000 requests/hour!'}`);
    }
    throw new Error(error.message || 'Access forbidden');
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || `GitHub API error: ${response.status}`);
  }

  return response.json();
}

// Get current rate limit status
export async function getRateLimit(accessToken?: string): Promise<RateLimitInfo> {
  const data = await githubFetch<{ rate: RateLimitInfo }>('/rate_limit', accessToken);
  return data.rate;
}

// Get user profile
export async function getUser(username: string, accessToken?: string): Promise<GitHubUser> {
  return githubFetch<GitHubUser>(`/users/${username}`, accessToken);
}

// Get repositories where user has contributed (using Search API)
export async function getContributedRepos(
  username: string,
  accessToken?: string
): Promise<GitHubRepo[]> {
  const repoMap = new Map<number, GitHubRepo>();
  
  try {
    // Search for commits by this user
    const searchResult = await githubFetch<SearchCommitResult>(
      `/search/commits?q=author:${username}&sort=author-date&order=desc&per_page=100`,
      accessToken,
      {
        headers: {
          Accept: 'application/vnd.github.cloak-preview+json',
        },
      }
    );

    // Extract unique repos from search results
    for (const item of searchResult.items) {
      if (item.repository && !repoMap.has(item.repository.id)) {
        repoMap.set(item.repository.id, {
          id: item.repository.id,
          name: item.repository.name,
          full_name: item.repository.full_name,
          owner: item.repository.owner,
          description: item.repository.description,
          private: item.repository.private ?? false,
          html_url: item.repository.html_url,
          language: item.repository.language,
          stargazers_count: item.repository.stargazers_count ?? 0,
          forks_count: item.repository.forks_count ?? 0,
          size: 0,
          default_branch: item.repository.default_branch || 'main',
          pushed_at: item.repository.pushed_at || new Date().toISOString(),
          created_at: item.commit?.author?.date || new Date().toISOString(),
        });
      }
    }
  } catch (error) {
    console.error('Search API failed, falling back to user repos:', error);
  }

  // Also get user's own repos as fallback/supplement
  try {
    const userRepos = await githubFetch<GitHubRepo[]>(
      `/users/${username}/repos?sort=pushed&per_page=100`,
      accessToken
    );
    
    for (const repo of userRepos) {
      if (!repoMap.has(repo.id)) {
        repoMap.set(repo.id, repo);
      }
    }
  } catch (error) {
    console.error('Failed to fetch user repos:', error);
  }

  // If authenticated, also get repos user has access to
  if (getToken(accessToken)) {
    try {
      const allRepos = await githubFetch<GitHubRepo[]>(
        `/user/repos?sort=pushed&per_page=100&affiliation=owner,collaborator,organization_member`,
        accessToken
      );
      
      for (const repo of allRepos) {
        if (!repoMap.has(repo.id)) {
          repoMap.set(repo.id, repo);
        }
      }
    } catch (error) {
      console.error('Failed to fetch accessible repos:', error);
    }
  }

  return Array.from(repoMap.values()).sort(
    (a, b) => new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime()
  );
}

// Get repository contributor statistics with retry logic
export async function getContributorStats(
  owner: string,
  repo: string,
  accessToken?: string
): Promise<ContributorStats[]> {
  const token = getToken(accessToken);
  let attempts = 0;
  const maxAttempts = 3;

  while (attempts < maxAttempts) {
    try {
      const response = await fetch(
        `${GITHUB_API_BASE}/repos/${owner}/${repo}/stats/contributors`,
        {
          headers: {
            Accept: 'application/vnd.github.v3+json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          next: { revalidate: 600 }, // Cache for 10 minutes
        }
      );

      // Check rate limit
      const remaining = response.headers.get('x-ratelimit-remaining');
      if (remaining && parseInt(remaining, 10) < 5) {
        throw new Error('Rate limit low');
      }

      if (response.status === 202) {
        // Stats are being computed, wait and retry
        await new Promise(resolve => setTimeout(resolve, 1500));
        attempts++;
        continue;
      }

      if (response.status === 403) {
        throw new Error('Rate limited');
      }

      // Empty repo or no stats available
      if (response.status === 204) {
        return [];
      }

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      // Handle empty response body
      const text = await response.text();
      if (!text || text.trim() === '') {
        return [];
      }
      
      try {
        const data = JSON.parse(text);
        return Array.isArray(data) ? data : [];
      } catch {
        return [];
      }
    } catch (error) {
      attempts++;
      if (attempts >= maxAttempts) {
        console.error(`Failed to get contributor stats for ${owner}/${repo}:`, error);
        return [];
      }
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  return [];
}

// Get repo info
export async function getRepoInfo(
  owner: string,
  repo: string,
  accessToken?: string
): Promise<GitHubRepo> {
  return githubFetch<GitHubRepo>(`/repos/${owner}/${repo}`, accessToken);
}

// Calculate ownership for a repo using contributor stats
export async function calculateRepoOwnership(
  owner: string,
  repo: string,
  targetUser: string,
  accessToken?: string
): Promise<{
  percentage: number;
  totalLines: number;
  userLines: number;
  totalCommits: number;
  userCommits: number;
  contributors: Array<{
    login: string;
    avatar_url: string;
    percentage: number;
    lines: number;
    commits: number;
  }>;
}> {
  const stats = await getContributorStats(owner, repo, accessToken);

  if (!stats || stats.length === 0) {
    return {
      percentage: 0,
      totalLines: 0,
      userLines: 0,
      totalCommits: 0,
      userCommits: 0,
      contributors: [],
    };
  }

  // Calculate stats for each contributor
  const contributorData = stats
    .filter(s => s.author !== null)
    .map(contributor => {
      const totalAdditions = contributor.weeks.reduce((sum, week) => sum + week.a, 0);
      const totalDeletions = contributor.weeks.reduce((sum, week) => sum + week.d, 0);
      const netLines = Math.max(0, totalAdditions - totalDeletions);
      
      return {
        login: contributor.author?.login || 'Unknown',
        avatar_url: contributor.author?.avatar_url || '',
        lines: netLines,
        additions: totalAdditions,
        commits: contributor.total,
      };
    });

  const totalLines = contributorData.reduce((sum, c) => sum + c.lines, 0);
  const totalCommits = contributorData.reduce((sum, c) => sum + c.commits, 0);
  
  const targetUserStats = contributorData.find(
    c => c.login.toLowerCase() === targetUser.toLowerCase()
  );
  
  const userLines = targetUserStats?.lines || 0;
  const userCommits = targetUserStats?.commits || 0;

  const contributors = contributorData
    .map(c => ({
      login: c.login,
      avatar_url: c.avatar_url,
      lines: c.lines,
      commits: c.commits,
      percentage: totalLines > 0 ? (c.lines / totalLines) * 100 : 0,
    }))
    .sort((a, b) => b.percentage - a.percentage);

  let percentage = 0;
  if (totalLines > 0) {
    percentage = (userLines / totalLines) * 100;
  } else if (totalCommits > 0) {
    percentage = (userCommits / totalCommits) * 100;
  }

  return {
    percentage,
    totalLines,
    userLines,
    totalCommits,
    userCommits,
    contributors,
  };
}

// Get user's commits with stats
export async function getUserCommitsWithStats(
  owner: string,
  repo: string,
  username: string,
  accessToken?: string,
  perPage = 30
): Promise<CommitDetail[]> {
  try {
    const commits = await githubFetch<Array<{ sha: string; commit: { message: string; author: { date: string } }; author?: { login: string; avatar_url: string } | null }>>(
      `/repos/${owner}/${repo}/commits?author=${username}&per_page=${perPage}`,
      accessToken
    ).catch(() => []);

    if (!commits || commits.length === 0) {
      return [];
    }

    // Get detailed stats for each commit (limit to avoid rate limits)
    const commitsToFetch = commits.slice(0, 15);
    const detailedCommits: CommitDetail[] = [];

    for (const commit of commitsToFetch) {
      try {
        const detail = await githubFetch<CommitDetail>(
          `/repos/${owner}/${repo}/commits/${commit.sha}`,
          accessToken
        );
        detailedCommits.push(detail);
      } catch {
        continue;
      }
    }

    return detailedCommits;
  } catch {
    return [];
  }
}

// Get all commits with stats (for top commits from entire repo)
export async function getAllCommitsWithStats(
  owner: string,
  repo: string,
  accessToken?: string,
  perPage = 30
): Promise<CommitDetail[]> {
  try {
    const commits = await githubFetch<Array<{ sha: string; commit: { message: string; author: { date: string } }; author?: { login: string; avatar_url: string } | null }>>(
      `/repos/${owner}/${repo}/commits?per_page=${perPage}`,
      accessToken
    ).catch(() => []);

    if (!commits || commits.length === 0) {
      return [];
    }

    // Get detailed stats for commits (limit to avoid rate limits)
    const commitsToFetch = commits.slice(0, 20);
    const detailedCommits: CommitDetail[] = [];

    for (const commit of commitsToFetch) {
      try {
        const detail = await githubFetch<CommitDetail>(
          `/repos/${owner}/${repo}/commits/${commit.sha}`,
          accessToken
        );
        detailedCommits.push(detail);
      } catch {
        continue;
      }
    }

    return detailedCommits;
  } catch {
    return [];
  }
}

// Get complete repo stats for a user (main function for repo detail page)
export async function getRepoStats(
  owner: string,
  repo: string,
  targetUser: string,
  accessToken?: string
): Promise<RepoStats> {
  // Get repo info
  const repoInfo = await getRepoInfo(owner, repo, accessToken);

  // Get contributor stats and calculate ownership
  const ownership = await calculateRepoOwnership(owner, repo, targetUser, accessToken);

  // Get languages
  const languages = await githubFetch<Record<string, number>>(
    `/repos/${owner}/${repo}/languages`,
    accessToken
  ).catch(() => ({}));

  // Get ALL commits with detailed stats (for top commits from entire repo)
  const allCommitsWithStats = await getAllCommitsWithStats(owner, repo, accessToken);

  // Get user's commits for user-specific stats
  const userCommitsWithStats = await getUserCommitsWithStats(owner, repo, targetUser, accessToken);

  // Sort ALL commits by total changes to find top commits from entire repo
  const topCommits = allCommitsWithStats
    .filter(c => c.stats)
    .sort((a, b) => (b.stats?.total || 0) - (a.stats?.total || 0))
    .slice(0, 5)
    .map(c => ({
      sha: c.sha,
      message: c.commit.message.split('\n')[0],
      date: c.commit.author.date,
      additions: c.stats?.additions || 0,
      deletions: c.stats?.deletions || 0,
      total: c.stats?.total || 0,
      author: c.author ? {
        login: c.author.login,
        avatar_url: c.author.avatar_url,
      } : null,
    }));

  // Recent commits by user (by date)
  const recentCommits = userCommitsWithStats
    .slice(0, 10)
    .map(c => ({
      sha: c.sha,
      message: c.commit.message.split('\n')[0],
      date: c.commit.author.date,
      additions: c.stats?.additions || 0,
      deletions: c.stats?.deletions || 0,
      author: c.author ? {
        login: c.author.login,
        avatar_url: c.author.avatar_url,
      } : null,
    }));

  // Calculate fun stats
  const contributorStats = await getContributorStats(owner, repo, accessToken);
  const userStats = contributorStats.find(
    c => c.author?.login?.toLowerCase() === targetUser.toLowerCase()
  );

  // Longest streak calculation
  let longestStreak = 0;
  let currentStreak = 0;
  const weeklyCommits: number[] = [];
  
  if (userStats) {
    for (const week of userStats.weeks) {
      weeklyCommits.push(week.c);
      if (week.c > 0) {
        currentStreak++;
        longestStreak = Math.max(longestStreak, currentStreak);
      } else {
        currentStreak = 0;
      }
    }
  }

  // Most active day of week (for the target user)
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayCounts = [0, 0, 0, 0, 0, 0, 0];
  
  for (const commit of userCommitsWithStats) {
    const date = new Date(commit.commit.author.date);
    dayCounts[date.getDay()]++;
  }
  
  const maxDayCount = Math.max(...dayCounts);
  const mostActiveDay = maxDayCount > 0 ? dayNames[dayCounts.indexOf(maxDayCount)] : null;

  const totalCommits = userStats?.total || userCommitsWithStats.length;
  const weeksWithCommits = userStats?.weeks.filter(w => w.c > 0).length || 1;
  const avgCommitsPerWeek = Math.round((totalCommits / weeksWithCommits) * 10) / 10;

  // Biggest commit (from entire repo, with author)
  const biggestCommit = topCommits[0] ? {
    sha: topCommits[0].sha,
    message: topCommits[0].message,
    total: topCommits[0].total,
    author: topCommits[0].author?.login || null,
  } : null;

  // First commit date (user's first commit)
  const firstCommitDate = userCommitsWithStats.length > 0
    ? userCommitsWithStats[userCommitsWithStats.length - 1].commit.author.date
    : null;

  return {
    repo: repoInfo,
    ownership: {
      percentage: ownership.percentage,
      totalLines: ownership.totalLines,
      userLines: ownership.userLines,
    },
    contributors: ownership.contributors,
    topCommits,
    languages,
    recentCommits,
    funStats: {
      biggestCommit,
      longestStreak,
      firstCommitDate,
      totalCommits,
      avgCommitsPerWeek,
      mostActiveDay,
    },
  };
}
