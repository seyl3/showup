/**
 * Neynar API client for Farcaster data
 */

const NEYNAR_API_KEY = process.env.NEXT_PUBLIC_NEYNAR_API_KEY;
const NEYNAR_API_URL = 'https://api.neynar.com/v2';

export interface FarcasterUser {
  fid: number;
  username: string;
  display_name: string;
  pfp_url: string;
  follower_count: number;
  following_count: number;
}

export interface FollowingResponse {
  users: FarcasterUser[];
}

/**
 * Get a user's following list
 * @param fid The Farcaster ID of the user
 * @param limit Number of results to return (default: 100)
 * @param cursor Pagination cursor
 */
export async function getUserFollowing(
  fid: number,
  limit: number = 100,
  cursor?: string
): Promise<FollowingResponse> {
  if (!NEYNAR_API_KEY) {
    throw new Error('NEYNAR_API_KEY not configured');
  }

  const params = new URLSearchParams({
    fid: fid.toString(),
    limit: limit.toString(),
    ...(cursor && { cursor }),
  });

  const response = await fetch(
    `${NEYNAR_API_URL}/farcaster/following?${params}`,
    {
      headers: {
        'accept': 'application/json',
        'x-api-key': NEYNAR_API_KEY,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Neynar API error: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Search for Farcaster users by username
 * @param query Search query
 * @param limit Number of results
 */
export async function searchUsers(
  query: string,
  limit: number = 10
): Promise<FarcasterUser[]> {
  if (!NEYNAR_API_KEY) {
    throw new Error('NEYNAR_API_KEY not configured');
  }

  const params = new URLSearchParams({
    q: query,
    limit: limit.toString(),
  });

  const response = await fetch(
    `${NEYNAR_API_URL}/farcaster/user/search?${params}`,
    {
      headers: {
        'accept': 'application/json',
        'x-api-key': NEYNAR_API_KEY,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Neynar API error: ${response.statusText}`);
  }

  const data = await response.json();
  return data.result?.users || [];
}

/**
 * Get user details by FID
 * @param fid Farcaster ID
 */
export async function getUserByFid(fid: number): Promise<FarcasterUser> {
  if (!NEYNAR_API_KEY) {
    throw new Error('NEYNAR_API_KEY not configured');
  }

  const response = await fetch(
    `${NEYNAR_API_URL}/farcaster/user/bulk?fids=${fid}`,
    {
      headers: {
        'accept': 'application/json',
        'x-api-key': NEYNAR_API_KEY,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Neynar API error: ${response.statusText}`);
  }

  const data = await response.json();
  return data.users?.[0];
}
