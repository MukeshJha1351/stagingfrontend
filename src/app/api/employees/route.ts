import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const apiUrl = process.env.API_URL;
    const apiKey = process.env.API_KEY;
    if (!apiUrl) {
      console.error("API_URL is missing in environment variables.");
      return NextResponse.json({ error: 'API_URL configuration is missing' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get('company_id') || '1';
    const urlApiKey = searchParams.get('api_key');

    const effectiveApiKey = urlApiKey || apiKey;
    const externalEndpoint = `${apiUrl}/get_employees_by_company?company_id=${companyId}`;

    console.log('Fetching employees with API Key:', effectiveApiKey ? `${effectiveApiKey.substring(0, 5)}...` : 'NONE');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(externalEndpoint, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${effectiveApiKey}`,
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
    console.error('Error in /api/employees route:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch employees from external API' },
      { status: 500 }
    );
  }
}
