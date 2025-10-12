import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Box
} from '@mui/material';

const BudgetCategoryModal = ({ open, onClose, onSave, category = null, selectedMonth }) => {
  const [formData, setFormData] = useState({
    name: '',
    budgeted: '',
    notes: ''
  });

  useEffect(() => {
    if (category) {
      const monthlyBudgets = category.monthlyBudgets || {};
      const currentMonthBudget = monthlyBudgets[selectedMonth] || 0;
      setFormData({
        name: category.name || '',
        budgeted: currentMonthBudget.toString(),
        notes: category.notes || ''
      });
    } else {
      setFormData({ name: '', budgeted: '', notes: '' });
    }
  }, [category, open, selectedMonth]);

  const handleChange = (field) => (event) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
  };

  const handleSubmit = () => {
    const categoryData = {
      ...formData,
      budgeted: parseFloat(formData.budgeted) || 0,
      spent: category?.spent || 0,
      id: category?.id || Date.now().toString()
    };
    onSave(categoryData);
    onClose();
  };

  const isValid = formData.name.trim() && formData.budgeted && !isNaN(parseFloat(formData.budgeted));

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        {category ? 'Edit Category' : 'Add New Category'}
      </DialogTitle>
      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
          <TextField
            label="Category Name"
            value={formData.name}
            onChange={handleChange('name')}
            fullWidth
            required
          />
          <TextField
            label="Budgeted Amount"
            type="number"
            value={formData.budgeted}
            onChange={handleChange('budgeted')}
            fullWidth
            required
            inputProps={{ min: 0, step: 0.01 }}
          />
          <TextField
            label="Notes"
            value={formData.notes}
            onChange={handleChange('notes')}
            fullWidth
            multiline
            rows={3}
          />
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={!isValid}>
          {category ? 'Update' : 'Add'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default BudgetCategoryModal;