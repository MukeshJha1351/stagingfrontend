"use client";

import React, { useState } from 'react';

const Header = ({ onToggleSidebar }: { onToggleSidebar?: () => void }) => {
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  const notifications = [
    { id: 1, type: 'completed', title: 'Task completed', desc: 'DEADLINE 26 mrach - 23-03-2026 17:23' },
    { id: 2, type: 'completed', title: 'Task completed', desc: 'TEST TASK WARSaw TIME - 23-03-2026 17:23' },
    { id: 3, type: 'completed', title: 'Task completed', desc: 'TEST 20 MARCH CREATED - 23-03-2026 17:23' },
    { id: 4, type: 'completed', title: 'Task completed', desc: 'TASKPRIORITY - 23-03-2026 17:22' },
    { id: 5, type: 'canceled', title: 'Task canceled', desc: 'TEST EVENT - 23-03-2026 12:25' },
    { id: 6, type: 'pending', title: 'Pending task', desc: 'March 19 Event - 19-03-2026 11:59' },
    { id: 7, type: 'completed', title: 'Task completed', desc: 'TEST TASK 2 -12 MARCH - 18-03-2026 14:18' },
    { id: 8, type: 'rejected', title: 'Task update rejected', desc: 'test111 - 12-03-2026 11:46' },
    { id: 9, type: 'rejected', title: 'Task update rejected', desc: 'cyclic : TEST TASK 01 - 12-03-2026 11:46' },
  ];

  const getIcon = (type: string) => {
    switch (type) {
      case 'completed': return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"></polyline></svg>;
      case 'canceled': return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line></svg>;
      case 'pending': return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 2v20M8 2h8M8 22h8M10 12l-2-4v-6h8v6l-2 4M10 12l-2 4v6h8v-6l-2-4" /></svg>;
      case 'rejected': return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;
      default: return null;
    }
  };

  return (
    <>
      <header className="top-header">
        <div className="header-left">
          <button className="header-icon-btn" onClick={onToggleSidebar}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
          <span className="app-title-text">Projects</span>
        </div>

        <div className="header-right">
          <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: '4px', fontWeight: '500' }}>
            EN
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </div>

          <button className="header-icon-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline>
            </svg>
          </button>

          {/* Notifications Button */}
          <button className="header-icon-btn" onClick={() => setIsNotificationsOpen(true)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            <span className="badge">23</span>
          </button>

          <div className="profile-avatar">
            PA
          </div>
        </div>
      </header>

      {/* Notifications Sidebar Overlay */}
      {isNotificationsOpen && (
        <div className="notif-overlay" onClick={() => setIsNotificationsOpen(false)}>
          <div className="notif-panel" onClick={(e) => e.stopPropagation()}>
            <div className="notif-header">
              <div className="notif-title">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"></path>
                </svg>
                Notifications
              </div>
              <button className="notif-read-all" title="Mark all as read" onClick={() => setIsNotificationsOpen(false)}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 6L7 17l-5-5"></path>
                  <path d="M22 10l-5.5 5.5"></path>
                </svg>
              </button>
            </div>
            
            <div className="notif-sub">
              Unread
            </div>
            
            <div className="notif-list">
              {notifications.map((notif) => (
                <div className="notif-item" key={notif.id}>
                  <div className="notif-icon">
                    {getIcon(notif.type)}
                  </div>
                  <div className="notif-content">
                    <div className="notif-item-title">{notif.title}</div>
                    <div className="notif-item-desc">{notif.desc}</div>
                  </div>
                  <div className="notif-chevron">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2">
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
