import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const apiUrl = process.env.API_URL;
    const envApiKey = process.env.API_KEY;
    if (!apiUrl) {
      console.error("API_URL is missing in environment variables.");
      return NextResponse.json({ error: 'API_URL configuration is missing' }, { status: 500 });
    }

    const body = await request.json();
    
    // Auth logic (similar to /api/tasks)
    const uid = body.params?.uid;
    const clientApiKey = body.params?.api_key;
    let effectiveApiKey = clientApiKey || envApiKey;

    if (uid && !clientApiKey) {
      try {
        const authController = new AbortController();
        const authTimeout = setTimeout(() => authController.abort(), 5000);
        const authEndpoint = `${apiUrl}/get_react_auth?user_id=${encodeURIComponent(uid)}`;
        const authRes = await fetch(authEndpoint, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
          signal: authController.signal,
        });
        clearTimeout(authTimeout);
        if (authRes.ok) {
          const authData = await authRes.json();
          if (authData.status === true && authData.api_key) {
            effectiveApiKey = authData.api_key;
          }
        }
      } catch (authErr) {
        console.warn('Server-side auth failed for update, continuing with fallback:', authErr);
      }
    }

    const externalEndpoint = `${apiUrl}/update_task_details`;

    const response = await fetch(externalEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${effectiveApiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`API returned status: ${response.status} from ${externalEndpoint}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error in /api/tasks/update route:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update task via external API' },
      { status: 500 }
    );
  }
}
