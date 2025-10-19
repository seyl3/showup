import { NextResponse } from 'next/server';
import { getUserFollowing } from '../../../lib/neynar';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const fid = searchParams.get('fid');
    const limit = searchParams.get('limit');
    const cursor = searchParams.get('cursor');

    if (!fid) {
      return NextResponse.json(
        { error: 'FID is required' },
        { status: 400 }
      );
    }

    const data = await getUserFollowing(
      parseInt(fid),
      limit ? parseInt(limit) : 100,
      cursor || undefined
    );

    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching following:', error);
    return NextResponse.json(
      { error: 'Failed to fetch following list' },
      { status: 500 }
    );
  }
}
