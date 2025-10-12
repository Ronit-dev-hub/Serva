import React from 'react';
import { Link } from 'react-router-dom';
import { Tooltip, Zoom } from '@mui/material';
import './Sidebar.css';

const NavigationItem = ({ label, icon, path, isActive, isCollapsed }) => {
  const content = (
    <div className={`navigation-item ${isActive ? 'active' : ''}`}>
      <div className="nav-icon">{icon}</div>
      {!isCollapsed && <span className="nav-label">{label}</span>}
    </div>
  );

  return (
    <Link to={path} className="nav-link">
      {isCollapsed ? (
        <Tooltip
          title={label}
          placement="right"
          arrow
          TransitionComponent={Zoom}
          enterDelay={200}
        >
          {content}
        </Tooltip>
      ) : (
        content
      )}
    </Link>
  );
};

export default NavigationItem;