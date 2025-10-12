import React from 'react';
import { IconButton } from '@mui/material';
import { ChevronLeft, ChevronRight } from '@mui/icons-material';
import './Sidebar.css';

const ToggleButton = ({ isCollapsed, onClick }) => {
  return (
    <IconButton
      onClick={onClick}
      className="toggle-button"
      aria-expanded={!isCollapsed}
      aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
    >
      {isCollapsed ? <ChevronRight /> : <ChevronLeft />}
    </IconButton>
  );
};

export default ToggleButton;