"use client";

import React, { useState, useEffect } from 'react';

interface SubProject {
  id: string;
  name: string;
  task_count: number;
  total_planned_time_minutes: number;
}

interface MainProject {
  id: string;
  name: string;
  task_count: number;
  total_planned_time_minutes: number;
  subprojects: SubProject[];
}

interface ProjectHierarchyProps {
  companyId?: number;
  apiKey?: string;
  onSelect?: (project: any) => void;
}

const formatMinutes = (minutes: number) => {
  if (!minutes || minutes <= 0) return '0h';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
};

export default function ProjectHierarchy({ companyId = 1, apiKey, onSelect }: ProjectHierarchyProps) {
  const [projects, setProjects] = useState<MainProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());

  useEffect(() => {
    const fetchProjectHierarchy = async () => {
      setLoading(true);
      setError(null);
      try {
        const url = `/api/projects/hierarchy?company_id=${companyId}${apiKey ? `&api_key=${apiKey}` : ''}`;
        const response = await fetch(url, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' }
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch project hierarchy: ${response.status}`);
        }

        const data = await response.json();
        const loadedProjects = data.result?.projects || [];
        setProjects(loadedProjects);
        setExpandedProjects(new Set(loadedProjects.map((proj: any) => proj.id)));
      } catch (err) {
        console.error('Error fetching project hierarchy:', err);
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchProjectHierarchy();
  }, [companyId, apiKey]);

  const toggleProject = (projectId: string) => {
    const newExpanded = new Set(expandedProjects);
    if (newExpanded.has(projectId)) {
      newExpanded.delete(projectId);
    } else {
      newExpanded.add(projectId);
    }
    setExpandedProjects(newExpanded);
  };

  const handleSelect = (proj: any) => {
    if (onSelect) {
      onSelect({
        id: proj.id,
        name: proj.name,
        manager: proj.manager || '-',
        creator: proj.creator || '-',
        tasks: String(proj.task_count || 0),
        color: '#00897b'
      });
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
        Loading project hierarchy...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '20px', backgroundColor: '#ffebee', color: '#c62828', borderRadius: '4px' }}>
        Error: {error}
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
        No projects found
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', fontFamily: 'inherit' }}>
      <div style={{ marginBottom: '20px', fontSize: '14px', color: '#666' }}>
        Total: <strong>{projects.length}</strong> main projects • 
        <strong> {projects.reduce((sum, p) => sum + p.subprojects.length, 0)}</strong> subprojects
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {projects.map((mainProject) => (
          <div key={mainProject.id} style={{ border: '1px solid #e0e0e0', borderRadius: '8px', overflow: 'hidden' }}>
            {/* Main Project Header */}
            <div
              style={{
                padding: '16px',
                backgroundColor: '#f8f9fa',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                transition: 'background-color 0.2s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f0f1f3')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#f8f9fa')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                <div
                  onClick={() => toggleProject(mainProject.id)}
                  style={{
                    width: '24px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'transform 0.2s',
                    transform: expandedProjects.has(mainProject.id) ? 'rotate(90deg)' : 'rotate(0deg)',
                    color: '#666',
                    cursor: 'pointer'
                  }}
                >
                  ▶
                </div>

                {/* Project Info */}
                <div style={{ flex: 1 }} onClick={() => handleSelect(mainProject)}>
                  <div style={{ fontWeight: '600', fontSize: '15px', color: '#1a1a1a', marginBottom: '4px' }}>
                    {mainProject.name}
                  </div>
                  <div style={{ fontSize: '12px', color: '#999', display: 'flex', gap: '16px' }}>
                    <span>📋 {mainProject.task_count} tasks</span>
                    <span>⏱️ {formatMinutes(mainProject.total_planned_time_minutes)}</span>
                  </div>
                </div>
              </div>

              {/* Badge for main project */}
              <div
                style={{
                  backgroundColor: '#1976d2',
                  color: '#fff',
                  padding: '4px 12px',
                  borderRadius: '12px',
                  fontSize: '11px',
                  fontWeight: '600',
                  whiteSpace: 'nowrap',
                }}
              >
                PARENT PROJECT
              </div>
            </div>

            {/* Subprojects */}
            {expandedProjects.has(mainProject.id) && mainProject.subprojects.length > 0 && (
              <div style={{ backgroundColor: '#fff', borderTop: '1px solid #e0e0e0' }}>
                {mainProject.subprojects.map((subProject, index) => (
                  <div
                    key={subProject.id}
                    style={{
                      padding: '12px 16px',
                      borderBottom: index < mainProject.subprojects.length - 1 ? '1px solid #f0f0f0' : 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      transition: 'background-color 0.2s',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f5f5f5')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#fff')}
                    onClick={() => handleSelect(subProject)}
                  >
                    {/* Subproject Info */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1, marginLeft: '44px' }}>
                      {/* Subproject Icon */}
                      <div
                        style={{
                          width: '8px',
                          height: '8px',
                          backgroundColor: '#00897b',
                          borderRadius: '50%',
                        }}
                      />

                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: '500', fontSize: '14px', color: '#1a1a1a', marginBottom: '2px' }}>
                          {subProject.name}
                        </div>
                        <div style={{ fontSize: '12px', color: '#999', display: 'flex', gap: '16px' }}>
                          <span>📋 {subProject.task_count} tasks</span>
                          <span>⏱️ {formatMinutes(subProject.total_planned_time_minutes)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Sub badge */}
                    <div
                      style={{
                        backgroundColor: '#00897b',
                        color: '#fff',
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: '600',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      SUB PROJECT
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Show collapse hint when expanded but no subprojects */}
            {expandedProjects.has(mainProject.id) && mainProject.subprojects.length === 0 && (
              <div style={{ padding: '12px 16px', backgroundColor: '#fff', color: '#999', fontSize: '13px', fontStyle: 'italic', textAlign: 'center', borderTop: '1px solid #e0e0e0' }}>
                No subprojects
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
