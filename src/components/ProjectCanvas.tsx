"use client";

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { fetchTasksFromApi, updateTaskDetailsApi, createTaskApi, NodeType, NodeData, ColumnData, DEFAULT_TYPE_COLORS } from '../services/taskService';

function MultiSelectDropdown({ 
  options, 
  selectedIds, 
  onChange, 
  placeholder,
  singleSelect
}: { 
  options: {id: string | number, name: string}[], 
  selectedIds: (string | number)[], 
  onChange: (newIds: (string | number)[]) => void,
  placeholder: string,
  singleSelect?: boolean
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef]);

  const selectedOptions = options.filter(o => selectedIds.includes(o.id));
  const filteredOptions = options.filter(o => o.name.toLowerCase().includes(search.toLowerCase()));

  const toggleOption = (id: string | number) => {
    if (singleSelect) {
      if (selectedIds.includes(id)) {
        onChange([]);
      } else {
        onChange([id]);
      }
      setIsOpen(false);
    } else {
      if (selectedIds.includes(id)) {
        onChange(selectedIds.filter(i => i !== id));
      } else {
        onChange([...selectedIds, id]);
      }
    }
  };

  return (
    <div ref={wrapperRef} style={{ position: 'relative', width: '100%', fontFamily: 'inherit' }}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        style={{ 
          display: 'flex', flexWrap: 'wrap', gap: '6px', padding: '6px 14px', minHeight: '40px',
          border: isOpen ? '1px solid #4051b5' : '1px solid #ddd', borderRadius: '4px', cursor: 'text',
          alignItems: 'center', backgroundColor: '#fff'
        }}
      >
        {selectedOptions.length === 0 && <span style={{ color: '#999', fontSize: '14px' }}>{placeholder}</span>}
        {selectedOptions.map(opt => (
          <div key={opt.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#eef2ff', color: '#333', fontSize: '12px', padding: '4px 10px', borderRadius: '12px', border: '1px solid #d0d7ff' }}>
            {opt.name}
            <span 
              onClick={(e) => { e.stopPropagation(); toggleOption(opt.id); }}
              style={{ cursor: 'pointer', color: '#999', marginLeft: '4px', fontSize: '14px', lineHeight: '10px' }}
            >
              &times;
            </span>
          </div>
        ))}
        <div style={{ marginLeft: 'auto', color: '#999', display: 'flex', alignItems: 'center', gap: '8px' }}>
          {selectedIds.length > 0 && (
            <span onClick={(e) => { e.stopPropagation(); onChange([]); }} style={{ cursor: 'pointer', fontSize: '16px' }}>&times;</span>
          )}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}><polyline points="6 9 12 15 18 9"></polyline></svg>
        </div>
      </div>

      {isOpen && (
        <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '4px', backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '4px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 100 }}>
          <div style={{ padding: '8px' }}>
            <input 
              type="text" 
              placeholder="Search..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              style={{ width: '100%', padding: '8px 12px', border: '1px solid #4051b5', borderRadius: '4px', fontSize: '13px', outline: 'none' }}
            />
          </div>
          <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
            {filteredOptions.map(opt => {
              const isSelected = selectedIds.includes(opt.id);
              return (
                <div 
                  key={opt.id} 
                  onClick={() => toggleOption(opt.id)}
                  style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', cursor: 'pointer', fontSize: '13px', backgroundColor: isSelected ? '#f5f7ff' : '#fff', borderBottom: '1px solid #f1f1f1' }}
                >
                  <span style={{ color: '#333' }}>{opt.name}</span>
                  {isSelected && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4051b5" strokeWidth="2"><polyline points="20 6 9 17 4 12"></polyline></svg>}
                </div>
              );
            })}
            {filteredOptions.length === 0 && <div style={{ padding: '10px 14px', color: '#999', fontSize: '13px' }}>No users found</div>}
          </div>
        </div>
      )}
    </div>
  );
}

interface ProjectCanvasProps {
  project: any;
  onClose: () => void;
}

