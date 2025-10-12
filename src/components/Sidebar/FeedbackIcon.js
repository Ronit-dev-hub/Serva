import React from 'react';
import { IconButton } from '@mui/material';
import { Feedback } from '@mui/icons-material';

const FeedbackIcon = () => {
  return (
    <IconButton aria-label="User Feedback">
      <Feedback />
    </IconButton>
  );
};

export default FeedbackIcon;