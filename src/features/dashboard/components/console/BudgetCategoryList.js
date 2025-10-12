import React from 'react';
import { Box, Typography, Grid, IconButton } from '@mui/material';
import { Add } from '@mui/icons-material';
import BudgetCategoryCard from './BudgetCategoryCard';

const BudgetCategoryList = ({ categories, onAddCategory, onEditCategory, onDeleteCategory, onRolloverCategory, selectedMonth }) => {
  return (
    <Box>
      <Typography variant="h6" sx={{ mb: 2 }}>Goods&Services Expenses</Typography>
      <Grid container spacing={2}>
        {categories.map((category) => (
          <Grid item xs={12} sm={6} md={4} key={category.id}>
            <BudgetCategoryCard
              category={category}
              onEdit={onEditCategory}
              onDelete={onDeleteCategory}
              onRollover={onRolloverCategory}
              selectedMonth={selectedMonth}
            />
          </Grid>
        ))}
        <Grid item xs={12} sm={6} md={4}>
          <Box sx={{ 
            background: '#ffffff',
            border: '2px dashed #000',
            minHeight: 160,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            '&:hover': { backgroundColor: '#f5f5f5' }
          }}
          onClick={onAddCategory}
          >
            <IconButton size="large">
              <Add fontSize="large" />
            </IconButton>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
};

export default BudgetCategoryList;