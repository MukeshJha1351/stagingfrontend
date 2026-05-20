import { NextResponse } from 'next/server';

/**
 * GET /api/auth?user_id=10
 * Proxies to Odoo's get_react_auth endpoint to get user-specific API key.
 * Response: { status: true, user_name: "...", user_id: 10, api_key: "..." }
 */
export async function GET(request: Request) {
  try {
    const apiUrl = process.env.API_URL;
    if (!apiUrl) {
      console.error("API_URL is missing in environment variables.");
      return NextResponse.json({ error: 'API_URL configuration is missing' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('user_id');

    if (!userId) {
      return NextResponse.json({ error: 'user_id is required' }, { status: 400 });
    }

    const externalEndpoint = `${apiUrl}/get_react_auth?user_id=${encodeURIComponent(userId)}`;
    
    console.log('Auth: Fetching API key for user_id:', userId);

    // 10-second timeout to prevent hanging on slow Ngrok
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(externalEndpoint, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Auth API returned status: ${response.status} from ${externalEndpoint}`);
    }

    const data = await response.json();
    console.log('Auth: Got api_key for user:', data.user_name || userId);
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error in /api/auth route:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to authenticate user' },
      { status: 500 }
    );
  }
}
