import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const apiUrl = process.env.API_URL;
    const envApiKey = process.env.API_KEY;
    if (!apiUrl) {
      console.error("API_URL is missing in environment variables.");
      return NextResponse.json({ error: 'API_URL configuration is missing' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const company_id = searchParams.get('company_id');
    const urlApiKey = searchParams.get('api_key');

    if (!company_id) {
      return NextResponse.json({ error: 'company_id is required' }, { status: 400 });
    }

    const effectiveApiKey = urlApiKey || envApiKey;
    const externalEndpoint = `${apiUrl}/get_projects_by_company?company_id=${company_id}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    const response = await fetch(externalEndpoint, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(effectiveApiKey ? { 'Authorization': `Bearer ${effectiveApiKey}` } : {})
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`API returned status: ${response.status} from ${externalEndpoint}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error in /api/projects route:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch projects from external API' },
      { status: 500 }
    );
  }
}
