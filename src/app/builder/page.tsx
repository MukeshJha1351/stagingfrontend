"use client";

import React, { useState, useEffect } from 'react';
import checkApiData from '../api/tasks/checkApi';

type TaskRow = {
  internalId: string;
  project_id: string;
  project_name: string;
  parent_project_id: string;
  task_id: string;
  name: string;
  parent_task_id: string;
  numbersOfDays: string;
  date_deadline: string;
  assignee_name: string;
  auto_created_from_ticket: boolean;
  _original?: any;
};

export default function BuilderPage() {
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [generatedJson, setGeneratedJson] = useState("");

  useEffect(() => {
    // Load initial data from the API file
    if (checkApiData?.result?.tasks) {
      const loadedTasks = checkApiData.result.tasks.map((t: any, index: number) => ({
        internalId: `loaded_${index}_${Date.now()}`,
        project_id: t.project_id ? t.project_id.toString() : "",
        project_name: t.project_name || "",
        parent_project_id: t.parent_project_id ? t.parent_project_id.toString() : "",
        task_id: t.task_id ? t.task_id.toString() : "",
        name: t.name || "",
        parent_task_id: t.parent_task_id ? t.parent_task_id.toString() : "",
        numbersOfDays: t.numbersOfDays ? t.numbersOfDays.toString() : "0",
        date_deadline: t.date_deadline || "",
        assignee_name: t.assignee_name || "",
        auto_created_from_ticket: !!t.auto_created_from_ticket,
        _original: t
      }));
      setTasks(loadedTasks);
    }
  }, []);

  // Compute unique projects for dropdown
  const uniqueProjects = Array.from(new Set(tasks.map(t => t.project_id))).filter(Boolean).map(id => {
    const proj = tasks.find(t => t.project_id === id);
    return { id, name: proj?.project_name || `Project ${id}` };
  });

  // Compute tasks for dropdown
  const uniqueTaskParents = tasks.filter(t => t.task_id).map(t => ({
    id: t.task_id,
    name: t.name || `Task ${t.task_id}`
  }));

  const addTask = () => {
    // Use the first task as a template to preserve required structure for the frontend
    const template = checkApiData?.result?.tasks?.[0] ? JSON.parse(JSON.stringify(checkApiData.result.tasks[0])) : {};
    if (template.timesheet_ids) template.timesheet_ids = [];
    
    setTasks([...tasks, {
      internalId: Date.now().toString(),
      project_id: "",
      project_name: "New Task",
      parent_project_id: "",
      task_id: Math.floor(1000 + Math.random() * 9000).toString(),
      name: "New Task",
      parent_task_id: "",
      numbersOfDays: "1",
      date_deadline: "2026-04-10",
      assignee_name: "Mayur Vekariya",
      auto_created_from_ticket: false,
      _original: template
    }]);
    
    // Auto scroll to bottom
    setTimeout(() => {
      window.scrollTo(0, document.body.scrollHeight);
    }, 100);
  };

  const updateTask = (id: string, field: keyof TaskRow, value: any) => {
    setTasks(tasks.map(t => {
      if (t.internalId !== id) return t;
      
      const updated = { ...t, [field]: value };
      
      // Auto-fill project name if project_id changes
      if (field === 'project_id' || field === 'parent_project_id') {
         const existingProj = tasks.find(x => x.project_id === value);
         if (existingProj && existingProj.project_name && field === 'project_id') {
             updated.project_name = existingProj.project_name;
         }
      }
      return updated;
    }));
  };

  const removeTask = (id: string) => {
    setTasks(tasks.filter(t => t.internalId !== id));
  };

  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const saveToFile = async () => {
    setIsSaving(true);
    setSaveMessage("");
    
    const apiFormat = {
      "jsonrpc": "2.0",
      "id": null,
      "result": {
        "status": true,
        "tasks": tasks.map(t => ({
          ...(t._original || {}),
          "project_id": parseInt(t.project_id) || 0,
          "project_name": t.project_name,
          "parent_project_id": t.parent_project_id,
          "task_id": parseInt(t.task_id) || 0,
          "name": t.name,
          "parent_task_id": t.parent_task_id,
          "numbersOfDays": t.numbersOfDays,
          "original_planned_date": t.date_deadline,
          "date_assign": t.date_deadline,
          "date_deadline": t.date_deadline,
          "assignee_name": t.assignee_name,
          "auto_created_from_ticket": t.auto_created_from_ticket
        }))
      }
    };
    
    try {
      const response = await fetch('/api/builder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiFormat)
      });
      
      if (response.ok) {
        setSaveMessage("✅ Data saved successfully to checkApi.ts! You can now check the Canvas.");
      } else {
        setSaveMessage("❌ Failed to save file.");
      }
    } catch (err) {
      setSaveMessage("❌ Error saving file.");
    } finally {
      setIsSaving(false);
      setTimeout(() => {
        window.scrollTo(0, document.body.scrollHeight);
      }, 100);
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Odoo Dummy API JSON Generator</h1>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {saveMessage && <span style={{ color: saveMessage.includes('✅') ? 'green' : 'red', fontWeight: 'bold' }}>{saveMessage}</span>}
          <button onClick={addTask} style={{ background: '#1890ff', color: 'white', border: 'none', padding: '10px 15px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>+ Add Row</button>
          <button disabled={isSaving} onClick={saveToFile} style={{ background: '#52c41a', color: 'white', border: 'none', padding: '10px 15px', borderRadius: '4px', cursor: isSaving ? 'not-allowed' : 'pointer', fontWeight: 'bold', opacity: isSaving ? 0.7 : 1 }}>
            {isSaving ? 'Saving...' : '💾 Save to checkApi.ts'}
          </button>
        </div>
      </div>
      
      <p style={{ marginBottom: '20px', color: '#555' }}>
        This table is loaded with your current <code>checkApi.ts</code> data! Use the dropdowns to easily link Parent Projects and Parent Tasks. Click <b>Save</b> to instantly update the backend file.
      </p>

      <div style={{ overflowX: 'auto', marginBottom: '20px', border: '1px solid #ddd', borderRadius: '8px', maxHeight: '600px', overflowY: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead style={{ position: 'sticky', top: 0, zIndex: 10, background: '#f5f5f5', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
            <tr>
              <th style={{ padding: '10px', minWidth: '80px' }}>Project ID</th>
              <th style={{ padding: '10px', minWidth: '150px' }}>Project Name</th>
              <th style={{ padding: '10px', minWidth: '120px' }}>Parent Project</th>
              <th style={{ padding: '10px', minWidth: '80px' }}>Task ID</th>
              <th style={{ padding: '10px', minWidth: '200px' }}>Task Name</th>
              <th style={{ padding: '10px', minWidth: '150px' }}>Parent Task</th>
              <th style={{ padding: '10px', minWidth: '80px' }}>Auto Ticket</th>
              <th style={{ padding: '10px', minWidth: '60px' }}>Days</th>
              <th style={{ padding: '10px', minWidth: '120px' }}>Deadline</th>
              <th style={{ padding: '10px', minWidth: '70px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task.internalId} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '8px' }}>
                    <input style={{ width: '100%', padding: '6px', boxSizing: 'border-box' }} value={task.project_id} onChange={e => updateTask(task.internalId, 'project_id', e.target.value)} />
                </td>
                <td style={{ padding: '8px' }}>
                    <input style={{ width: '100%', padding: '6px', boxSizing: 'border-box' }} value={task.project_name} onChange={e => updateTask(task.internalId, 'project_name', e.target.value)} />
                </td>
                <td style={{ padding: '8px' }}>
                    <select style={{ width: '100%', padding: '6px', boxSizing: 'border-box' }} value={task.parent_project_id} onChange={e => updateTask(task.internalId, 'parent_project_id', e.target.value)}>
                      <option value="">- None (Main Proj) -</option>
                      {uniqueProjects.map(p => (
                        <option key={p.id} value={p.id}>{p.id} - {p.name}</option>
                      ))}
                    </select>
                </td>
                <td style={{ padding: '8px' }}>
                    <input style={{ width: '100%', padding: '6px', boxSizing: 'border-box' }} value={task.task_id} onChange={e => updateTask(task.internalId, 'task_id', e.target.value)} />
                </td>
                <td style={{ padding: '8px' }}>
                    <input style={{ width: '100%', padding: '6px', boxSizing: 'border-box' }} value={task.name} onChange={e => updateTask(task.internalId, 'name', e.target.value)} />
                </td>
                <td style={{ padding: '8px' }}>
                    <select style={{ width: '100%', padding: '6px', boxSizing: 'border-box' }} value={task.parent_task_id} onChange={e => updateTask(task.internalId, 'parent_task_id', e.target.value)}>
                      <option value="">- None (Main Task) -</option>
                      {uniqueTaskParents.map(t => (
                        <option key={t.id} value={t.id}>{t.id} - {t.name.substring(0, 20)}...</option>
                      ))}
                    </select>
                </td>
                <td style={{ padding: '8px', textAlign: 'center' }}>
                    <input type="checkbox" style={{ transform: 'scale(1.2)' }} checked={task.auto_created_from_ticket} onChange={e => updateTask(task.internalId, 'auto_created_from_ticket', e.target.checked)} />
                </td>
                <td style={{ padding: '8px' }}>
                    <input style={{ width: '100%', padding: '6px', boxSizing: 'border-box' }} type="number" min="0" value={task.numbersOfDays} onChange={e => updateTask(task.internalId, 'numbersOfDays', e.target.value)} />
                </td>
                <td style={{ padding: '8px' }}>
                    <input style={{ width: '100%', padding: '6px', boxSizing: 'border-box' }} type="date" value={task.date_deadline} onChange={e => updateTask(task.internalId, 'date_deadline', e.target.value)} />
                </td>
                <td style={{ padding: '8px' }}>
                    <button onClick={() => removeTask(task.internalId)} style={{ background: '#ff4d4f', color: 'white', border: 'none', padding: '6px 10px', borderRadius: '4px', cursor: 'pointer', width: '100%' }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
