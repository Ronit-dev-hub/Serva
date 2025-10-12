import React from 'react';
import { Box, Typography, LinearProgress, IconButton, Chip, Button, Tooltip } from '@mui/material';
import { Edit, Delete, TrendingFlat } from '@mui/icons-material';

const BudgetCategoryCard = ({ category, onEdit, onDelete, onRollover, selectedMonth }) => {
  const progressValue = category.budgeted > 0 ? (category.spent / category.budgeted) * 100 : 0;
  const isOverBudget = category.spent > category.budgeted;
  
  // Color scheme based on category name hash for consistency
  const getColorScheme = (name) => {
    const colors = [
      { bg: '#e8f5e8', color: '#2e7d32' }, // Green
      { bg: '#e3f2fd', color: '#1976d2' }, // Blue  
      { bg: '#fff3e0', color: '#f57c00' }, // Orange
      { bg: '#fce4ec', color: '#c2185b' }, // Pink
      { bg: '#f3e5f5', color: '#7b1fa2' }, // Purple
      { bg: '#e0f2f1', color: '#00695c' }  // Teal
    ];
    const hash = name.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };
  
  const colorScheme = getColorScheme(category.name);

  return (
    <Box sx={{ 
      background: '#ffffff',
      border: '2px solid #000',
      p: 3,
      minHeight: 160,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      '&:hover': { backgroundColor: '#f5f5f5' }
    }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
        <Chip 
          label={category.name}
          sx={{ 
            borderRadius: '12px',
            bgcolor: colorScheme.bg,
            color: colorScheme.color,
            fontWeight: 'bold',
            fontSize: '0.85rem',
            maxWidth: '70%'
          }}
        />
        <Box>
          <IconButton size="small" onClick={() => onEdit(category)} sx={{ color: '#666' }}>
            <Edit fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={() => onDelete(category.id)} sx={{ color: '#666' }}>
            <Delete fontSize="small" />
          </IconButton>
        </Box>
      </Box>
      
      <Box sx={{ mb: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="body2" sx={{ color: '#666', fontWeight: 500 }}>Budgeted</Typography>
          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>₹{category.budgeted}</Typography>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Typography variant="body2" sx={{ color: '#666', fontWeight: 500 }}>Spent</Typography>
          <Typography variant="body2" sx={{ 
            fontWeight: 'bold',
            color: isOverBudget ? '#f44336' : '#2e7d32'
          }}>
            ₹{category.spent}
          </Typography>
        </Box>
      </Box>
      
      <Box>
        <LinearProgress 
          variant="determinate" 
          value={Math.min(progressValue, 100)}
          sx={{ 
            height: 8,
            borderRadius: 4,
            backgroundColor: '#e0e0e0',
            '& .MuiLinearProgress-bar': {
              backgroundColor: isOverBudget ? '#f44336' : colorScheme.color,
              borderRadius: 4
            }
          }}
        />
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
          <Typography variant="caption" sx={{ 
            color: '#666',
            fontWeight: 500
          }}>
            {progressValue.toFixed(1)}% used
          </Typography>
          {onRollover && (
            <Tooltip title="Roll over unused budget to next month or reduce next month's budget if overspent">
              <Button
                size="small"
                startIcon={<TrendingFlat />}
                onClick={() => onRollover(category)}
                sx={{ fontSize: '0.7rem', minWidth: 'auto', px: 1 }}
              >
                Rollover
              </Button>
            </Tooltip>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default BudgetCategoryCard;