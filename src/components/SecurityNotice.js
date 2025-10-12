import React, { useState, useEffect } from 'react';
import { Alert, AlertTitle, Collapse, IconButton } from '@mui/material';
import { Close as CloseIcon } from '@mui/icons-material';

const SecurityNotice = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Show notice if user hasn't seen it before
    const hasSeenNotice = localStorage.getItem('securityNoticeShown');
    if (!hasSeenNotice) {
      setOpen(true);
    }
  }, []);

  const handleClose = () => {
    setOpen(false);
    localStorage.setItem('securityNoticeShown', 'true');
  };

  return (
    <Collapse in={open}>
      <Alert
        severity="info"
        action={
          <IconButton
            aria-label="close"
            color="inherit"
            size="small"
            onClick={handleClose}
          >
            <CloseIcon fontSize="inherit" />
          </IconButton>
        }
        sx={{ mb: 2 }}
      >
        <AlertTitle>User Data Storage</AlertTitle>
        Your data is stored in individual config files for each user account in ~/.serva-data/ directory.
      </Alert>
    </Collapse>
  );
};

export default SecurityNotice;