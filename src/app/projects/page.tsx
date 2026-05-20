"use client";

import React, { useState } from 'react';
import ProjectCanvas from '@/components/ProjectCanvas';
import ProjectHierarchy from '@/components/ProjectHierarchy';

const tabData: Record<string, any[]> = {
  ACTIVE: [
    { id: '2024/37', name: 'nowa B219 Dramers (Nissei 12M)', color: '#e68a2e', manager: 'Agnieszka Domagalska', creator: 'Agnieszka Domagalska', tasks: '2 / 23' },
    { id: '2024/34', name: 'xrr', color: '#5c3a91', manager: 'Kamila Zawadzka', creator: 'Kamila Zawadzka', tasks: '1 / 6' },
    { id: '2024/35', name: 'Total PACKAGING 750 ml JAR', color: '#e27d9c', manager: 'Kamila Zawadzka', creator: 'Kamila Zawadzka', tasks: '0 / 23' },
    { id: '2024/36', name: 'Total Packaging 750 ml JAR test2', color: '#f29fb4', manager: 'Kamila Zawadzka', creator: 'Kamila Zawadzka', tasks: '2 / 23' },
    { id: '2024/39', name: 'B-210', color: '#d8c2ad', manager: 'Kamil Wasilewski', creator: 'Kamil Wasilewski', tasks: '0 / 0' },
    { id: '2026/2', name: 'Testing project 2', color: '#22c0ad', manager: 'Anna Czerniec', creator: 'Petring App', tasks: '0 / 4' },
  ],
  CREATED: [
    { id: '2024/33', name: 'Forma 70dph 650', color: '#800000', manager: 'Kamil Wasilewski', creator: 'Kamil Wasilewski', tasks: '0 / 0' },
    { id: '2024/32', name: 'aaaa', color: '#8a2be2', manager: 'Dmytro Tarutin', creator: 'Kamila Zawadzka', tasks: '0 / 23' },
  ],
  COMPLETED: [
    { id: '2024/1', name: 'TEST123', color: '#9acd32', manager: 'Kamil Wasilewski', creator: 'Kamil Wasilewski', tasks: '0 / 2', cost: '' },
    { id: '2024/4', name: 'Test Jawait', color: '#ff00ff', manager: 'Kamil Wasilewski', creator: 'Kamil Wasilewski', tasks: '5 / 5', cost: '0' },
    { id: '2024/8', name: 'Test1', color: '#00ced1', manager: 'Kamil Wasilewski', creator: 'Kamil Wasilewski', tasks: '0 / 10', cost: '' },
  ],
  CANCELED: [
    { id: '2024/2', name: 'Test', color: '#EE82EE', manager: 'Kamil Wasilewski', creator: 'Kamil Wasilewski', tasks: '0 / 5', cost: '' },
    { id: '2024/3', name: 'testt2', color: '#D2B48C', manager: 'Kamil Wasilewski', creator: 'Kamil Wasilewski', tasks: '0 / 4', cost: '' },
    { id: '2024/7', name: 'Nowy testowy projekt', color: '#DC143C', manager: 'użytkownik rest', creator: 'użytkownik rest', tasks: '0 / 8', cost: '' },
    { id: '2024/9', name: 'test1', color: '#4B0082', manager: 'Kamil Wasilewski', creator: 'Kamil Wasilewski', tasks: '0 / 10', cost: '' },
    { id: '2024/10', name: 'test12', color: '#8A2BE2', manager: 'Kamil Wasilewski', creator: 'Kamil Wasilewski', tasks: '0 / 0', cost: '' },
    { id: '2024/11', name: 'TEST projektu', color: '#C8A2C8', manager: 'Kamila Zawadzka', creator: 'Kamila Zawadzka', tasks: '0 / 10', cost: '' },
    { id: '2024/5', name: 'TEST Jawa2', color: '#C71585', manager: 'Kamil Wasilewski', creator: 'Kamil Wasilewski', tasks: '2 / 7', cost: '0' },
    { id: '2024/12', name: 'Forma B207', color: '#8B0000', manager: 'Kamil Wasilewski', creator: 'Mocny Michał', tasks: '0 / 3', cost: '' },
  ],
  TEMPLATES: [
    { name: 'Dodanie nowego produktu test', manager: 'Kamil Wasilewski', tasks: '10', date: '2024-02-29 15:39' },
    { name: 'onboarding', manager: 'Anna Czerniec', tasks: '4', date: '2024-03-08 15:13' },
    { name: 'NADZÓR NAD PRACOWNIKAMI I SZKOLENIAMI 1', manager: 'Anna Czerniec', tasks: '14', date: '2024-03-15 17:41' },
    { name: 'projekt b', manager: 'Hassa Patryk', tasks: '0', date: '2024-07-08 17:59' },
    { name: 'Wprowadzenie nowego produktu koncepcyjnego', manager: 'Kamil Wasilewski', tasks: '6', date: '2024-03-15 18:58' },
    { name: 'onboarding TEST', manager: 'użytkownik rest', tasks: '4', date: '2024-03-18 16:15' },
    { name: 'Wprowadzenie nowej formy', manager: 'Mocny Michał', tasks: '23', date: '2024-03-19 13:16' },
  ]
};

