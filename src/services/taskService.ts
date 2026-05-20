export type NodeType = 'Project' | 'Sub-project' | 'Task' | 'Sub-task';

export interface NodeData {
  id: string;
  color: string;
  title: string;
  subtitle: string;
  duration: string;
  top: number;
  type: NodeType;
  priority?: string;
  plannedTimeMinutes?: number;
  numbersOfDays?: number;
  status?: string;
  stage_name?: string;
  parentTaskId?: string | number;
  createdDatetime?: string;
}

export interface ColumnData {
  date: string;
  nodes: NodeData[];
}

export const DEFAULT_TYPE_COLORS: Record<NodeType, string> = {
  'Project': '#ff8f00',
  'Sub-project': '#00897b',
  'Task': '#1976d2',
  'Sub-task': '#8e24aa',
};

export interface SubTask {
  sub_task_id?: number | string;
  task_id?: number | string;
  id?: number | string;
  name: string;
  assignee_name?: string;
  planned_time_minutes?: number;
  priority?: string;
  status?: string;
  stage_name?: string;
  created_datetime?: string;
}

export interface ExternalTask {
  task_id: number;
  name: string;
  assignee_name?: string;
  planned_time_minutes?: number;
  numbersOfDays?: string | number;
  date_deadline?: string;
  parent_task_id?: string | number;
  project_id?: number | string;
  project_name?: string;
  parent_project_id?: number | string | any[];
  sub_tasks?: SubTask[];
  task_type?: string | boolean;
  auto_created_from_ticket?: boolean;
  priority?: string;
  status?: string;
  stage_name?: string;
  created_datetime?: string;
}

/**
 * Format minutes into a human-readable string like EOS app.
 * e.g. 15 -> "15 minutes", 90 -> "1 hr 30 min", 0 -> "0 minutes"
 */
