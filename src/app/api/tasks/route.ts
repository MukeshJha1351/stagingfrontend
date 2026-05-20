import { NextResponse } from 'next/server';

/**
 * Strip task down to only the fields the frontend actually uses.
 * This reduces response from ~1.7 MB to ~50 KB by removing:
 * - timesheet_ids (huge arrays)
 * - assignee_details (contains base64 images!)
 * - attachments, image_ids, helper_details
 * - description, activity_line_ids, etc.
 */
function stripTask(task: any): any {
  const stripped: any = {
    project_id: task.project_id,
    project_name: task.project_name,
    parent_project_id: task.parent_project_id,
    task_id: task.task_id,
    name: task.name,
    parent_task_id: task.parent_task_id,
    assignee_name: task.assignee_name,
    planned_time_minutes: task.planned_time_minutes,
    numbersOfDays: task.numbersOfDays,
    date_deadline: task.date_deadline,
    priority: task.priority,
    status: task.status,
    stage_name: task.stage_name,
    task_type: task.task_type,
    auto_created_from_ticket: task.auto_created_from_ticket,
    created_datetime: task.created_datetime,
  };

  // Recursively strip sub_tasks
  if (task.sub_tasks && Array.isArray(task.sub_tasks)) {
    stripped.sub_tasks = task.sub_tasks.map(stripTask);
  } else {
    stripped.sub_tasks = [];
  }

  return stripped;
}

/**
 * POST /api/tasks
 * Accepts { uid } in body params.
 * Internally:
 *  1. Calls get_react_auth to get api_key for the user (if uid provided)
 *  2. Uses that api_key to fetch get_project_hierarchy
 *  3. Strips response to only fields the frontend needs (~95% size reduction)
 */
export async function POST(request: Request) {
  try {
    const apiUrl = process.env.API_URL;
    const envApiKey = process.env.API_KEY;
    if (!apiUrl) {
      console.error("API_URL is missing in environment variables.");
      return NextResponse.json({ error: 'API_URL configuration is missing' }, { status: 500 });
    }

    // Parse incoming JSON
    let body;
    try {
      body = await request.json();
    } catch {
      body = { jsonrpc: '2.0', params: {} };
    }

    const uid = body.params?.uid;
    const clientApiKey = body.params?.api_key;
    let effectiveApiKey = clientApiKey || envApiKey;
    let authUser = null;

    const startTime = Date.now();

    // ---- Step 1: Auto-authenticate if uid is provided and no api_key ----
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
            authUser = { user_id: authData.user_id, user_name: authData.user_name };
            console.log(`Auth OK (${Date.now() - startTime}ms): ${authData.user_name}, key: ${authData.api_key.substring(0, 5)}...`);
          }
        }
      } catch (authErr: any) {
        console.warn('Server-side auth failed, continuing with fallback key:', authErr?.message);
      }
    }

    console.log('Fetching tasks for UID:', uid || 'NONE', '| API Key:', effectiveApiKey ? `${effectiveApiKey.substring(0, 5)}...` : 'NONE');

    // ---- Step 2: Fetch tasks from Odoo ----
    const externalEndpoint = `${apiUrl}/get_project_hierarchy`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    const response = await fetch(externalEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${effectiveApiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`API returned status: ${response.status} from ${externalEndpoint}`);
    }

    const data = await response.json();
    const rawTasks = data.result?.tasks || [];
    const taskCount = rawTasks.length;

    // ---- Step 3: Strip heavy fields (images, timesheets, attachments) ----
    // This reduces ~1.7 MB → ~50 KB (95%+ reduction)
    const strippedTasks = rawTasks.map(stripTask);
    
    const strippedData: any = {
      result: { tasks: strippedTasks }
    };

    // Include auth info in response
    if (authUser) {
      strippedData._auth = authUser;
    }

    const totalTime = Date.now() - startTime;
    const originalSize = JSON.stringify(data).length;
    const strippedSize = JSON.stringify(strippedData).length;
    console.log(`Tasks: ${taskCount} | Original: ${(originalSize / 1024).toFixed(0)} KB → Stripped: ${(strippedSize / 1024).toFixed(0)} KB (${Math.round((1 - strippedSize / originalSize) * 100)}% smaller) | ${totalTime}ms`);

    return NextResponse.json(strippedData);
  } catch (error: any) {
    console.error('Error in /api/tasks route:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch tasks from external API' },
      { status: 500 }
    );
  }
}
