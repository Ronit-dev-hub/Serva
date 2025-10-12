import React, { useState, useEffect } from 'react';
import { Modal, Box, Typography, TextField, Button } from '@mui/material';

const style = {
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 400,
  bgcolor: 'background.paper',
  border: '2px solid #000',
  boxShadow: 24,
  p: 4,
};

const CategoryModal = ({ open, onClose, onSave, category }) => {
  const [name, setName] = useState('');
  const [budgeted, setBudgeted] = useState('');

  useEffect(() => {
    if (category) {
      setName(category.name);
      setBudgeted(category.budgeted);
    } else {
      setName('');
      setBudgeted('');
    }
  }, [category, open]);

  const handleSave = () => {
    onSave({ ...category, name, budgeted: parseFloat(budgeted) || 0 });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose}>
      <Box sx={style}>
        <Typography variant="h6" component="h2">
          {category ? 'Edit Category' : 'Add Category'}
        </Typography>
        <TextField
          label="Category Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          fullWidth
          margin="normal"
          disabled={!!category}
        />
        <TextField
          label="Budgeted Amount"
          value={budgeted}
          onChange={(e) => setBudgeted(e.target.value)}
          fullWidth
          margin="normal"
          type="number"
        />
        <Button onClick={handleSave} variant="contained">
          Save
        </Button>
      </Box>
    </Modal>
  );
};

export default CategoryModal;