const formatMinutes = (minutes: number | undefined): string => {
  if (!minutes || minutes <= 0) return '0 minutes';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} minutes`;
  if (mins === 0) return `${hrs} hr`;
  return `${hrs} hr ${mins} min`;
};

/**
 * Map priority string to a readable label.
 * "0" = Normal, "1" = Important, "2" = Very Important, "3" = Urgent
 */
const getPriorityLabel = (priority: string | undefined): string => {
  switch (priority) {
    case '0': return 'Normal';
    case '1': return 'Important';
    case '2': return 'Very Important';
    case '3': return 'Urgent';
    default: return 'Normal';
  }
};

/**
 * Update task details like priority and planned time
 */
export const updateTaskDetailsApi = async (params: {
  task_id: number;
  priority?: string;
  planned_time_minutes?: number;
  date_deadline?: string;
  assignee_id?: number;
  sub_task_id?: number;
  is_subtask?: boolean;
}) => {
  try {
    console.log('updateTaskDetailsApi sending payload:', params);
    const res = await fetch('/api/tasks/update', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        params,
      }),
    });
    if (!res.ok) {
      console.warn(`Failed to update task: ${res.statusText}`);
      return { success: false, error: res.statusText };
    }
    const data = await res.json();
    console.log('updateTaskDetailsApi received response:', data);
    return data;
  } catch (error) {
    console.warn('Error updating task:', error);
    return { success: false };
  }
};

/**
 * Create a new task
 */
export const createTaskApi = async (params: {
  name: string;
  project_id: number;
  assignee_id?: number;
  user_ids?: (string | number)[];
  helper_ids?: (string | number)[];
  contractor_id?: string | number;
  contributor_ids?: (string | number)[];
  planned_time_minutes?: number;
  date_deadline?: string;
  description?: string;
  priority?: string;
  task_type?: string;
  uid?: number;
  api_key?: string;
}) => {
  try {
    const payload = {
      jsonrpc: "2.0",
      method: "call",
      params
    };
    console.log('createTaskApi sending payload:', params);
    const res = await fetch('/api/tasks/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      console.warn(`Failed to create task: ${res.statusText}`);
      return { success: false, error: res.statusText };
    }
    const data = await res.json();
    console.log('createTaskApi received response:', data);
    return data;
  } catch (error) {
    console.warn('Error creating task:', error);
    return { success: false };
  }
};

/**
 * Fetch tasks from the external API and format them for the Project Canvas.
 * Designed to be easily modifiable by developers for mapping real data.
 */
export const fetchTasksFromApi = async (uid?: string, projectId?: number | string): Promise<{ columns: ColumnData[], connections: [string, string][], authUser?: { user_id: number, user_name: string } }> => {
  try {
    const params: any = {
      uid: uid ? Number(uid) : null
    };
    if (projectId) {
      params.project_id = Number(projectId);
    }

    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'call',
        params,
        id: Math.floor(Math.random() * 1000)
      })
    });

    if (!res.ok) {
      console.warn(`Network response was not ok: ${res.status}`);
      return { columns: [], connections: [] };
    }

    const json = await res.json();

    // Check for application level JSON-RPC errors
    if (json.error) {
      console.warn('API Error Response:', json.error);
      throw new Error(json.error.message || 'Server returned an error');
    }

    // Extract records and filter based on auto_created_from_ticket
    console.log("Raw API Response:", JSON.stringify(json, null, 2));
    const rawTasksData: ExternalTask[] = json.result?.tasks || [];
    const rawTasks = rawTasksData.filter(task => task.auto_created_from_ticket === false);

    // Fall back to empty if no tasks natively or after filter
    if (!rawTasks.length) {
      console.warn("No tasks received from API or result was empty. Attempting fallback.");
      throw new Error("Empty tasks list");
    }

    // Pre-process Odoo Arrays into IDs and build relations 
    const extractId = (val: any) => Array.isArray(val) ? String(val[0]) : (val ? String(val) : '');
    const extractName = (val: any) => Array.isArray(val) ? String(val[1]) : '';

    const columnsMap: Record<string, ColumnData> = {};
    const connections: [string, string][] = [];

    // Map API tasks into their actual date columns 
    const uniqueProjects = new Map<string, { name: string, priority: string, minutes: number }>();
    const uniqueSubProjects = new Map<string, { name: string, projId: string, priority: string, minutes: number }>();

    let minDateStr = '2099-12-31';

    // 1. First iteration to discover Projects and Sub-Projects
    rawTasks.forEach((task, index) => {
      if (task.date_deadline && task.date_deadline < minDateStr) {
        minDateStr = task.date_deadline;
      }

      // Extract names before we overwrite the original arrays
      let origProjectName = extractName(task.project_id);
      let origParentProjectName = extractName(task.parent_project_id);

      // Normalize relational fields
      task.project_id = extractId(task.project_id);
      task.parent_project_id = extractId(task.parent_project_id);
      task.parent_task_id = extractId(task.parent_task_id);

      let pId = task.project_id || 'unassigned';
      let pName = task.project_name || origProjectName || `Project ${pId}`;

      const parentPId = task.parent_project_id;
      const tMinutes = task.planned_time_minutes || 0;
      const tPriority = task.priority || "3";

      const updatePriority = (curr: string, next: string) => Number(next) < Number(curr) ? next : curr;

      if (parentPId && parentPId !== '') {
        // This task belongs to a Sub-Project. 
        // Thus, project_id IS the Project (Orange), and parent_project_id is the Sub-Project (Teal).
        const rootProjId = String(parentPId);
        const rootProjName = origParentProjectName || `Project ${rootProjId}`;

        if (!uniqueProjects.has(pId)) {
          uniqueProjects.set(pId, { name: pName, priority: "3", minutes: 0 });
        }
        let projItem = uniqueProjects.get(pId)!;
        projItem.minutes += tMinutes;
        projItem.priority = updatePriority(projItem.priority, tPriority);

        if (!uniqueSubProjects.has(rootProjId)) {
          uniqueSubProjects.set(rootProjId, { name: rootProjName, projId: pId, priority: "3", minutes: 0 });
        }
        let subItem = uniqueSubProjects.get(rootProjId)!;
        subItem.minutes += tMinutes;
        subItem.priority = updatePriority(subItem.priority, tPriority);

      } else {
        // This task belongs to a Root Project directly
        if (!uniqueProjects.has(pId)) {
          uniqueProjects.set(pId, { name: pName, priority: "3", minutes: 0 });
        }
        let projItem = uniqueProjects.get(pId)!;
        projItem.minutes += tMinutes;
        projItem.priority = updatePriority(projItem.priority, tPriority);
      }
    });

    // 2. Setup structural columns for rendering Projects & Sub-projects 
    // By using prefixed keys, they alphabetically sort to index 0 and 1
    const COL_PROJECTS = '0000-01-Projects';
    const COL_SUBPROJECTS = '0000-02-SubProjects';

    if (minDateStr === '2099-12-31') {
      minDateStr = new Date().toISOString().split('T')[0];
    }

    const computeDate = (base: string, offset: number) => {
      const [y, m, d] = base.split('-').map(Number);
      const dateObj = new Date(y, m - 1, d);
      dateObj.setDate(dateObj.getDate() + offset);
      return dateObj.getFullYear() + '-' + String(dateObj.getMonth() + 1).padStart(2, '0') + '-' + String(dateObj.getDate()).padStart(2, '0');
    };

    const projectDate = computeDate(minDateStr, -2);
    const subProjectDate = computeDate(minDateStr, -1);

    columnsMap[COL_PROJECTS] = { date: projectDate, nodes: [] };
    columnsMap[COL_SUBPROJECTS] = { date: subProjectDate, nodes: [] };

    // Place Projects (Orange)
    let projTop = 50;
    uniqueProjects.forEach((projItem, projId) => {
      columnsMap[COL_PROJECTS].nodes.push({
        id: `proj_${projId}`,
        type: 'Project',
        title: projItem.name,
        subtitle: 'Auto-extracted',
        duration: formatMinutes(projItem.minutes),
        color: '#ff8f00',
        top: projTop,
        priority: projItem.priority,
        plannedTimeMinutes: projItem.minutes
      });
      projTop += 200;
    });

    // Place Sub-Projects (Teal) and connect them to Projects
    let subProjTop = 50;
    uniqueSubProjects.forEach((spData, spId) => {
      columnsMap[COL_SUBPROJECTS].nodes.push({
        id: `sp_${spId}`,
        type: 'Sub-project',
        title: spData.name,
        subtitle: 'Managed from Response',
        duration: formatMinutes(spData.minutes),
        color: '#00897b',
        top: subProjTop,
        priority: spData.priority,
        plannedTimeMinutes: spData.minutes
      });
      // Line between Sub-Project (Teal) -> Project (Orange)
      connections.push([`sp_${spId}`, `proj_${spData.projId}`]);
      subProjTop += 100;
    });

    // 3. Populate Tasks and their Sub-Tasks
    const colTops: Record<string, number> = {};
    const getNextTop = (colKey: string, initialTop: number = 50, increment: number = 120) => {
      if (colTops[colKey] === undefined) colTops[colKey] = initialTop;
      const top = colTops[colKey];
      colTops[colKey] += increment;
      return top;
    };

    rawTasks.forEach((task) => {
      const taskDate = task.date_deadline || 'No Date';
      const durationStr = formatMinutes(task.planned_time_minutes);
      const computedDays = Math.max(1, parseInt(String(task.numbersOfDays) || '1', 10));

      // If it has a parent task, it is a Sub-task
      if (task.parent_task_id && task.parent_task_id !== "") {
        const subTaskDateCol = taskDate + '_Sub';
        if (!columnsMap[subTaskDateCol]) {
          columnsMap[subTaskDateCol] = { date: taskDate + ' (Sub)', nodes: [] };
        }

        columnsMap[subTaskDateCol].nodes.push({
          id: `api_${task.task_id}`,
          type: 'Sub-task',
          title: task.name || 'Unnamed Sub-task',
          subtitle: task.assignee_name || 'Unassigned',
          duration: durationStr,
          color: '#8e24aa',
          top: getNextTop(subTaskDateCol, 50, 65 + (task.planned_time_minutes || 0) + 30),
          priority: task.priority,
          plannedTimeMinutes: task.planned_time_minutes,
          numbersOfDays: computedDays,
          status: task.status,
          stage_name: task.stage_name,
          parentTaskId: task.parent_task_id,
          createdDatetime: task.created_datetime,
        });

        // Sub-task connects to its parent task
        connections.push([`api_${task.parent_task_id}`, `api_${task.task_id}`]);

      } else {
        // It is a top-level Task
        if (!columnsMap[taskDate]) {
          columnsMap[taskDate] = { date: taskDate, nodes: [] };
        }

        columnsMap[taskDate].nodes.push({
          id: `api_${task.task_id}`,
          type: 'Task',
          title: task.name || 'Unnamed Task',
          subtitle: task.assignee_name || 'Unassigned',
          duration: durationStr,
          color: '#1976d2',
          top: getNextTop(taskDate, 50, 65 + (task.planned_time_minutes || 0) + 30),
          priority: task.priority,
          plannedTimeMinutes: task.planned_time_minutes,
          numbersOfDays: computedDays,
          status: task.status,
          stage_name: task.stage_name,
          createdDatetime: task.created_datetime,
        });

        // Top-level task connects directly to its Project (which is always task.project_id now)
        connections.push([`proj_${task.project_id}`, `api_${task.task_id}`]);

        // Support for inline nested sub_tasks array provided by backend 
        if (task.sub_tasks && task.sub_tasks.length > 0) {
          const subTaskDateCol = taskDate + '_Sub';
          if (!columnsMap[subTaskDateCol]) {
            columnsMap[subTaskDateCol] = { date: taskDate + ' (Sub)', nodes: [] };
          }

          task.sub_tasks.forEach((st, stIdx) => {
            const stDurationStr = formatMinutes(st.planned_time_minutes);
            const actualStId = st.sub_task_id || st.task_id || st.id || `fallback_${task.task_id}_${stIdx}`;
            const stId = `api_st_${actualStId}`;

            columnsMap[subTaskDateCol].nodes.push({
              id: stId,
              type: 'Sub-task',
              title: st.name || 'Unnamed Sub-task',
              subtitle: st.assignee_name || 'Unassigned',
              duration: stDurationStr,
              color: '#8e24aa',
              top: getNextTop(subTaskDateCol, 50, 65 + (st.planned_time_minutes || 0) + 30),
              plannedTimeMinutes: st.planned_time_minutes,
              priority: st.priority,
              status: st.status,
              stage_name: st.stage_name,
              parentTaskId: task.task_id,
              createdDatetime: st.created_datetime,
            });

            // Inline sub-task connects to its parent task
            connections.push([`api_${task.task_id}`, stId]);
          });
        }
      }
    });

    // Sort columns by true date
    const finalColumns = Object.values(columnsMap).sort((a, b) => {
      // Force Projects and Sub-projects to the front
      if (a.date === 'Projects' && b.date !== 'Projects') return -1;
      if (b.date === 'Projects' && a.date !== 'Projects') return 1;

      if (a.date === 'Sub-projects' && b.date !== 'Sub-projects') return -1;
      if (b.date === 'Sub-projects' && a.date !== 'Sub-projects') return 1;

      return a.date.localeCompare(b.date);
    });

    // Extract auth user info from server response
    const authUser = json._auth || undefined;

    return { columns: finalColumns, connections, authUser };
  } catch (error) {
    console.warn('Fallback triggered due to error fetching/parsing tasks from real API:', error);
    return { columns: [], connections: [] };
  }
};
