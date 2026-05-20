import React from 'react';

const Sidebar = () => {
  return (
    <aside className="sidebar">
      {/* Logo Area */}
      <div className="sidebar-logo">
        <div className="pr-mark">PR</div>
        <div className="logo-text">
          <span className="logo-title">PETRING</span>
          <span className="logo-subtitle">PACKAGING</span>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="sidebar-menu">
        <a href="/projects" className="menu-item active">
          <div className="menu-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
            </svg>
          </div>
          <div className="menu-text">
            <span className="menu-label">Projects</span>
            <span className="menu-sublabel">Projects view</span>
          </div>
        </a>
      </nav>
    </aside>
  );
};

export default Sidebar;
