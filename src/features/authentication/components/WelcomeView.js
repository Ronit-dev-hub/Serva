import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';

const WelcomeView = () => {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    navigate('/login');
  };



  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minHeight="100vh"
      sx={{ 
        px: 4,
        background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
        color: 'white'
      }}
    >
      <Box
        component="img"
        src="/fullLogo.png"
        alt="Serva Logo"
        sx={{
          maxWidth: 250,
          height: 'auto',
          mb: 5,
  
        }}
      />
      
      <Typography 
        variant="h4" 
        component="h1" 
        sx={{ 
          textAlign: 'center',
          mb: 8,
          fontWeight: 300,
          maxWidth: 900,
          lineHeight: 1.4,
          letterSpacing: '0.5px'
        }}
      >
        Your wealth matters the most —after you— in your relationships.
      </Typography>
      
      <Button
        variant="contained"
        size="large"
        onClick={handleGetStarted}
        sx={{
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          color: '#1976d2',
          px: 8,
          py: 2.5,
          fontSize: '1.2rem',
          fontWeight: 600,
          borderRadius: 50,
          textTransform: 'none',
          minWidth: 300,
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          '&:hover': {
            backgroundColor: 'white',
            transform: 'translateY(-2px)',
            boxShadow: '0 12px 40px rgba(0, 0, 0, 0.15)'
          },
          transition: 'all 0.3s ease'
        }}
      >
        Get Started
      </Button>
    </Box>
  );
};

export default WelcomeView;