export default function ProjectsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('ACTIVE');
  const [selectedProject, setSelectedProject] = useState<any>(null);
  const [dynamicProjects, setDynamicProjects] = useState<any[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);

  React.useEffect(() => {
    const loadProjects = async () => {
      setIsLoadingProjects(true);
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const uid = urlParams.get('uid');
        
        let companyId = 1; // Default
        let apiKey: string | undefined = undefined;
        if (uid) {
          try {
            // Get company_id from get_react_auth endpoint
            const authRes = await fetch(`/api/auth?user_id=${uid}`);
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

        // Fetch projects by company_id and api_key
        const url = `/api/projects?company_id=${companyId}${apiKey ? `&api_key=${apiKey}` : ''}`;
        const res = await fetch(url, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' }
        });
        
        if (res.ok) {
          const json = await res.json();
          // Adjust based on the actual response structure of get_projects_by_company
          const rawProjects = json.result?.projects || json.projects || json.result || [];
          
          setDynamicProjects(rawProjects.map((p: any) => ({
            id: p.id || p.project_id || '-',
            name: p.name || p.project_name || `Project ${p.id}`,
            manager: p.manager_name || p.user_id?.[1] || '-',
            creator: p.creator_name || '-',
            tasks: (p.task_count || 0).toString(),
            color: p.color || '#00897b'
          })));
        }
      } catch (e) {
        console.error("Failed to load projects", e);
      } finally {
        setIsLoadingProjects(false);
      }
    };
    if (activeTab === 'ACTIVE') {
      loadProjects();
    } else {
      setIsLoadingProjects(false);
    }
  }, [activeTab]);

  const renderTableHead = () => {
    switch(activeTab) {
      case 'TEMPLATES':
        return (
          <tr>
            <th>Name</th>
            <th>Default project manager</th>
            <th>Number of tasks in the project</th>
            <th>Created</th>
          </tr>
        );
      case 'CREATED':
        return (
          <tr>
            <th>Project number</th>
            <th>Name</th>
            <th>Project manager</th>
            <th>Project creator</th>
            <th style={{ textAlign: 'center' }}>Number of tasks in the project</th>
            <th style={{ textAlign: 'center' }}>Start Project</th>
          </tr>
        );
      case 'COMPLETED':
      case 'CANCELED':
        return (
          <tr>
            <th>Project number</th>
            <th>Name</th>
            <th>Project manager</th>
            <th>Project creator</th>
            <th style={{ textAlign: 'center' }}>Number of tasks in the project</th>
            <th style={{ textAlign: 'right' }}>Project cost</th>
          </tr>
        );
      case 'ACTIVE':
      default:
        return (
          <tr>
            <th>Project number</th>
            <th>Name</th>
            <th>Project manager</th>
            <th>Project creator</th>
            <th style={{ textAlign: 'center' }}>Number of tasks in the project</th>
          </tr>
        );
    }
  };

  const renderTableBody = () => {
    if (activeTab === 'ACTIVE' && isLoadingProjects) {
      return (
        <tr>
          <td colSpan={5} style={{ textAlign: 'center', padding: '20px' }}>Loading projects...</td>
        </tr>
      );
    }

    const data = activeTab === 'ACTIVE' ? dynamicProjects : tabData[activeTab];
    if (!data || data.length === 0) {
      return (
        <tr>
          <td colSpan={5} style={{ textAlign: 'center', padding: '20px' }}>No projects found.</td>
        </tr>
      );
    }

    return data.map((item, idx) => {
      if (activeTab === 'TEMPLATES') {
        return (
          <tr key={idx}>
            <td style={{ padding: '15px 20px' }}>{item.name}</td>
            <td style={{ padding: '15px 20px' }}>{item.manager}</td>
            <td style={{ padding: '15px 20px' }}>{item.tasks}</td>
            <td style={{ padding: '15px 20px' }}>{item.date}</td>
          </tr>
        );
      }
      return (
        <tr key={idx} onClick={() => activeTab === 'ACTIVE' ? setSelectedProject(item) : null} style={{ cursor: activeTab === 'ACTIVE' ? 'pointer' : 'default' }}>
          <td style={{ padding: '15px 20px' }}>{item.id}</td>
          <td style={{ padding: '15px 20px' }}>
            <div className="project-name-cell">
               <span className="color-indicator" style={{ backgroundColor: item.color }}></span>
               <span>{item.name}</span>
            </div>
          </td>
          <td style={{ padding: '15px 20px' }}>{item.manager}</td>
          <td style={{ padding: '15px 20px' }}>{item.creator}</td>
          <td style={{ textAlign: 'center' }}>{item.tasks}</td>
          {activeTab === 'CREATED' && (
            <td style={{ textAlign: 'center' }}>
              <button className="start-project-btn">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5 3 19 12 5 21 5 3"></polygon>
                </svg>
              </button>
            </td>
          )}
          {(activeTab === 'COMPLETED' || activeTab === 'CANCELED') && (
            <td style={{ textAlign: 'right', paddingRight: '40px' }}>{item.cost}</td>
          )}
        </tr>
      );
    });
  };

  return (
    <>
      <div className="top-nav">
        {['ACTIVE', 'CREATED', 'COMPLETED', 'CANCELED', 'TEMPLATES', 'HIERARCHY'].map(tab => (
          <div 
            key={tab} 
            className={`nav-tab ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
            style={{ cursor: 'pointer' }}
          >
            {tab}
          </div>
        ))}
      </div>

      <div className="table-toolbar">
        <div className="search-wrapper">
          <input type="text" placeholder="Search in table..." />
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
        </div>
        <button className="customization-btn">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="4" y1="21" x2="4" y2="14"></line>
            <line x1="4" y1="10" x2="4" y2="3"></line>
            <line x1="12" y1="21" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12" y2="3"></line>
            <line x1="20" y1="21" x2="20" y2="16"></line>
            <line x1="20" y1="12" x2="20" y2="3"></line>
            <line x1="1" y1="14" x2="7" y2="14"></line>
            <line x1="9" y1="8" x2="15" y2="8"></line>
            <line x1="17" y1="16" x2="23" y2="16"></line>
          </svg>
          CUSTOMIZATION
        </button>
      </div>

      {activeTab === 'HIERARCHY' ? (
        <div style={{ padding: '20px', backgroundColor: '#fff' }}>
          <ProjectHierarchy companyId={1} onSelect={setSelectedProject} />
        </div>
      ) : (
        <>
          <div className="data-table-container">
        <table className="data-table">
          <thead>
            {renderTableHead()}
          </thead>
          <tbody>
            {renderTableBody()}
          </tbody>
        </table>
      </div>

          <div className="bottom-bar">
            <span>Rows per page&nbsp;&nbsp;<b>20</b>&nbsp;&nbsp;▼</span>
            <span>1-20 / 30</span>
          </div>
        </>
      )}

      <button className="fab" onClick={() => setIsModalOpen(true)}>
        <svg fill="currentColor" viewBox="0 0 24 24" width="24" height="24">
          <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
        </svg>
      </button>

      {/* Modal Popup */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h2 className="modal-title">New project template</h2>
              <button className="modal-close-btn" onClick={() => setIsModalOpen(false)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            
            <div className="modal-body">
              <div className="modal-select-wrapper">
                <select className="modal-input" defaultValue="">
                  <option value="" disabled hidden>Default project manager</option>
                  <option value="manager1">Agnieszka Domagalska</option>
                  <option value="manager2">Kamila Zawadzka</option>
                </select>
                <div className="select-chevron">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </div>
              </div>

              <div className="modal-select-wrapper">
                <select className="modal-input" defaultValue="">
                  <option value="" disabled hidden>Task type</option>
                  <option value="type1">Type 1</option>
                  <option value="type2">Type 2</option>
                </select>
                <div className="select-chevron">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </div>
              </div>

              <input type="text" className="modal-input" placeholder="Name" />
            </div>

            <div className="modal-footer">
              <button className="modal-btn modal-btn-red" onClick={() => setIsModalOpen(false)}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
                BACK
              </button>
              
              <button className="modal-btn modal-btn-green" onClick={() => setIsModalOpen(false)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                ADD
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedProject && (
        <ProjectCanvas project={selectedProject} onClose={() => setSelectedProject(null)} />
      )}
    </>
  );
}