export default function ProjectCanvas({ project, onClose }: ProjectCanvasProps) {
  const [odooUser, setOdooUser] = useState<{ id: string | null; name: string | null; sessionId: string | null } | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isTaskDropdownOpen, setIsTaskDropdownOpen] = useState(false);
  const [isProjectEditModalOpen, setIsProjectEditModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isSaveTemplateModalOpen, setIsSaveTemplateModalOpen] = useState(false);
  const [typeColors, setTypeColors] = useState<Record<NodeType, string>>({ ...DEFAULT_TYPE_COLORS });
  const [isLoaded, setIsLoaded] = useState(false);
  const [filterTypes, setFilterTypes] = useState<string[]>(['All']);
  const [assignees, setAssignees] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [projectsMetadata, setProjectsMetadata] = useState<any[]>([]);
  const [subProjectsMetadata, setSubProjectsMetadata] = useState<any[]>([]);
  const [rawConnections, setRawConnections] = useState<[string, string][]>([]);
  const [selectedProjectTitle, setSelectedProjectTitle] = useState<string>(project?.name || project?.title || 'All');

  const [newTaskState, setNewTaskState] = useState({
    name: '',
    assignees: [] as (string | number)[],
    helpers: [] as (string | number)[],
    contractors: [] as (string | number)[],
    contributors: [] as (string | number)[],
    task_type: '',
    description: '',
    planned_date: '',
    date_deadline: '',
    planned_time: '15',
    time_unit: 'Minutes',
    recurrence: false,
    priority: '',
    default_project: ''
  });

  const handleCreateTask = async () => {
    const selectedProject = projectsMetadata.find(p => p.title === selectedProjectTitle);
    if (!selectedProjectTitle || selectedProjectTitle === 'All' || !selectedProject) {
      alert('Please select a specific project before creating a task.');
      return;
    }

    const projIdStr = selectedProject.id.replace('proj_', '');
    const project_id = parseInt(projIdStr, 10);

    if (isNaN(project_id)) {
      alert('Invalid project selected.');
      return;
    }

    let planned_time_minutes = parseInt(newTaskState.planned_time, 10) || 0;
    if (newTaskState.time_unit === 'Hours') {
      planned_time_minutes *= 60;
    }

    const payload = {
      name: newTaskState.name,
      description: newTaskState.description,
      project_id,
      assignee_id: newTaskState.assignees.length > 0 ? parseInt(String(newTaskState.assignees[0]), 10) : undefined,
      user_ids: newTaskState.assignees,
      helper_ids: newTaskState.helpers,
      contractor_id: newTaskState.contractors.length > 0 ? parseInt(String(newTaskState.contractors[0]), 10) : undefined,
      contributor_ids: newTaskState.contributors,
      planned_time_minutes,
      date_deadline: newTaskState.date_deadline || undefined,
      priority: newTaskState.priority || undefined,
      task_type: newTaskState.task_type || undefined,
      uid: odooUser?.id ? Number(odooUser.id) : undefined
    };

    setIsTaskDropdownOpen(false);

    try {
      const res = await createTaskApi(payload);
      if (res && !res.error && res.result?.status !== false) {
        // Optionally reload data here instead of full refresh, but full refresh is safer for now
        window.location.reload();
      } else {
        alert('Failed to create task');
      }
    } catch (e) {
      alert('An error occurred');
    }
  };

  // fetchAssignees runs in parallel with tasks loading
  const fetchAssignees = async (companyId: number, apiKey?: string) => {
    try {
      const url = `/api/users?company_id=${companyId}${apiKey ? `&api_key=${apiKey}` : ''}`;
      const res = await fetch(url);
      const data = await res.json();
      const usersList = data.result?.users || data.users || [];
      setAssignees(usersList);
    } catch (err) {
      console.error('Failed to fetch assignees:', err);
    }
  };

  const fetchVendors = async (companyId: number, apiKey?: string) => {
    try {
      const url = `/api/vendors?company_id=${companyId}${apiKey ? `&api_key=${apiKey}` : ''}`;
      const res = await fetch(url);
      const data = await res.json();
      const list = data.result?.vendors || data.vendors || [];
      setVendors(list);
    } catch (err) {
      console.error('Failed to fetch vendors:', err);
    }
  };

  const fetchEmployees = async (companyId: number, apiKey?: string) => {
    try {
      const url = `/api/employees?company_id=${companyId}${apiKey ? `&api_key=${apiKey}` : ''}`;
      const res = await fetch(url);
      const data = await res.json();
      const list = data.result?.employees || data.employees || [];
      setEmployees(list);
    } catch (err) {
      console.error('Failed to fetch employees:', err);
    }
  };

  const handleFilterClick = (id: string) => {
    if (id === 'All') {
      setFilterTypes(['All']);
      return;
    }

    // DT (Done Task) is a status filter, mutually exclusive with other type filters
    if (id === 'DT') {
      setFilterTypes(prev => prev.includes('DT') ? ['All'] : ['DT']);
      return;
    }

    setFilterTypes(prev => {
      let next = prev.filter(type => type !== 'All' && type !== 'DT'); // Remove 'All' and 'DT'
      if (next.includes(id)) {
        next = next.filter(type => type !== id); // Unselect
      } else {
        next = [...next, id]; // Select
      }
      if (next.length === 0) {
        return ['All'];
      }
      return next;
    });
  };

  // Load colors from localStorage on mount
  useEffect(() => {
    try {
      const savedColors = localStorage.getItem('hierarchyColors');
      if (savedColors) {
        const parsed = JSON.parse(savedColors);
        // Only set if we really got an object
        if (parsed && typeof parsed === 'object') {
          // Merge with DEFAULT_TYPE_COLORS to ensure we have all keys even if new types are added later
          setTypeColors((prev) => ({ ...prev, ...parsed }));
        }
      }
    } catch (e) {
      console.error('Failed to load colors from localStorage', e);
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage when colors change ONLY after loaded
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('hierarchyColors', JSON.stringify(typeColors));
    }
  }, [typeColors, isLoaded]);

  const COL_WIDTH = 260;
  const NODE_WIDTH = 190;
  const NODE_HEIGHT = 62;
  const HEADER_HEIGHT = 30;

  // Helper: get priority label & color
  const getPriorityInfo = (priority?: string) => {
    switch (priority) {
      case '1': return { label: 'Low', color: '#22c55e', className: 'bg-green-500' };
      case '2': return { label: 'Medium', color: '#f97316', className: 'bg-orange-500' };
      case '3': return { label: 'High', color: '#ef4444', className: 'bg-red-500' };
      default: return null;
    }
  };
  const NODE_PADDING = 30;

  const showPriority = process.env.NEXT_PUBLIC_SHOW_PRIORITY === 'true';

  const [columnsData, setColumnsData] = useState<ColumnData[]>([]);
  const [connections, setConnections] = useState<[string, string][]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch initial data
  useEffect(() => {
    const initializeApp = async () => {
      setIsLoading(true);
      const startTime = performance.now();

      // Read user_id — first from URL (?uid=2), then from react-root div
      const urlParams = new URLSearchParams(window.location.search);
      const urlUid = urlParams.get('uid');

      const rootElement = document.getElementById('react-root');
      const divUid = rootElement?.getAttribute('data-user-id');
      const userName = rootElement?.getAttribute('data-user-name');

      // URL uid takes priority over react-root div
      const uId = urlUid || divUid;
      console.log('User ID source:', urlUid ? `URL (?uid=${urlUid})` : divUid ? `react-root (data-user-id=${divUid})` : 'NONE');

      try {
        let companyId = 1;
        let apiKey: string | undefined = undefined;
        if (uId) {
          try {
            const authRes = await fetch(`/api/auth?user_id=${uId}`);
            if (authRes.ok) {
              const authData = await authRes.json();
              if (authData && authData.company_id) {
                companyId = authData.company_id;
              }
              if (authData && authData.api_key) {
                apiKey = authData.api_key;
              }
            }
          } catch (e) {
            console.error("Failed to fetch auth data", e);
          }
        }

        // Tasks API now handles auth internally on the server — no separate auth call needed!
        // Both calls fire IN PARALLEL for maximum speed
        const [tasksResult] = await Promise.all([
          fetchTasksFromApi(uId || undefined),
          fetchAssignees(companyId, apiKey),  // Fire users fetch at the same time, don't wait for it
          fetchVendors(companyId, apiKey),
          fetchEmployees(companyId, apiKey)
        ]);

        // Set user info from auth response (included in tasks response._auth)
        if (tasksResult.authUser) {
          setOdooUser({
            id: String(tasksResult.authUser.user_id),
            name: tasksResult.authUser.user_name || userName || null,
            sessionId: null
          });
        } else if (uId) {
          setOdooUser({ id: uId, name: userName || null, sessionId: null });
        }

        const allNodes = tasksResult.columns.flatMap((c: any) => c.nodes);
        const projects = allNodes.filter((n: any) => n.type === 'Project');
        const subProjects = allNodes.filter((n: any) => n.type === 'Sub-project');
        const uniqueProjects = Array.from(new Set(projects.map((p: any) => p.title)));

        setProjectsMetadata(projects);
        setSubProjectsMetadata(subProjects);
        setRawConnections(tasksResult.connections);

        let activeProjTitle = 'All';
        if (project && (project.name || project.title)) {
          const matchedProj = projects.find((n: any) => project.id && n.id === `proj_${project.id}`)
            || allNodes.find((n: any) => n.type === 'Sub-project' && project.id && n.id === `sp_${project.id}`);
          if (matchedProj) {
            setSelectedProjectTitle(matchedProj.title);
            activeProjTitle = matchedProj.title;
          } else {
            setSelectedProjectTitle(project.name || project.title);
            activeProjTitle = project.name || project.title;
          }
        } else if (uniqueProjects.length > 0) {
          setSelectedProjectTitle(uniqueProjects[0] as string);
          activeProjTitle = uniqueProjects[0] as string;
        }

        // Determine descendants of activeProjTitle to filter nodes and connections on mount
        const rootIds: string[] = [];
        projects.forEach((n: any) => {
          if (n.title === activeProjTitle) {
            rootIds.push(n.id);
          } else if (project && project.id && n.id === `proj_${project.id}`) {
            rootIds.push(n.id);
          }
        });

        allNodes.forEach((n: any) => {
          if (n.type === 'Sub-project') {
            if (n.title === activeProjTitle) {
              rootIds.push(n.id);
            } else if (project && project.id && n.id === `sp_${project.id}`) {
              rootIds.push(n.id);
            }
          }
        });

        const getDescendants = (rootId: string, conns: [string, string][]): string[] => {
          const children = conns.filter(c => c[0] === rootId).map(c => c[1]);
          let allDescendants = [...children];
          for (const child of children) {
            allDescendants = allDescendants.concat(getDescendants(child, conns));
          }
          return allDescendants;
        };

        const validSet = new Set<string>();
        for (const rootId of rootIds) {
          validSet.add(rootId);
          const desc = getDescendants(rootId, tasksResult.connections);
          desc.forEach(d => validSet.add(d));
        }

        // Filter and clean columns to only contain the selected project's hierarchy
        const cleanedColumns = tasksResult.columns
          .filter((c: any) => c.nodes.length === 0 || !c.nodes.every((n: any) => n.type === 'Sub-project'))
          .map((c: any) => {
            const filteredNodes = c.nodes.filter((n: any) => n.type !== 'Sub-project' && n.type !== 'Project' && (activeProjTitle === 'All' || validSet.has(n.id)));
            return {
              ...c,
              nodes: filteredNodes
            };
          })
          .filter((c: any) => {
            const isNonDateCol = c.date.includes('Projects') || c.date.includes('Sub-projects') || isNaN(Date.parse(c.date.replace(' (Sub)', '')));
            if (isNonDateCol) {
              return c.nodes.length > 0;
            }
            return true;
          });

        // Reset the top position of remaining nodes in each column sequentially to remove arbitrary gaps
        cleanedColumns.forEach((c: any) => {
          c.nodes.sort((a: any, b: any) => a.top - b.top);
          let currentTop = 50;
          c.nodes.forEach((n: any) => {
            n.top = currentTop;
            currentTop += 65 + (n.plannedTimeMinutes || 0) + 20; // height + padding
          });
        });

        setColumnsData(normalizeColumnsForSpanning(cleanedColumns));

        // Filter connections to only include relationships between visible nodes (excluding Project/Sub-project nodes)
        const finalConnections = tasksResult.connections.filter(([fromId, toId]: [string, string]) => {
          if (fromId.startsWith('proj_') || toId.startsWith('proj_') || fromId.startsWith('sp_') || toId.startsWith('sp_')) return false;
          if (activeProjTitle === 'All') return true;
          return validSet.has(fromId) && validSet.has(toId);
        });
        setConnections(finalConnections);

        const totalTime = Math.round(performance.now() - startTime);
        console.log(`Page loaded in ${totalTime}ms`);
      } catch (err) {
        console.error('Failed to load data:', err);
        setColumnsData([]);
        setConnections([]);
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();
  }, []);



  const selectedProjectDescendants = React.useMemo(() => {
    if (selectedProjectTitle === 'All') return new Set<string>();

    const rootIds: string[] = [];

    // Match root Project nodes
    projectsMetadata.forEach(n => {
      if (n.title === selectedProjectTitle) {
        rootIds.push(n.id);
      } else if (project && project.id && n.id === `proj_${project.id}`) {
        rootIds.push(n.id);
      }
    });

    // Match Sub-project nodes
    subProjectsMetadata.forEach(n => {
      if (n.title === selectedProjectTitle) {
        rootIds.push(n.id);
      } else if (project && project.id && n.id === `sp_${project.id}`) {
        rootIds.push(n.id);
      }
    });

    const getDescendants = (rootId: string, conns: [string, string][]): string[] => {
      const children = conns.filter(c => c[0] === rootId).map(c => c[1]);
      let allDescendants = [...children];
      for (const child of children) {
        allDescendants = allDescendants.concat(getDescendants(child, conns));
      }
      return allDescendants;
    };

    const validSet = new Set<string>();
    for (const rootId of rootIds) {
      validSet.add(rootId);
      const desc = getDescendants(rootId, rawConnections);
      desc.forEach(d => validSet.add(d));
    }

    console.log("selectedProjectDescendants debug:", {
      selectedProjectTitle,
      projectId: project?.id,
      projectsCount: projectsMetadata.length,
      subProjectsCount: subProjectsMetadata.length,
      rootIds,
      connectionsCount: rawConnections.length,
      validSetSize: validSet.size,
      validSetContents: Array.from(validSet)
    });

    return validSet;
  }, [selectedProjectTitle, projectsMetadata, subProjectsMetadata, rawConnections, project]);

  // --- Custom mouse-based drag state ---
  const [dragState, setDragState] = useState<{
    nodeId: string;
    srcColIdx: number;
    srcNodeIdx: number;
    startMouseX: number;
    startMouseY: number;
    currentMouseX: number;
    currentMouseY: number;
    nodeOriginalTop: number;
    isDragging: boolean;
  } | null>(null);

  const dragHasMoved = useRef(false);
  const [isAssigneeDropdownOpen, setIsAssigneeDropdownOpen] = useState(false);
  const [editingTimeNodeId, setEditingTimeNodeId] = useState<string | null>(null);
  const [rescheduleConfirm, setRescheduleConfirm] = useState<{
    srcColIdx: number;
    srcNodeIdx: number;
    targetColIdx: number;
    newTop: number;
  } | null>(null);

  const handleUpdateTaskDetails = async (nodeId: string, updates: { priority?: string; planned_time_minutes?: number; assignee_id?: number; date_deadline?: string; is_subtask?: boolean }) => {
    try {
      const parts = nodeId.split('_');
      const lastPart = parts[parts.length - 1];
      const taskId = parseInt(lastPart, 10);

      if (isNaN(taskId)) {
        console.warn('Invalid taskId extracted from nodeId:', nodeId);
        return;
      }

      // Check if it's a subtask
      const isSubtask = nodeId.includes('_st_') || updates.is_subtask;

      const payload: any = {
        task_id: taskId,
        uid: odooUser?.id ? Number(odooUser.id) : undefined,
      };

      // Add each update field conditionally
      if (updates.priority !== undefined) payload.priority = updates.priority;

      if (updates.planned_time_minutes !== undefined) {
        payload.planned_time_minutes = Number(updates.planned_time_minutes);
      }

      if (updates.date_deadline !== undefined) payload.date_deadline = updates.date_deadline;
      if (updates.assignee_id !== undefined) payload.assignee_id = updates.assignee_id;

      if (isSubtask) {
        payload.sub_task_id = taskId;
        payload.is_subtask = true;
      }

      console.log('Updating task details', { nodeId, isSubtask, payload });
      const response = await updateTaskDetailsApi(payload);

      console.log('API Response received:', response);

      // Check if response indicates failure
      // JSON-RPC responses have either 'result' or 'error' field
      const hasJsonRpcError = response?.error;
      const hasStatusFalse = response?.result?.status === false;

      if (hasJsonRpcError || hasStatusFalse) {
        console.error('Task details update failed', { response, hasJsonRpcError, hasStatusFalse });
        return;
      }

      console.log('Task details updated successfully', response);
    } catch (error) {
      console.error('Failed to update task details:', error);
    }
  };

  const handleConfirmReschedule = () => {
    if (!rescheduleConfirm) return;
    const { srcColIdx, srcNodeIdx, targetColIdx, newTop } = rescheduleConfirm;

    const newCols = columnsData.map(c => ({ ...c, nodes: [...c.nodes] }));
    const nodeToMove = newCols[srcColIdx].nodes[srcNodeIdx];
    newCols[srcColIdx].nodes.splice(srcNodeIdx, 1);

    const spanDays = Math.max(1, nodeToMove.numbersOfDays || 1);
    const nodeHeight = 65 + (nodeToMove.plannedTimeMinutes || 0);
    const resolvedTop = resolveTopForSpan(newCols, targetColIdx, spanDays, newTop, nodeToMove.id, nodeHeight);

    nodeToMove.top = resolvedTop;
    newCols[targetColIdx].nodes.push(nodeToMove);
    setColumnsData(newCols);
    setRescheduleConfirm(null);

    // Update backend with new deadline
    const newDateStr = newCols[targetColIdx].date;
    // Basic validation: Only send if it looks like a valid date (YYYY-MM-DD), avoiding 'Projects' etc.
    // Also ensure we are only updating Tasks or Sub-tasks, not Projects.
    if (newDateStr && newDateStr.match(/^\d{4}-\d{2}-\d{2}$/) && (nodeToMove.type === 'Task' || nodeToMove.type === 'Sub-task')) {
      handleUpdateTaskDetails(nodeToMove.id, { date_deadline: newDateStr, is_subtask: nodeToMove.type === 'Sub-task' });
    }
  };

  const [assigneeConfirm, setAssigneeConfirm] = useState<{
    nodeId: string;
    newName: string;
    newInitials: string;
    assigneeId: number;
  } | null>(null);

  const handleConfirmAssignee = () => {
    if (!assigneeConfirm) return;
    const newCols = columnsData.map(c => ({
      ...c,
      nodes: c.nodes.map(n => n.id === assigneeConfirm.nodeId ? { ...n, subtitle: assigneeConfirm.newName } : n)
    }));
    setColumnsData(newCols);
    setIsAssigneeDropdownOpen(false);

    // Call API to update backend
    const nodeType = getNodeType(assigneeConfirm.nodeId);
    handleUpdateTaskDetails(assigneeConfirm.nodeId, { assignee_id: assigneeConfirm.assigneeId, is_subtask: nodeType === 'Sub-task' });

    setAssigneeConfirm(null);
  };

  // Build a lookup: nodeId -> { colIdx, top, numbersOfDays }
  const getNodeLookup = useCallback(() => {
    const lookup: Record<string, { colIdx: number; top: number; numbersOfDays: number }> = {};
    columnsData.forEach((col, colIdx) => {
      col.nodes.forEach(node => {
        lookup[node.id] = { colIdx, top: node.top, numbersOfDays: Math.max(1, node.numbersOfDays || 1) };
      });
    });
    return lookup;
  }, [columnsData]);

  // When dragging, override the dragged node's position in the lookup
  const getNodeLookupWithDrag = useCallback(() => {
    const lookup = getNodeLookup();
    if (dragState && dragState.isDragging) {
      const dx = dragState.currentMouseX - dragState.startMouseX;
      const dy = dragState.currentMouseY - dragState.startMouseY;
      const newTop = dragState.nodeOriginalTop + dy;
      const newColPixelX = dragState.srcColIdx * COL_WIDTH + dx;
      const newColIdx = Math.max(0, Math.min(columnsData.length - 1, Math.round(newColPixelX / COL_WIDTH)));
      lookup[dragState.nodeId] = { colIdx: newColIdx, top: Math.max(0, newTop), numbersOfDays: lookup[dragState.nodeId]?.numbersOfDays || 1 };
    }
    return lookup;
  }, [getNodeLookup, dragState, columnsData.length]);

  // Generate SVG path data for a connection
  const generatePath = (fromColIdx: number, fromTop: number, toColIdx: number, toTop: number, fromDays: number = 1) => {
    const startX = fromColIdx * COL_WIDTH + NODE_WIDTH + (fromDays - 1) * COL_WIDTH + NODE_PADDING;
    const startY = fromTop + HEADER_HEIGHT + NODE_HEIGHT / 2;
    const endX = toColIdx * COL_WIDTH + NODE_PADDING;
    const endY = toTop + HEADER_HEIGHT + NODE_HEIGHT / 2;
    const cpOffset = (endX - startX) * 0.45;
    return `M ${startX} ${startY} C ${startX + cpOffset} ${startY}, ${endX - cpOffset} ${endY}, ${endX} ${endY}`;
  };

  const getNodesInColumnRange = (cols: ColumnData[], startCol: number, endCol: number, ignoreNodeId?: string) => {
    const nodes: NodeData[] = [];
    // We must check all columns up to endCol to see if any node spans into the [startCol, endCol] range.
    for (let c = 0; c <= endCol; c++) {
      if (!cols[c]) continue;
      cols[c].nodes.forEach(node => {
        if (node.id === ignoreNodeId) return;

        const nodeStartCol = c;
        const nodeSpan = Math.max(1, node.numbersOfDays || 1);
        const nodeEndCol = nodeStartCol + nodeSpan - 1;

        // Check for overlap: nodeStartCol <= endCol && nodeEndCol >= startCol
        if (nodeStartCol <= endCol && nodeEndCol >= startCol) {
          nodes.push(node);
        }
      });
    }
    return nodes;
  };

  const resolveTopForSpan = (
    cols: ColumnData[],
    startColIdx: number,
    spanDays: number,
    desiredTop: number,
    ignoreNodeId?: string,
    nodeHeight: number = 65,
  ) => {
    const endColIdx = Math.min(cols.length - 1, startColIdx + Math.max(1, spanDays) - 1);
    const existingNodes = getNodesInColumnRange(cols, startColIdx, endColIdx, ignoreNodeId)
      .sort((a, b) => a.top - b.top);

    let resolvedTop = Math.max(10, desiredTop);
    let changed = true;
    const PADDING = 30; // 30px gap between nodes for safe non-overlap

    while (changed) {
      changed = false;
      for (const n of existingNodes) {
        const nHeight = 65 + (n.plannedTimeMinutes || 0);

        // Overlap condition:
        // Check if [resolvedTop, resolvedTop + nodeHeight] overlaps with [n.top, n.top + nHeight]
        if (resolvedTop < n.top + nHeight + PADDING && resolvedTop + nodeHeight + PADDING > n.top) {
          resolvedTop = n.top + nHeight + PADDING;
          changed = true;
          break;
        }
      }
    }

    return resolvedTop;
  };

  const normalizeColumnsForSpanning = (cols: ColumnData[]) => {
    const normalized = cols.map(col => ({ ...col, nodes: col.nodes.map(node => ({ ...node })) }));
    normalized.forEach((col, colIdx) => {
      col.nodes.sort((a, b) => a.top - b.top);
      col.nodes.forEach(node => {
        const nodeHeight = 65 + (node.plannedTimeMinutes || 0);
        node.top = resolveTopForSpan(
          normalized,
          colIdx,
          Math.max(1, node.numbersOfDays || 1),
          node.top,
          node.id,
          nodeHeight
        );
      });
    });
    return normalized;
  };

  // --- Mouse handlers for custom drag ---
  const handleNodeMouseDown = (e: React.MouseEvent, colIdx: number, nodeIdx: number, node: NodeData) => {
    if ((e.target as Element).closest('.node-popover') || (e.target as Element).closest('.node-popover-screen1')) return;
    if (node.type === 'Project') return;

    e.preventDefault();
    e.stopPropagation();
    dragHasMoved.current = false;
    setDragState({
      nodeId: node.id,
      srcColIdx: colIdx,
      srcNodeIdx: nodeIdx,
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      currentMouseX: e.clientX,
      currentMouseY: e.clientY,
      nodeOriginalTop: node.top,
      isDragging: false,
    });
  };

  useEffect(() => {
    if (!dragState) return;

    const handleMouseMove = (e: MouseEvent) => {
      const dx = Math.abs(e.clientX - dragState.startMouseX);
      const dy = Math.abs(e.clientY - dragState.startMouseY);
      if (!dragState.isDragging && (dx > 5 || dy > 5)) {
        dragHasMoved.current = true;
        setDragState(prev => prev ? { ...prev, isDragging: true, currentMouseX: e.clientX, currentMouseY: e.clientY } : null);
      } else if (dragState.isDragging) {
        setDragState(prev => prev ? { ...prev, currentMouseX: e.clientX, currentMouseY: e.clientY } : null);
      }
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (dragState.isDragging) {
        const wrapperEl = wrapperRef.current;
        if (wrapperEl) {
          const wrapperRect = wrapperEl.getBoundingClientRect();
          const panX = currentPan.current.x;
          const panY = currentPan.current.y;
          const scale = currentScale.current;
          const mouseRelX = (e.clientX - wrapperRect.left - panX) / scale;
          const mouseRelY = (e.clientY - wrapperRect.top - panY) / scale;
          const targetColIdx = Math.max(0, Math.min(columnsData.length - 1, Math.floor(mouseRelX / COL_WIDTH)));
          let newTop = Math.max(10, mouseRelY - HEADER_HEIGHT - NODE_HEIGHT / 2);

          if (targetColIdx !== dragState.srcColIdx) {
            setRescheduleConfirm({
              srcColIdx: dragState.srcColIdx,
              srcNodeIdx: dragState.srcNodeIdx,
              targetColIdx,
              newTop
            });
          } else {
            const newCols = columnsData.map(c => ({ ...c, nodes: [...c.nodes] }));
            const nodeToMove = newCols[dragState.srcColIdx].nodes[dragState.srcNodeIdx];
            newCols[dragState.srcColIdx].nodes.splice(dragState.srcNodeIdx, 1);

            const spanDays = Math.max(1, nodeToMove.numbersOfDays || 1);
            const resolvedTop = resolveTopForSpan(newCols, targetColIdx, spanDays, newTop, nodeToMove.id);

            nodeToMove.top = resolvedTop;
            newCols[targetColIdx].nodes.push(nodeToMove);
            setColumnsData(newCols);
          }
        }
      } else {
        if (!dragHasMoved.current) {
          setSelectedNodeId(prev => prev === dragState.nodeId ? null : dragState.nodeId);
        }
      }
      setDragState(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragState, columnsData]);

  // Canvas Panning
  const wrapperRef = useRef<HTMLDivElement>(null);
  const innerGridRef = useRef<HTMLDivElement>(null);
  const isPanning = useRef(false);
  const startPos = useRef({ x: 0, y: 0 });
  const currentPan = useRef({ x: 0, y: 0 });
  const currentScale = useRef(1);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (!wrapperRef.current || !innerGridRef.current) return;
      if (!wrapperRef.current.contains(e.target as Node)) return;

      e.preventDefault();

      const wrapperRect = wrapperRef.current.getBoundingClientRect();
      const mouseX = e.clientX - wrapperRect.left;
      const mouseY = e.clientY - wrapperRect.top;

      const zoomSensitivity = 0.002;
      const delta = -e.deltaY * zoomSensitivity;
      let newScale = currentScale.current + delta;

      newScale = Math.min(Math.max(0.1, newScale), 3);

      const scaleRatio = newScale / currentScale.current;

      currentPan.current.x = mouseX - (mouseX - currentPan.current.x) * scaleRatio;
      currentPan.current.y = mouseY - (mouseY - currentPan.current.y) * scaleRatio;
      currentScale.current = newScale;

      innerGridRef.current.style.transform = `translate(${currentPan.current.x}px, ${currentPan.current.y}px) scale(${currentScale.current})`;
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleWheel);
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!wrapperRef.current) return;
    if ((e.target as Element).closest('.canvas-node') || (e.target as Element).closest('button')) return;
    isPanning.current = true;
    startPos.current = { x: e.pageX, y: e.pageY };
    wrapperRef.current.style.cursor = 'grabbing';
  };

  const handleMouseLeave = () => {
    isPanning.current = false;
    if (wrapperRef.current) wrapperRef.current.style.cursor = 'default';
  };

  const handleMouseUp = () => {
    isPanning.current = false;
    if (wrapperRef.current) wrapperRef.current.style.cursor = 'default';
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPanning.current || !wrapperRef.current || !innerGridRef.current) return;
    e.preventDefault();
    const dx = e.pageX - startPos.current.x;
    const dy = e.pageY - startPos.current.y;
    currentPan.current.x += dx;
    currentPan.current.y += dy;
    startPos.current = { x: e.pageX, y: e.pageY };
    innerGridRef.current.style.transform = `translate(${currentPan.current.x}px, ${currentPan.current.y}px) scale(${currentScale.current})`;
  };

  const getDragOffset = () => {
    if (!dragState || !dragState.isDragging) return { dx: 0, dy: 0 };
    return {
      dx: (dragState.currentMouseX - dragState.startMouseX) / currentScale.current,
      dy: (dragState.currentMouseY - dragState.startMouseY) / currentScale.current,
    };
  };

  const dragOffset = getDragOffset();

  // Get line color based on source node type (uses dynamic typeColors)
  const getLineColor = (nodeId: string): string => {
    for (const col of columnsData) {
      for (const node of col.nodes) {
        if (node.id === nodeId) {
          return typeColors[node.type] || '#555';
        }
      }
    }
    return '#555';
  };

  // Get node type by id
  const getNodeType = (nodeId: string): NodeType | null => {
    for (const col of columnsData) {
      for (const node of col.nodes) {
        if (node.id === nodeId) return node.type;
      }
    }
    return null;
  };

  return (
    <div className="project-canvas-overlay" onClick={() => { setSelectedNodeId(null); setIsTaskDropdownOpen(false); }}>
      <div className="canvas-header-top">
        <span>Active - {selectedProjectTitle !== 'All' ? selectedProjectTitle : 'All Projects'}</span>
        <button onClick={onClose} className="canvas-close-btn">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
      <div id="react-root" data-user-id="10" data-user-name="Test User"></div>
      <div className="canvas-toolbar">
        <div style={{ position: 'relative' }}>
          <button className="tb-btn tb-dark" onClick={(e) => { e.stopPropagation(); setIsTaskDropdownOpen(true); }}>
            <span className="tb-icon">+</span> TASK
          </button>

          {/* Removed task-popover from here, moving it to root level of component as a modal overlay */}
        </div>
        <button className="tb-btn tb-dark">
          <span className="tb-icon">+</span> DAY
        </button>
        <button className="tb-btn tb-yellow" onClick={() => setIsProjectEditModalOpen(true)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 20h9"></path>
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
          </svg>
          EDIT
        </button>
        <button className="tb-btn tb-red" onClick={() => setIsCancelModalOpen(true)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
          CANCEL PROJECT
        </button>
        <button className="tb-btn tb-salmon" onClick={() => setIsSaveTemplateModalOpen(true)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
            <polyline points="17 21 17 13 7 13 7 21"></polyline>
            <polyline points="7 3 7 8 15 8"></polyline>
          </svg>
          SAVE AS NEW TEMPLATE
        </button>
        <button className="tb-btn tb-green">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
            <polyline points="17 21 17 13 7 13 7 21"></polyline>
            <polyline points="7 3 7 8 15 8"></polyline>
          </svg>
          SAVE
        </button>

        <div className="hierarchy-tooltip-wrapper">
          <button className="tb-btn-help" onClick={(e) => e.stopPropagation()}>?</button>
          <div className="hierarchy-tooltip" onClick={(e) => e.stopPropagation()}>
            <div className="hierarchy-tooltip-title">Hierarchy Colors</div>
            {(['Project', 'Sub-project', 'Task', 'Sub-task'] as NodeType[]).map(type => (
              <div className="hierarchy-tooltip-item" key={type}>
                <label className="color-picker-label" style={{ position: 'relative' }}>
                  <div className="hierarchy-tooltip-dot" style={{ backgroundColor: typeColors[type], cursor: 'pointer' }}></div>
                  <input
                    type="color"
                    value={typeColors[type]}
                    onChange={(e) => setTypeColors(prev => ({ ...prev, [type]: e.target.value }))}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: '100%',
                      opacity: 0,
                      cursor: 'pointer',
                      border: 'none',
                      padding: 0,
                    }}
                  />
                </label>
                <span>{type}</span>
                <span className="color-hex-value">{typeColors[type]}</span>
              </div>
            ))}
            <button
              className="color-reset-btn"
              onClick={() => setTypeColors({ ...DEFAULT_TYPE_COLORS })}
            >
              Reset to Default
            </button>
          </div>
        </div>
        <div className="filter-buttons-wrapper" style={{ marginLeft: '10px', marginRight: '10px', display: 'flex', gap: '8px', alignItems: 'center' }}>
          {[
            { id: 'All', label: 'ALL', tooltip: 'All' },
            { id: 'Sub-project', label: 'SP', tooltip: 'Sub Project' },
            { id: 'Task', label: 'T', tooltip: 'Task' },
            { id: 'Sub-task', label: 'ST', tooltip: 'Sub Task' },
            { id: 'DT', label: 'DT', tooltip: 'Done Tasks' }
          ].map((f) => (
            <button
              key={f.id}
              title={f.tooltip}
              onClick={() => handleFilterClick(f.id)}
              style={{
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                border: filterTypes.includes(f.id) ? 'none' : '1px solid #ccc',
                backgroundColor: filterTypes.includes(f.id) ? '#333' : '#f9f9f9',
                color: filterTypes.includes(f.id) ? 'white' : '#555',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: filterTypes.includes(f.id) ? '0 2px 6px rgba(0,0,0,0.2)' : 'none'
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f9fafa' }}>
          <div style={{ padding: '20px', borderRadius: '8px', backgroundColor: 'white', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontWeight: 'bold', color: '#555' }}>
            Loading Project Canvas...
          </div>
        </div>
      ) : (
        <div
          className="canvas-wrapper"
          ref={wrapperRef}
          onMouseDown={handleMouseDown}
          onMouseLeave={handleMouseLeave}
          onMouseUp={handleMouseUp}
          onMouseMove={handleMouseMove}
          style={{ overflow: 'hidden' }}
        >


          <div ref={innerGridRef} style={{ width: 'max-content', height: '100%', minWidth: '100%', transformOrigin: '0 0' }}>
            <svg
              className="svg-paths"
              preserveAspectRatio="none"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: `${Math.max(columnsData.length * COL_WIDTH, 3000)}px`,
                height: '3000px',
                pointerEvents: 'none',
                zIndex: 1
              }}
            >
              <defs>
                {/* Dynamic arrow markers based on current typeColors */}
                {(['Project', 'Sub-project', 'Task', 'Sub-task'] as NodeType[]).map(type => (
                  <marker key={type} id={`arrow-${type}`} markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
                    <polygon points="0 0, 8 3, 0 6" fill={typeColors[type]} />
                  </marker>
                ))}
                <marker id="arrow-default" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
                  <polygon points="0 0, 8 3, 0 6" fill="#555" />
                </marker>
              </defs>
              {(() => {
                const lookup = getNodeLookupWithDrag();
                return connections.map(([fromId, toId], i) => {
                  const from = lookup[fromId];
                  const to = lookup[toId];
                  if (!from || !to) return null;

                  if (selectedProjectTitle !== 'All') {
                    if (!selectedProjectDescendants.has(fromId) || !selectedProjectDescendants.has(toId)) {
                      return null;
                    }
                  }

                  if (!filterTypes.includes('All')) {
                    // DT filter: show connections only between done tasks
                    if (filterTypes.includes('DT')) {
                      const allNodesList = columnsData.flatMap(c => c.nodes);
                      const fromNode = allNodesList.find(n => n.id === fromId);
                      const toNode = allNodesList.find(n => n.id === toId);
                      const isDoneFrom = fromNode && (fromNode.stage_name?.toLowerCase() === 'done' || fromNode.status?.toLowerCase() === 'done' || fromNode.status?.toLowerCase() === 'complete');
                      const isDoneTo = toNode && (toNode.stage_name?.toLowerCase() === 'done' || toNode.status?.toLowerCase() === 'done' || toNode.status?.toLowerCase() === 'complete');
                      if (!isDoneFrom || !isDoneTo) return null;
                    } else {
                      const fromNodeType = getNodeType(fromId);
                      const toNodeType = getNodeType(toId);
                      if (!fromNodeType || !toNodeType) return null;
                      if (!filterTypes.includes(fromNodeType) || !filterTypes.includes(toNodeType)) {
                        return null;
                      }
                    }
                  }

                  const d = generatePath(from.colIdx, from.top, to.colIdx, to.top, from.numbersOfDays);
                  const lineColor = getLineColor(fromId);
                  const nodeType = getNodeType(fromId);
                  const markerId = nodeType ? `arrow-${nodeType}` : 'arrow-default';
                  return (
                    <path
                      key={i}
                      d={d}
                      stroke={lineColor}
                      strokeWidth="2"
                      fill="none"
                      markerEnd={`url(#${markerId})`}
                      opacity={0.7}
                    />
                  );
                });
              })()}
            </svg>

            <div className="canvas-grid">
              {columnsData.map((col, colIdx) => {
                // Check if this column is "today"
                const isToday = col.date === new Date().toISOString().split('T')[0];
                return (
                  <div
                    className="canvas-col"
                    key={colIdx}
                  >
                    <div className={`col-header ${isToday ? 'header-today' : ''}`}>Deadline: {col.date}</div>
                    <div className="col-body">
                      {col.nodes.map((node, nodeIdx) => {
                        if (selectedProjectTitle !== 'All' && !selectedProjectDescendants.has(node.id)) {
                          return null;
                        }

                        // Type-based filtering (P, SP, T, ST)
                        if (!filterTypes.includes('All') && !filterTypes.includes('DT') && !filterTypes.includes(node.type)) {
                          return null;
                        }
                        // DT (Done Task) filtering — show only done/complete tasks
                        if (filterTypes.includes('DT')) {
                          const isDone = node.stage_name?.toLowerCase() === 'done' || node.status?.toLowerCase() === 'done' || node.status?.toLowerCase() === 'complete';
                          if (!isDone) return null;
                        }

                        const isOverdue = (() => {
                          if (!col.date || col.date === 'Projects' || col.date === 'Sub-projects') return false;
                          const colDateStr = col.date.replace(' (Sub)', '');
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          const nodeDate = new Date(colDateStr);
                          nodeDate.setHours(0, 0, 0, 0);

                          const isStatusDone = (node.stage_name?.toLowerCase() === 'done' || node.status?.toLowerCase() === 'complete');

                          // If date is valid and is in the past, and not done
                          return !isNaN(nodeDate.getTime()) && nodeDate < today && !isStatusDone;
                        })();

                        const isBeingDragged = dragState?.isDragging && dragState.nodeId === node.id;
                        const pInfo = node.priority ? getPriorityInfo(node.priority) : null;
                        const computedDays = Math.max(1, node.numbersOfDays || 1);
                        const dynamicWidth = NODE_WIDTH + (computedDays - 1) * COL_WIDTH;

                        // Vertical stretch based on planned time
                        // Using base 65px + 1px per minute ensures 50 mins is visibly taller than 15 mins
                        const dynamicHeight = 65 + (node.plannedTimeMinutes || 0);

                        const isDoneItem = node.stage_name?.toLowerCase() === 'done' || node.status?.toLowerCase() === 'done' || node.status?.toLowerCase() === 'complete';

                        const nodeStyle: React.CSSProperties = {
                          top: `${node.top}px`,
                          width: `${dynamicWidth}px`,
                          height: `${dynamicHeight}px`,
                          backgroundColor: typeColors[node.type],
                          borderLeft: pInfo ? `6px solid ${pInfo.color}` : 'none',
                          zIndex: isBeingDragged ? 1000 : (selectedNodeId === node.id ? 50 : (computedDays > 1 ? 10 : 5)),
                          cursor: isDoneItem ? 'not-allowed' : (node.type === 'Project' ? 'default' : (isBeingDragged ? 'grabbing' : 'grab')),
                          transition: isBeingDragged ? 'none' : 'box-shadow 0.2s ease, height 0.3s ease',
                          userSelect: 'none' as const,
                          opacity: isDoneItem ? 0.6 : (isBeingDragged ? 0.9 : 1),
                          overflow: 'hidden',
                        };

                        if (isBeingDragged && !isDoneItem) {
                          nodeStyle.transform = `translate(${dragOffset.dx}px, ${dragOffset.dy}px)`;
                          nodeStyle.boxShadow = '0 8px 25px rgba(0,0,0,0.3)';
                        }

                        return (
                          <div
                            className={`canvas-node ${isDoneItem ? 'node-done' : ''}`}
                            key={node.id}
                            style={nodeStyle}
                            onMouseDown={(e) => {
                              if (isDoneItem) return;
                              handleNodeMouseDown(e, colIdx, nodeIdx, node);
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                            }}
                          >
                            <div
                              className="node-inner-content"
                              style={{ display: 'flex', flexDirection: computedDays > 1 ? 'row' : 'column', justifyContent: 'space-between', alignItems: computedDays > 1 ? 'center' : 'stretch', width: '100%', height: '100%' }}
                              data-tooltip={`${node.type}${node.priority ? ` • Priority: ${getPriorityInfo(node.priority)?.label || ''}` : ''}${node.duration ? ` • ${node.duration}` : ''}`}
                            >
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div className="node-title-row">
                                  <span className="node-title">{node.title}</span>
                                  {showPriority && node.priority && (() => {
                                    const pInfo = getPriorityInfo(node.priority);
                                    if (!pInfo) return null;
                                    return (
                                      <span className={`node-priority-badge ${pInfo.className}`} style={{ backgroundColor: pInfo.color }}>
                                        {pInfo.label}
                                      </span>
                                    );
                                  })()}
                                </div>
                                <div className="node-meta">
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    {/* Star Priority Selector */}
                                    <div
                                      className="node-priority-stars"
                                      style={{ display: 'flex', gap: '2px', opacity: isDoneItem ? 0.5 : 1, pointerEvents: isDoneItem ? 'none' : 'auto' }}
                                      title="Set Priority"
                                      onMouseDown={(e) => e.stopPropagation()}
                                    >
                                      {[1, 2, 3].map((starValue) => {
                                        const currentPriority = parseInt(node.priority || '0', 10);
                                        const isFilled = currentPriority >= starValue;
                                        let priorityLabel = "Low";
                                        if (starValue === 2) priorityLabel = "Medium";
                                        if (starValue === 3) priorityLabel = "High";

                                        return (
                                          <svg
                                            key={starValue}
                                            width="14" height="14" viewBox="0 0 24 24"
                                            fill={isFilled ? "#FFD700" : "none"}
                                            stroke={isFilled ? "#FFD700" : "#ccc"}
                                            strokeWidth="2"
                                            style={{ cursor: 'pointer', transition: 'transform 0.1s' }}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              const newCols = columnsData.map(c => ({
                                                ...c,
                                                nodes: c.nodes.map(n => n.id === node.id ? { ...n, priority: starValue.toString() } : n)
                                              }));
                                              setColumnsData(newCols);

                                              // Call API to update priority
                                              handleUpdateTaskDetails(node.id, { priority: starValue.toString(), is_subtask: node.type === 'Sub-task' });
                                            }}
                                            onMouseEnter={(e) => {
                                              e.currentTarget.style.transform = 'scale(1.2)';
                                            }}
                                            onMouseLeave={(e) => {
                                              e.currentTarget.style.transform = 'scale(1)';
                                            }}
                                          >
                                            <title>{`Set to ${priorityLabel} priority`}</title>
                                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                          </svg>
                                        );
                                      })}
                                    </div>

                                    {/* Status Badge */}
                                    {isOverdue ? (
                                      <span style={{
                                        fontSize: '9px',
                                        fontWeight: 600,
                                        padding: '2px 6px',
                                        borderRadius: '10px',
                                        backgroundColor: '#d32f2f',
                                        color: 'white',
                                        textTransform: 'uppercase',
                                        marginLeft: '6px'
                                      }}>
                                        OVERDUE
                                      </span>
                                    ) : (node.stage_name || node.status) ? (
                                      <span style={{
                                        fontSize: '9px',
                                        fontWeight: 600,
                                        padding: '2px 6px',
                                        borderRadius: '10px',
                                        backgroundColor: 'rgba(255, 255, 255, 0.2)',
                                        textTransform: 'uppercase',
                                        marginLeft: '6px'
                                      }}>
                                        {node.stage_name || node.status}
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </div>
                              {node.plannedTimeMinutes !== undefined && (
                                editingTimeNodeId === node.id ? (
                                  <div
                                    className="node-planned-row"
                                    style={{ ...(computedDays > 1 ? { background: 'rgba(255, 255, 255, 0.2)', padding: '4px 8px', borderRadius: '4px', alignSelf: 'center', marginLeft: '10px' } : {}), cursor: 'text' }}
                                    onMouseDown={(e) => e.stopPropagation()}
                                  >
                                    <span className="node-planned-label">Mins:</span>
                                    <input
                                      type="text"
                                      autoFocus
                                      defaultValue={node.plannedTimeMinutes || 0}
                                      placeholder="Minutes"
                                      style={{ width: '40px', background: 'white', color: 'black', border: 'none', borderRadius: '2px', padding: '1px 4px', fontSize: '9px', outline: 'none' }}
                                      onBlur={(e) => {
                                        setEditingTimeNodeId(null);
                                        const val = e.target.value;
                                        if (val !== '') {
                                          let totalMinutes = 0;
                                          if (val.includes(':')) {
                                            const [hh, mm] = val.split(':');
                                            totalMinutes = (parseInt(hh) || 0) * 60 + (parseInt(mm) || 0);
                                          } else {
                                            totalMinutes = parseInt(val) || 0;
                                          }
                                          const newCols = columnsData.map(c => ({
                                            ...c,
                                            nodes: c.nodes.map(n => n.id === node.id ? {
                                              ...n,
                                              plannedTimeMinutes: totalMinutes,
                                              duration: totalMinutes >= 60 ? (totalMinutes % 60 === 0 ? `${Math.floor(totalMinutes / 60)} hr` : `${Math.floor(totalMinutes / 60)} hr ${totalMinutes % 60} min`) : `${totalMinutes} minutes`
                                            } : n)
                                          }));
                                          setColumnsData(newCols);

                                          // Call API to update planned time
                                          handleUpdateTaskDetails(node.id, { planned_time_minutes: totalMinutes, is_subtask: node.type === 'Sub-task' });
                                        }
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') e.currentTarget.blur();
                                        if (e.key === 'Escape') setEditingTimeNodeId(null);
                                      }}
                                    />
                                  </div>
                                ) : (
                                  <div
                                    className="node-planned-row"
                                    style={{ ...(computedDays > 1 ? { background: 'rgba(255, 255, 255, 0.2)', padding: '4px 8px', borderRadius: '4px', alignSelf: 'center', marginLeft: '10px' } : {}), cursor: isDoneItem ? 'not-allowed' : 'pointer' }}
                                    onMouseDown={(e) => e.stopPropagation()}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (isDoneItem) return;
                                      setEditingTimeNodeId(node.id);
                                    }}
                                    title={isDoneItem ? '' : "Click to edit planned time"}
                                  >
                                    <span className="node-planned-label">Planned Time:</span>
                                    <span className="node-planned-value">🕐 {node.duration || '0 minutes'}</span>
                                  </div>
                                )
                              )}

                              {node.plannedTimeMinutes !== undefined && (
                                <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '3px', padding: '8px', borderRadius: '8px', background: 'rgba(255,255,255,0.1)' }}>
                                  <span style={{ fontSize: '10px', fontWeight: 700, color: '#fff', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                                    Assigned to {node.subtitle || 'Unassigned'}
                                  </span>
                                  {node.createdDatetime && (
                                    <span style={{ fontSize: '9px', color: 'rgba(255,255,255,0.75)' }}>
                                      Created: {new Date(node.createdDatetime).toLocaleDateString()}
                                    </span>
                                  )}
                                </div>
                              )}

                              {selectedNodeId === node.id && !dragState?.isDragging && (
                                <div className="node-popover-screen1" title="" onClick={(e) => e.stopPropagation()}>
                                  <div className="assignee-container">
                                    <div className="assignee-box" onClick={() => setIsAssigneeDropdownOpen(!isAssigneeDropdownOpen)}>
                                      <div className="assignee-label">Assignee</div>
                                      <div className="assignee-selected">
                                        <div className="assignee-avatar">{node.subtitle.split(' ').map(w => w[0]).join('').slice(0, 2) || 'KZ'}</div>
                                        <span>{node.subtitle || 'Kamila Zawadzka'}</span>
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginLeft: 'auto' }}><polyline points="6 9 12 15 18 9"></polyline></svg>
                                      </div>
                                      {isAssigneeDropdownOpen && (
                                        <div className="assignee-list">
                                          {assignees.length > 0 ? (
                                            assignees.map((opt, i) => {
                                              const initials = opt.name?.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase() || 'U';
                                              return (
                                                <div className="assignee-item" key={i} onClick={(e) => {
                                                  e.stopPropagation();

                                                  setAssigneeConfirm({
                                                    nodeId: node.id,
                                                    newName: opt.name,
                                                    newInitials: initials,
                                                    assigneeId: opt.id
                                                  });
                                                }}>
                                                  <div className="assignee-avatar">{initials}</div>
                                                  <span>{opt.name}</span>
                                                </div>
                                              );
                                            })
                                          ) : (
                                            <div className="assignee-item" style={{ color: '#ccc' }}>Loading...</div>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                    <div className="assignee-actions">
                                      <button className="assignee-action-btn assignee-action-red">-</button>
                                      <button className="assignee-action-btn assignee-action-green">+</button>
                                      <button className="assignee-action-btn assignee-action-gray"></button>
                                      <button className="assignee-action-btn assignee-action-yellow" onClick={() => setIsEditModalOpen(true)}>
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                                      </button>
                                      <button className="assignee-action-btn assignee-action-red2">
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              )}
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {isEditModalOpen && (
        <div className="modal-overlay" style={{ zIndex: 10001 }}>
          <div className="modal-container" style={{ width: '600px' }}>
            <div className="modal-body" style={{ marginTop: '30px' }}>
              <div className="modal-select-wrapper">
                <label style={{ fontSize: '11px', color: '#666', display: 'block', marginBottom: '4px' }}>Assignee</label>
                <div className="np-assignee" style={{ border: '1px solid #ddd', padding: '10px 12px', borderRadius: '4px', position: 'relative' }}>
                  <div className="np-avatar">DT</div> Daria Turecka
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginLeft: 'auto', color: '#999' }}><polyline points="6 9 12 15 18 9"></polyline></svg>
                  <select
                    style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%' }}
                    defaultValue="dt"
                  >
                    <option value="dt">Daria Turecka</option>
                    <option value="kw">Kamil Wasilewski</option>
                    <option value="ac">Anna Czerniec</option>
                  </select>
                </div>
              </div>

              <div className="modal-select-wrapper" style={{ marginTop: '15px' }}>
                <label style={{ fontSize: '11px', color: '#666', display: 'block', marginBottom: '4px' }}>Priority</label>
                <select className="modal-input" defaultValue="1">
                  <option value="1">Low</option>
                  <option value="2">Medium</option>
                  <option value="3">High</option>
                </select>
                <div className="select-chevron"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg></div>
              </div>

              <div className="modal-select-wrapper" style={{ marginTop: '15px' }}>
                <label style={{ fontSize: '11px', color: '#666', display: 'block', marginBottom: '4px' }}>Task type</label>
                <select className="modal-input" defaultValue="doc">
                  <option value="doc">Dokumentacja jakościowa/biurowa</option>
                </select>
                <div className="select-chevron"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg></div>
              </div>

              <div style={{ display: 'flex', gap: '15px', marginTop: '15px' }}>
                <div style={{ flex: 2 }}>
                  <label style={{ fontSize: '11px', color: '#666', display: 'block', marginBottom: '4px' }}>Subject</label>
                  <input type="text" className="modal-input" defaultValue="Kontrola jakości podczas wykonywania prób" />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '11px', color: '#666', display: 'block', marginBottom: '4px' }}>Planned time</label>
                  <input type="text" className="modal-input" defaultValue="00:15" />
                </div>
              </div>

              <div style={{ marginTop: '15px' }}>
                <label style={{ fontSize: '11px', color: '#666', display: 'block', marginBottom: '4px' }}>Description</label>
                <textarea className="modal-input" placeholder="" style={{ minHeight: '100px', resize: 'vertical' }}></textarea>
              </div>
            </div>

            <div className="modal-footer" style={{ borderTop: 'none', marginTop: '5px', paddingTop: '15px' }}>
              <button className="modal-btn" style={{ color: '#f44336', border: '1px solid #f44336', backgroundColor: 'white' }} onClick={() => setIsEditModalOpen(false)}>
                CLOSE
              </button>
              <button className="modal-btn modal-btn-green" onClick={() => setIsEditModalOpen(false)}>
                SUBMIT
              </button>
            </div>
          </div>
        </div>
      )}

      {isProjectEditModalOpen && (
        <div className="modal-overlay" style={{ zIndex: 10001 }}>
          <div className="modal-container" style={{ width: '450px', padding: '0 0 20px 0', borderRadius: '6px', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 20px', borderBottom: '1px solid #eee' }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 500, color: '#333' }}>Edit project template details</h2>
              <button
                onClick={() => setIsProjectEditModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#f44336', display: 'flex' }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>

            <div className="modal-body" style={{ padding: '15px 20px', marginTop: 0 }}>
              <div className="task-input-row" style={{ marginBottom: '15px' }}>
                <label style={{ fontSize: '10px', color: '#888', position: 'absolute', top: '-6px', left: '8px', background: 'white', padding: '0 4px', zIndex: 2 }}>Default project manager</label>
                <select className="task-input" defaultValue="ad">
                  <option value="ad">Agnieszka Domagalska</option>
                </select>
                <div className="select-chevron"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"></polyline></svg></div>
              </div>

              <div className="task-input-row" style={{ marginBottom: '15px' }}>
                <label style={{ fontSize: '10px', color: '#888', position: 'absolute', top: '-6px', left: '8px', background: 'white', padding: '0 4px', zIndex: 2 }}>Task type</label>
                <select className="task-input" defaultValue="obw">
                  <option value="obw">Obwieszczenie - wzór</option>
                </select>
                <div className="select-chevron"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"></polyline></svg></div>
              </div>

              <div className="task-input-row" style={{ marginBottom: '15px' }}>
                <label style={{ fontSize: '10px', color: '#888', position: 'absolute', top: '-6px', left: '8px', background: 'white', padding: '0 4px', zIndex: 2 }}>Name</label>
                <input type="text" className="task-input" defaultValue="nowa B219 Dramers (Nissei 12M)" />
              </div>

              <div className="task-input-row" style={{ marginBottom: '15px' }}>
                <label style={{ fontSize: '10px', color: '#888', position: 'absolute', top: '-6px', left: '8px', background: 'white', padding: '0 4px', zIndex: 2 }}>Project color</label>
                <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #ddd', borderRadius: '4px', padding: '8px 10px', position: 'relative' }}>
                  <div style={{ width: '16px', height: '16px', backgroundColor: '#e08e2f', borderRadius: '2px', marginRight: '10px' }}></div>
                  <span style={{ fontSize: '13px', color: '#333' }}>#e08e2f</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2" style={{ marginLeft: 'auto' }}><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                </div>
              </div>

              <div className="task-input-row" style={{ marginBottom: '25px' }}>
                <label style={{ fontSize: '10px', color: '#888', position: 'absolute', top: '-6px', left: '8px', background: 'white', padding: '0 4px', zIndex: 2 }}>Contractor</label>
                <select className="task-input" defaultValue="10936">
                  <option value="10936">10936</option>
                </select>
                <div className="select-chevron"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"></polyline></svg></div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px' }}>
                <button
                  className="tb-btn tb-red"
                  onClick={() => setIsProjectEditModalOpen(false)}
                  style={{ borderRadius: '4px', padding: '8px 24px', fontSize: '12px', fontWeight: 600, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '6px' }}><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                  BACK
                </button>
                <button
                  className="tb-btn tb-green"
                  onClick={() => setIsProjectEditModalOpen(false)}
                  style={{ borderRadius: '4px', padding: '8px 24px', fontSize: '12px', fontWeight: 600, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '6px' }}><polyline points="20 6 9 17 4 12"></polyline></svg>
                  EDIT
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isCancelModalOpen && (
        <div className="modal-overlay" style={{ zIndex: 10001, backgroundColor: 'rgba(0,0,0,0.4)' }}>
          <div className="modal-container" style={{ width: '400px', padding: '30px', borderRadius: '4px', textAlign: 'center', boxShadow: '0 4px 20px rgba(0,0,0,0.2)' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 400, color: '#111', margin: '0 0 30px 0' }}>
              Do you confirm cancel the project?
            </h2>

            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 10px' }}>
              <button
                className="tb-btn tb-green"
                onClick={() => setIsCancelModalOpen(false)}
                style={{ borderRadius: '4px', padding: '10px 24px', fontSize: '12px', fontWeight: 600, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '6px' }}><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                BACK
              </button>
              <button
                className="tb-btn tb-red"
                onClick={() => setIsCancelModalOpen(false)}
                style={{ borderRadius: '4px', padding: '10px 24px', fontSize: '12px', fontWeight: 600, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '6px' }}><polyline points="20 6 9 17 4 12"></polyline></svg>
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}

      {rescheduleConfirm && (
        <div className="modal-overlay" style={{ zIndex: 10001, backgroundColor: 'rgba(0,0,0,0.4)' }}>
          <div className="modal-container" style={{ width: '400px', padding: '30px', borderRadius: '4px', textAlign: 'center', boxShadow: '0 4px 20px rgba(0,0,0,0.2)' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 400, color: '#111', margin: '0 0 30px 0' }}>
              You want to rescheduled the deadline ?
            </h2>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', padding: '0 10px' }}>
              <button
                className="tb-btn tb-green"
                onClick={handleConfirmReschedule}
                style={{ borderRadius: '4px', padding: '10px 30px', fontSize: '14px', fontWeight: 600, border: 'none', cursor: 'pointer' }}
              >
                Yes
              </button>
              <button
                className="tb-btn tb-red"
                onClick={() => setRescheduleConfirm(null)}
                style={{ borderRadius: '4px', padding: '10px 30px', fontSize: '14px', fontWeight: 600, border: 'none', cursor: 'pointer' }}
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}

      {assigneeConfirm && (
        <div className="modal-overlay" style={{ zIndex: 10001, backgroundColor: 'rgba(0,0,0,0.4)' }}>
          <div className="modal-container" style={{ width: '400px', padding: '30px', borderRadius: '4px', textAlign: 'center', boxShadow: '0 4px 20px rgba(0,0,0,0.2)' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 400, color: '#111', margin: '0 0 30px 0' }}>
              You want to assign the task to {assigneeConfirm.newName}?
            </h2>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', padding: '0 10px' }}>
              <button
                className="tb-btn tb-green"
                onClick={handleConfirmAssignee}
                style={{ borderRadius: '4px', padding: '10px 30px', fontSize: '14px', fontWeight: 600, border: 'none', cursor: 'pointer' }}
              >
                Yes
              </button>
              <button
                className="tb-btn tb-red"
                onClick={() => setAssigneeConfirm(null)}
                style={{ borderRadius: '4px', padding: '10px 30px', fontSize: '14px', fontWeight: 600, border: 'none', cursor: 'pointer' }}
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}

      {isSaveTemplateModalOpen && (
        <div className="modal-overlay" style={{ zIndex: 10001 }}>
          <div className="modal-container" style={{ width: '450px', padding: '0 0 20px 0', borderRadius: '6px', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 20px', borderBottom: '1px solid #eee' }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 500, color: '#333' }}>New project template</h2>
              <button
                onClick={() => setIsSaveTemplateModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#f44336', display: 'flex' }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>

            <div className="modal-body" style={{ padding: '15px 20px', marginTop: 0 }}>
              <div className="task-input-row" style={{ marginBottom: '15px' }}>
                <label style={{ fontSize: '10px', color: '#888', position: 'absolute', top: '-6px', left: '8px', background: 'white', padding: '0 4px', zIndex: 2 }}>Default project manager</label>
                <select className="task-input" defaultValue="ad">
                  <option value="ad">Agnieszka Domagalska</option>
                </select>
                <div className="select-chevron"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"></polyline></svg></div>
              </div>

              <div className="task-input-row" style={{ marginBottom: '15px' }}>
                <label style={{ fontSize: '10px', color: '#888', position: 'absolute', top: '-6px', left: '8px', background: 'white', padding: '0 4px', zIndex: 2 }}>Task type</label>
                <select className="task-input" defaultValue="obw">
                  <option value="obw">Obwieszczenie - wzór</option>
                </select>
                <div className="select-chevron"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"></polyline></svg></div>
              </div>

              <div className="task-input-row" style={{ marginBottom: '25px' }}>
                <label style={{ fontSize: '10px', color: '#888', position: 'absolute', top: '-6px', left: '8px', background: 'white', padding: '0 4px', zIndex: 2 }}>Name</label>
                <input type="text" className="task-input" defaultValue="nowa B219 Dramers (Nissei 12M)" />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px' }}>
                <button
                  className="tb-btn tb-red"
                  onClick={() => setIsSaveTemplateModalOpen(false)}
                  style={{ borderRadius: '4px', padding: '8px 24px', fontSize: '12px', fontWeight: 600, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '6px' }}><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                  BACK
                </button>
                <button
                  className="tb-btn tb-green"
                  onClick={() => setIsSaveTemplateModalOpen(false)}
                  style={{ borderRadius: '4px', padding: '8px 24px', fontSize: '12px', fontWeight: 600, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: '6px' }}><polyline points="20 6 9 17 4 12"></polyline></svg>
                  SAVE AS NEW TEMPLATE
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {isTaskDropdownOpen && (
        <div className="modal-overlay" style={{ zIndex: 10000, padding: '20px' }} onClick={() => setIsTaskDropdownOpen(false)}>
          <div
            style={{
              background: 'white',
              width: '100%',
              maxWidth: '900px',
              height: '95vh',
              borderRadius: '8px',
              boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ padding: '16px 24px', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8f9fa' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#333', margin: 0 }}>Create Task</h2>
              <button onClick={() => setIsTaskDropdownOpen(false)} style={{ background: 'none', border: 'none', fontSize: '24px', color: '#999', cursor: 'pointer' }}>&times;</button>
            </div>

            {/* Scrollable Form Body */}
            <div style={{ padding: '24px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <input type="text" placeholder="Subject *" style={{ padding: '10px 14px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px', outline: 'none' }} value={newTaskState.name} onChange={e => setNewTaskState({ ...newTaskState, name: e.target.value })} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', zIndex: 12 }}>
                <MultiSelectDropdown 
                  options={assignees} 
                  selectedIds={newTaskState.assignees} 
                  onChange={(newIds) => setNewTaskState({ ...newTaskState, assignees: newIds })} 
                  placeholder="Task assignees"
                  singleSelect={true}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', zIndex: 11 }}>
                <MultiSelectDropdown 
                  options={assignees} 
                  selectedIds={newTaskState.helpers} 
                  onChange={(newIds) => setNewTaskState({ ...newTaskState, helpers: newIds })} 
                  placeholder="Task helpers" 
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', zIndex: 10 }}>
                <select style={{ padding: '10px 14px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px', outline: 'none', appearance: 'none', background: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23ccc%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.4-12.8z%22%2F%3E%3C%2Fsvg%3E") no-repeat right 12px top 50%', backgroundSize: '12px auto' }} value={newTaskState.task_type} onChange={e => setNewTaskState({ ...newTaskState, task_type: e.target.value })}>
                  <option value="" disabled hidden>Task type</option>
                  <option value="notice">Notice</option>
                  <option value="general">General</option>
                  <option value="followup">Follow-up</option>
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <textarea placeholder="Description" style={{ padding: '10px 14px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px', outline: 'none', minHeight: '100px', resize: 'vertical' }} value={newTaskState.description} onChange={e => setNewTaskState({ ...newTaskState, description: e.target.value })}></textarea>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '11px', fontWeight: 600, color: '#333' }}>Planned Date<span style={{ color: 'red' }}>*</span></label>
                <input type="date" style={{ padding: '10px 14px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px', outline: 'none' }} value={newTaskState.planned_date} onChange={e => setNewTaskState({ ...newTaskState, planned_date: e.target.value })} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '11px', fontWeight: 600, color: '#333' }}>Deadline Date<span style={{ color: 'red' }}>*</span></label>
                <input type="date" style={{ padding: '10px 14px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px', outline: 'none' }} value={newTaskState.date_deadline} onChange={e => setNewTaskState({ ...newTaskState, date_deadline: e.target.value })} />
              </div>

              <div style={{ display: 'flex', gap: '16px' }}>
                <div style={{ flex: 1, position: 'relative' }}>
                  <select style={{ width: '100%', padding: '10px 14px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px', outline: 'none', appearance: 'none', background: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23ccc%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.4-12.8z%22%2F%3E%3C%2Fsvg%3E") no-repeat right 12px top 50%', backgroundSize: '12px auto' }} value={newTaskState.time_unit} onChange={e => setNewTaskState({ ...newTaskState, time_unit: e.target.value })}>
                    <option value="Minutes">Minutes</option>
                    <option value="Hours">Hours</option>
                  </select>
                </div>
                <div style={{ flex: 2 }}>
                  <input type="number" style={{ width: '100%', padding: '10px 14px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px', outline: 'none' }} value={newTaskState.planned_time} onChange={e => setNewTaskState({ ...newTaskState, planned_time: e.target.value })} placeholder="15" />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <label style={{ fontSize: '12px', color: '#555', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <span style={{ fontWeight: 500 }}>Recurrence Task</span>
                  <input type="checkbox" style={{ cursor: 'pointer' }} checked={newTaskState.recurrence} onChange={e => setNewTaskState({ ...newTaskState, recurrence: e.target.checked })} />
                </label>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <select style={{ padding: '10px 14px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px', outline: 'none', appearance: 'none', background: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23ccc%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.4-12.8z%22%2F%3E%3C%2Fsvg%3E") no-repeat right 12px top 50%', backgroundSize: '12px auto' }} value={newTaskState.priority} onChange={e => setNewTaskState({ ...newTaskState, priority: e.target.value })}>
                  <option value="" disabled hidden>Select priority...</option>
                  <option value="1">Low</option>
                  <option value="2">Medium</option>
                  <option value="3">High</option>
                </select>
              </div>

              <div style={{ marginTop: '10px' }}>
                <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#333', marginBottom: '12px' }}>Task checkfields</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ zIndex: 9 }}>
                    <MultiSelectDropdown 
                      options={employees} 
                      selectedIds={newTaskState.contributors} 
                      onChange={(newIds) => setNewTaskState({ ...newTaskState, contributors: newIds })} 
                      placeholder="Contributors" 
                    />
                  </div>
                  <div style={{ zIndex: 8 }}>
                    <MultiSelectDropdown 
                      options={vendors} 
                      selectedIds={newTaskState.contractors} 
                      onChange={(newIds) => setNewTaskState({ ...newTaskState, contractors: newIds })} 
                      placeholder="Contractor"
                      singleSelect={true}
                    />
                  </div>
                  {/* Hidden for now as requested */}
                  <select style={{ display: 'none', padding: '10px 14px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px', outline: 'none', appearance: 'none', background: 'url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%23ccc%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.4-12.8z%22%2F%3E%3C%2Fsvg%3E") no-repeat right 12px top 50%', backgroundSize: '12px auto' }}>
                    <option value="" disabled selected hidden>{selectedProjectTitle !== 'All' ? selectedProjectTitle : 'Petring Default Project'}</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div style={{ padding: '16px 24px', borderTop: '1px solid #eee', display: 'flex', gap: '16px', backgroundColor: '#fff' }}>
              <button style={{ flex: 1, padding: '12px', border: 'none', borderRadius: '4px', background: '#4051b5', color: 'white', fontWeight: 600, fontSize: '14px', cursor: 'pointer' }} onClick={handleCreateTask}>Save</button>
              <button style={{ flex: 1, padding: '12px', border: '1px solid #4051b5', borderRadius: '4px', background: 'white', color: '#4051b5', fontWeight: 600, fontSize: '14px', cursor: 'pointer' }} onClick={() => setIsTaskDropdownOpen(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
