import React from 'react';
import { Button, Typography, Box } from '@mui/material';
import { OpenInNew } from '@mui/icons-material';
import './FeedbackPage.css';

const FeedbackPage = () => {
  const openFeedbackForm = () => {
    window.api.openExternalLink('https://forms.gle/E5q4Zkg6mJterdBp9');
  };

  return (
    <Box className="feedback-container">
      <Typography variant="h2" className="feedback-title">
        Share Your Feedback
      </Typography>
      <Typography variant="body1" className="feedback-description">
        Your opinion matters! Help us improve Serva by sharing your experience. Click the button below to open our feedback form.
      </Typography>
      <Button
        variant="contained"
        className="feedback-button"
        onClick={openFeedbackForm}
        endIcon={<OpenInNew />}
      >
        Go to Feedback Form
      </Button>
      <Typography variant="caption" className="feedback-caption">
        You will be redirected to a secure Google Form to submit your review.
      </Typography>
    </Box>
  );
};

export default FeedbackPage;