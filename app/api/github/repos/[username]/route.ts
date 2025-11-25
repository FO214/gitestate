import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/app/lib/auth';
import { getContributedRepos, getUser, calculateRepoOwnership, getRateLimit } from '@/app/lib/github';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await params;
    const session = await auth();
    // @ts-expect-error - accessToken is added in callbacks
    const accessToken = session?.accessToken as string | undefined;

    // Check if requesting own repos (can include private)
    const isOwnProfile = session?.user?.name?.toLowerCase() === username.toLowerCase();

    // Check rate limit first
    let rateLimitInfo = null;
    try {
      rateLimitInfo = await getRateLimit(accessToken);
      if (rateLimitInfo.remaining < 10) {
        const resetDate = new Date(rateLimitInfo.reset * 1000);
        return NextResponse.json({
          error: `Rate limited. Resets at ${resetDate.toLocaleTimeString()}`,
          rateLimited: true,
          resetAt: rateLimitInfo.reset,
          authenticated: !!accessToken,
        }, { status: 429 });
      }
    } catch (e) {
      console.error('Failed to check rate limit:', e);
    }

    // Get user info
    const user = await getUser(username, accessToken);

    // Get all repos the user has contributed to
    const repos = await getContributedRepos(username, accessToken);

    // Calculate ownership for each repo (in parallel, limited concurrency)
    // Use smaller batch size to avoid rate limits
    const BATCH_SIZE = 3;
    const reposWithOwnership = [];

    for (let i = 0; i < repos.length; i += BATCH_SIZE) {
      const batch = repos.slice(i, i + BATCH_SIZE);
      const results = await Promise.all(
        batch.map(async (repo) => {
          try {
            const ownership = await calculateRepoOwnership(
              repo.owner.login,
              repo.name,
              username,
              accessToken
            );
            return {
              id: repo.id,
              name: repo.name,
              owner: repo.owner.login,
              description: repo.description,
              language: repo.language,
              stars: repo.stargazers_count ?? 0,
              forks: repo.forks_count ?? 0,
              isPrivate: repo.private ?? false,
              pushedAt: repo.pushed_at,
              ownershipPercentage: ownership.percentage,
              totalLines: ownership.totalLines,
              userLines: ownership.userLines,
              totalCommits: ownership.totalCommits,
              userCommits: ownership.userCommits,
            };
          } catch (error) {
            console.error(`Failed to calculate ownership for ${repo.full_name}:`, error);
            return {
              id: repo.id,
              name: repo.name,
              owner: repo.owner.login,
              description: repo.description,
              language: repo.language,
              stars: repo.stargazers_count ?? 0,
              forks: repo.forks_count ?? 0,
              isPrivate: repo.private ?? false,
              pushedAt: repo.pushed_at,
              ownershipPercentage: -1, // -1 indicates failed to fetch
              totalLines: 0,
              userLines: 0,
              totalCommits: 0,
              userCommits: 0,
            };
          }
        })
      );
      reposWithOwnership.push(...results);
      
      // Small delay between batches to be nice to the API
      if (i + BATCH_SIZE < repos.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    // Filter out empty repos (0 total lines and 0 commits)
    const nonEmptyRepos = reposWithOwnership.filter(
      r => r.ownershipPercentage !== -1 && (r.totalLines > 0 || r.totalCommits > 0)
    );

    // Separate solo projects (100% ownership or only contributor)
    const soloProjects = nonEmptyRepos
      .filter(r => r.ownershipPercentage >= 99.9) // 100% (with float tolerance)
      .sort((a, b) => new Date(b.pushedAt).getTime() - new Date(a.pushedAt).getTime());

    // Collaborative projects (less than 100% ownership)
    const collaborativeProjects = nonEmptyRepos
      .filter(r => r.ownershipPercentage < 99.9)
      .sort((a, b) => b.ownershipPercentage - a.ownershipPercentage);

    return NextResponse.json({
      user: {
        login: user.login,
        name: user.name,
        avatar_url: user.avatar_url,
        bio: user.bio,
        public_repos: user.public_repos,
        followers: user.followers,
        following: user.following,
      },
      repos: collaborativeProjects,
      soloProjects,
      totalRepos: nonEmptyRepos.length,
      isOwnProfile,
      rateLimit: rateLimitInfo,
    });
  } catch (error) {
    console.error('Error fetching repos:', error);
    const message = error instanceof Error ? error.message : 'Failed to fetch repos';
    const isRateLimit = message.toLowerCase().includes('rate limit');
    
    return NextResponse.json(
      { 
        error: message,
        rateLimited: isRateLimit,
      },
      { status: isRateLimit ? 429 : 500 }
    );
  }
}
