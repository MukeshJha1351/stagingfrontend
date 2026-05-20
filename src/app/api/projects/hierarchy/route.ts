import { NextResponse } from 'next/server';

/**
 * GET /api/projects/hierarchy
 * Returns a hierarchical structure of projects and subprojects
 * Query params: company_id, api_key (optional)
 * 
 * Extracts unique projects from get_project_hierarchy endpoint
 */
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

    // Fetch project hierarchy from external API
    const externalEndpoint = `${apiUrl}/get_project_hierarchy`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    const response = await fetch(externalEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(effectiveApiKey ? { 'Authorization': `Bearer ${effectiveApiKey}` } : {})
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'call',
        params: { uid: null },
        id: Math.floor(Math.random() * 1000)
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`API returned status: ${response.status} from ${externalEndpoint}`);
    }

    const data = await response.json();
    const rawTasks = data.result?.tasks || [];

    // Extract unique projects and their hierarchy
    const projects = new Map<string, {
      id: string;
      name: string;
      parent_id: string | null;
      is_main: boolean;
      task_count: number;
      total_planned_time_minutes: number;
    }>();

    const extractId = (val: any) => Array.isArray(val) ? String(val[0]) : (val || val === 0 ? String(val) : '');
    const extractName = (val: any) => Array.isArray(val) ? String(val[1]) : (val ? String(val) : '');

    rawTasks.forEach((task: any) => {
      const projectId = extractId(task.subproject?.id ?? task.project_id);
      if (!projectId) {
        return;
      }

      const projectName =
        task.subproject?.name ||
        task.project_name ||
        extractName(task.project_id) ||
        `Project ${projectId}`;

      const parentProjectId = extractId(task.subproject?.parent_id ?? task.parent_project_id);
      const parentProjectName =
        task.subproject?.parent_name ||
        extractName(task.parent_project_id) ||
        (parentProjectId ? `Project ${parentProjectId}` : '');

      const plannedTime = task.planned_time_minutes || 0;

      if (!projects.has(projectId)) {
        projects.set(projectId, {
          id: projectId,
          name: projectName,
          parent_id: parentProjectId || null,
          is_main: !parentProjectId,
          task_count: 0,
          total_planned_time_minutes: 0
        });
      }

      const proj = projects.get(projectId)!;
      proj.task_count += 1;
      proj.total_planned_time_minutes += plannedTime;

      if (parentProjectId) {
        proj.is_main = false;
        proj.parent_id = parentProjectId;

        if (!projects.has(parentProjectId)) {
          projects.set(parentProjectId, {
            id: parentProjectId,
            name: parentProjectName || `Project ${parentProjectId}`,
            parent_id: null,
            is_main: true,
            task_count: 0,
            total_planned_time_minutes: 0
          });
        } else {
          const parentProj = projects.get(parentProjectId)!;
          if (!parentProj.name || parentProj.name.startsWith('Project ')) {
            parentProj.name = parentProjectName || parentProj.name;
          }
        }
      }
    });

    // Build hierarchical structure
    const mainProjects: any[] = [];
    const projectsArray = Array.from(projects.values());

    projectsArray.forEach(proj => {
      if (proj.is_main) {
        const mainProj: any = {
          ...proj,
          subprojects: []
        };

        // Find all subprojects
        projectsArray.forEach(subProj => {
          if (subProj.parent_id === proj.id) {
            mainProj.subprojects.push(subProj);
          }
        });

        mainProjects.push(mainProj);
      }
    });

    // Sort by name
    mainProjects.sort((a, b) => a.name.localeCompare(b.name));
    mainProjects.forEach(m => m.subprojects.sort((a: any, b: any) => a.name.localeCompare(b.name)));

    return NextResponse.json({
      result: {
        projects: mainProjects,
        total_projects: projects.size,
        total_main_projects: mainProjects.length,
        total_subprojects: projects.size - mainProjects.length
      }
    });
  } catch (error: any) {
    console.error('Error in /api/projects/hierarchy route:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch project hierarchy from external API' },
      { status: 500 }
    );
  }
}
