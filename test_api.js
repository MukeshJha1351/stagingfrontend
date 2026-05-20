const formatMinutes = (minutes) => {
  if (!minutes || minutes <= 0) return '0 minutes';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} minutes`;
  if (mins === 0) return `${hrs} hr`;
  return `${hrs} hr ${mins} min`;
};

const fetchTasksFromApi = async (uid) => {
  const apiUrl = "https://prechordal-unprecedentedly-arnold.ngrok-free.dev";
  const params = {
    uid: uid ? Number(uid) : null
  };

  const res = await fetch(`${apiUrl}/get_project_hierarchy`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer a86c34bf-1ba7-4405-ac5b-aae40810482d`
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      method: 'call',
      params,
      id: Math.floor(Math.random() * 1000)
    })
  });

  const json = await res.json();
  const rawTasksData = json.result?.tasks || [];
  const rawTasks = rawTasksData.filter(task => task.auto_created_from_ticket === false);

  const extractId = (val) => Array.isArray(val) ? String(val[0]) : (val ? String(val) : '');
  const extractName = (val) => Array.isArray(val) ? String(val[1]) : '';

  const columnsMap = {};
  const connections = [];

  const uniqueProjects = new Map();
  const uniqueSubProjects = new Map();

  let minDateStr = '2099-12-31';

  rawTasks.forEach((task) => {
    if (task.date_deadline && task.date_deadline < minDateStr) {
      minDateStr = task.date_deadline;
    }

    let origProjectName = extractName(task.project_id);
    let origParentProjectName = extractName(task.parent_project_id);

    task.project_id = extractId(task.project_id);
    task.parent_project_id = extractId(task.parent_project_id);
    task.parent_task_id = extractId(task.parent_task_id);

    let pId = task.project_id || 'unassigned';
    let pName = task.project_name || origProjectName || `Project ${pId}`;

    const parentPId = task.parent_project_id;
    const tMinutes = task.planned_time_minutes || 0;
    const tPriority = task.priority || "3";

    const updatePriority = (curr, next) => Number(next) < Number(curr) ? next : curr;

    if (parentPId && parentPId !== '') {
      const rootProjId = String(parentPId);
      const rootProjName = origParentProjectName || `Project ${rootProjId}`;

      if (!uniqueProjects.has(pId)) {
        uniqueProjects.set(pId, { name: pName, priority: "3", minutes: 0 });
      }
      let projItem = uniqueProjects.get(pId);
      projItem.minutes += tMinutes;
      projItem.priority = updatePriority(projItem.priority, tPriority);

      if (!uniqueSubProjects.has(rootProjId)) {
        uniqueSubProjects.set(rootProjId, { name: rootProjName, projId: pId, priority: "3", minutes: 0 });
      }
      let subItem = uniqueSubProjects.get(rootProjId);
      subItem.minutes += tMinutes;
      subItem.priority = updatePriority(subItem.priority, tPriority);

    } else {
      if (!uniqueProjects.has(pId)) {
        uniqueProjects.set(pId, { name: pName, priority: "3", minutes: 0 });
      }
      let projItem = uniqueProjects.get(pId);
      projItem.minutes += tMinutes;
      projItem.priority = updatePriority(projItem.priority, tPriority);
    }
  });

  const COL_PROJECTS = '0000-01-Projects';
  const COL_SUBPROJECTS = '0000-02-SubProjects';

  if (minDateStr === '2099-12-31') {
    minDateStr = new Date().toISOString().split('T')[0];
  }

  const computeDate = (base, offset) => {
    const [y, m, d] = base.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    dateObj.setDate(dateObj.getDate() + offset);
    return dateObj.getFullYear() + '-' + String(dateObj.getMonth() + 1).padStart(2, '0') + '-' + String(dateObj.getDate()).padStart(2, '0');
  };

  const projectDate = computeDate(minDateStr, -2);
  const subProjectDate = computeDate(minDateStr, -1);

  columnsMap[COL_PROJECTS] = { date: projectDate, nodes: [] };
  columnsMap[COL_SUBPROJECTS] = { date: subProjectDate, nodes: [] };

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
    connections.push([`sp_${spId}`, `proj_${spData.projId}`]);
    subProjTop += 100;
  });

  const colTops = {};
  const getNextTop = (colKey, initialTop = 50, increment = 120) => {
    if (colTops[colKey] === undefined) colTops[colKey] = initialTop;
    const top = colTops[colKey];
    colTops[colKey] += increment;
    return top;
  };

  rawTasks.forEach((task) => {
    const taskDate = task.date_deadline || 'No Date';
    const durationStr = formatMinutes(task.planned_time_minutes);
    const computedDays = Math.max(1, parseInt(String(task.numbersOfDays) || '1', 10));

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
        top: getNextTop(subTaskDateCol, 50, 65 + (task.planned_time_minutes || 0) + 20),
        priority: task.priority,
        plannedTimeMinutes: task.planned_time_minutes,
        numbersOfDays: computedDays,
        status: task.status,
        stage_name: task.stage_name,
        parentTaskId: task.parent_task_id,
        createdDatetime: task.created_datetime,
      });

      connections.push([`api_${task.parent_task_id}`, `api_${task.task_id}`]);

    } else {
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
        top: getNextTop(taskDate, 50, 65 + (task.planned_time_minutes || 0) + 20),
        priority: task.priority,
        plannedTimeMinutes: task.planned_time_minutes,
        numbersOfDays: computedDays,
        status: task.status,
        stage_name: task.stage_name,
        createdDatetime: task.created_datetime,
      });

      connections.push([`proj_${task.project_id}`, `api_${task.task_id}`]);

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
            top: getNextTop(subTaskDateCol, getNextTop(taskDate, 50, 0) - 100, 65 + (st.planned_time_minutes || 0) + 20),
            plannedTimeMinutes: st.planned_time_minutes,
            priority: st.priority,
            status: st.status,
            stage_name: st.stage_name,
            parentTaskId: task.task_id,
            createdDatetime: st.created_datetime,
          });

          connections.push([`api_${task.task_id}`, stId]);
        });
      }
    }
  });

  const finalColumns = Object.values(columnsMap).sort((a, b) => {
    if (a.date === 'Projects' && b.date !== 'Projects') return -1;
    if (b.date === 'Projects' && a.date !== 'Projects') return 1;
    if (a.date === 'Sub-projects' && b.date !== 'Sub-projects') return -1;
    if (b.date === 'Sub-projects' && a.date !== 'Sub-projects') return 1;
    return a.date.localeCompare(b.date);
  });

  return { columns: finalColumns, connections };
};

