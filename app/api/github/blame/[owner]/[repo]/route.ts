import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/app/lib/auth';
import { getRepoStats, getUser } from '@/app/lib/github';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ owner: string; repo: string }> }
) {
  try {
    const { owner, repo } = await params;
    const { searchParams } = new URL(request.url);
    const targetUser = searchParams.get('user');

    if (!targetUser) {
      return NextResponse.json(
        { error: 'Missing user parameter' },
        { status: 400 }
      );
    }

    const session = await auth();
    // @ts-expect-error - accessToken is added in callbacks
    const accessToken = session?.accessToken as string | undefined;

    // Get target user info
    const user = await getUser(targetUser, accessToken);

    // Get complete repo stats
    const stats = await getRepoStats(owner, repo, targetUser, accessToken);

    return NextResponse.json({
      user: {
        login: user.login,
        name: user.name,
        avatar_url: user.avatar_url,
      },
      ...stats,
    });
  } catch (error) {
    console.error('Error fetching repo stats:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch repo stats' },
      { status: 500 }
    );
  }
}
