import React from 'react';
import { Button, Box } from '@mui/material';
import { TrendingUp } from '@mui/icons-material';

const CategoryButton = ({ category, label, isSelected, onClick, color }) => {
  return (
    <Button
      variant={isSelected ? "contained" : "outlined"}
      onClick={onClick}
      fullWidth
      sx={{
        justifyContent: 'flex-start',
        textAlign: 'left',
        p: 2.5,
        border: `2px solid ${color}`,
        borderRadius: '16px',
        backgroundColor: isSelected ? color : 'white',
        color: isSelected ? 'white' : '#333',
        '&:hover': {
          backgroundColor: isSelected ? color : `${color}15`,
          borderColor: color,
          transform: 'translateY(-2px)',
          boxShadow: `0 4px 12px ${color}40`
        },
        textTransform: 'none',
        fontWeight: isSelected ? 'bold' : 'medium',
        fontSize: '1rem',
        minHeight: '70px',
        transition: 'all 0.2s ease-in-out',
        boxShadow: isSelected ? `0 2px 8px ${color}30` : '0 1px 3px rgba(0,0,0,0.1)'
      }}
      startIcon={
        <Box sx={{ 
          display: 'flex', 
          alignItems: 'center',
          mr: 1.5,
          p: 0.5,
          borderRadius: '8px',
          backgroundColor: isSelected ? 'rgba(255,255,255,0.2)' : `${color}20`
        }}>
          <TrendingUp sx={{ 
            fontSize: 22,
            color: isSelected ? 'white' : color
          }} />
        </Box>
      }
    >
      {label}
    </Button>
  );
};

export default CategoryButton;