async function simulate() {
  const uid = "5";
  const project = { id: 8, name: "EOS Project" };

  try {
    const tasksResult = await fetchTasksFromApi(uid);
    console.log("Total columns returned from API:", tasksResult.columns.length);
    console.log("Total connections returned from API:", tasksResult.connections.length);

    const allNodes = tasksResult.columns.flatMap((c) => c.nodes);
    const projects = allNodes.filter((n) => n.type === 'Project');
    const uniqueProjects = Array.from(new Set(projects.map((p) => p.title)));
    console.log("Unique Projects in data:", uniqueProjects);

    let activeProjTitle = 'All';
    const matchedProj = projects.find((n) => project.id && n.id === `proj_${project.id}`)
      || allNodes.find((n) => n.type === 'Sub-project' && project.id && n.id === `sp_${project.id}`);
    
    if (matchedProj) {
      activeProjTitle = matchedProj.title;
      console.log("Matched project name:", activeProjTitle);
    } else {
      activeProjTitle = project.name;
      console.log("FALLBACK to project.name:", activeProjTitle);
    }

    const rootIds = [];
    projects.forEach((n) => {
      if (n.title === activeProjTitle) {
        rootIds.push(n.id);
      } else if (project && project.id && n.id === `proj_${project.id}`) {
        rootIds.push(n.id);
      }
    });

    allNodes.forEach((n) => {
      if (n.type === 'Sub-project') {
        if (n.title === activeProjTitle) {
          rootIds.push(n.id);
        } else if (project && project.id && n.id === `sp_${project.id}`) {
          rootIds.push(n.id);
        }
      }
    });

    console.log("Root IDs identified:", rootIds);

    const getDescendants = (rootId, conns) => {
      const children = conns.filter(c => c[0] === rootId).map(c => c[1]);
      let allDescendants = [...children];
      for (const child of children) {
        allDescendants = allDescendants.concat(getDescendants(child, conns));
      }
      return allDescendants;
    };

    const validSet = new Set();
    for (const rootId of rootIds) {
      validSet.add(rootId);
      const desc = getDescendants(rootId, tasksResult.connections);
      console.log(`Descendants for ${rootId}:`, desc);
      desc.forEach(d => validSet.add(d));
    }

    console.log("validSet size:", validSet.size);
    console.log("validSet contents:", Array.from(validSet));

    const cleanedColumns = tasksResult.columns
      .filter((c) => c.nodes.length === 0 || !c.nodes.every((n) => n.type === 'Sub-project'))
      .map((c) => {
        const filteredNodes = c.nodes.filter((n) => n.type !== 'Sub-project' && n.type !== 'Project' && (activeProjTitle === 'All' || validSet.has(n.id)));
        return {
          ...c,
          nodes: filteredNodes
        };
      })
      .filter((c) => {
        const isNonDateCol = c.date.includes('Projects') || c.date.includes('Sub-projects') || isNaN(Date.parse(c.date.replace(' (Sub)', '')));
        if (isNonDateCol) {
          return c.nodes.length > 0;
        }
        return true;
      });

    console.log("Cleaned Columns count:", cleanedColumns.length);
    cleanedColumns.forEach(c => {
      if (c.nodes.length > 0) {
        console.log(`Column ${c.date} has ${c.nodes.length} nodes:`, c.nodes.map(n => `${n.title} (${n.type})`));
      }
    });

  } catch (err) {
    console.error("Simulation error:", err);
  }
}

simulate();
