import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Alert,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
} from '@mui/material';

const HistoricalDebtForm = ({ onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    debtCategory: '',
    debtName: '',
    interestRate: '',
    tenure: '',
    amount: '',
    borrowerName: '',
    receivedTillNow: '',
    notes: '',
  });
  const [error, setError] = useState('');

  const handleChange = (field, value) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      
      // Auto-fill based on debt category
      if (field === 'debtCategory') {
        if (value === 'Friendly') {
          updated.interestRate = '0';
          updated.tenure = 'Extended';
        } else {
          updated.interestRate = '';
          updated.tenure = '';
        }
      }
      
      return updated;
    });
    setError('');
  };

  const validateForm = () => {
    if (!formData.debtCategory || !formData.amount || !formData.borrowerName || !formData.debtName) {
      setError('Please fill in all required fields.');
      return false;
    }
    if (formData.debtCategory === 'Non-friendly' && (!formData.interestRate || !formData.tenure)) {
      setError('Please fill in interest rate and tenure for non-friendly debt.');
      return false;
    }
    if (parseFloat(formData.amount) <= 0) {
      setError('Amount must be greater than 0.');
      return false;
    }
    return true;
  };

  const handleSave = () => {
    if (!validateForm()) return;
    onSave(formData);
  };

  return (
    <Box>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Debt Category *</InputLabel>
        <Select
          value={formData.debtCategory}
          onChange={(e) => handleChange('debtCategory', e.target.value)}
          label="Debt Category *"
        >
          <MenuItem value="Friendly">Friendly</MenuItem>
          <MenuItem value="Non-friendly">Non-friendly</MenuItem>
        </Select>
      </FormControl>
      
      <TextField
        label="Interest Rate (%)"
        type="number"
        value={formData.interestRate}
        onChange={(e) => handleChange('interestRate', e.target.value)}
        InputProps={{ readOnly: formData.debtCategory === 'Friendly' }}
        fullWidth
        sx={{ mb: 2 }}
      />
      <TextField
        label="Tenure"
        value={formData.tenure}
        onChange={(e) => handleChange('tenure', e.target.value)}
        InputProps={{ readOnly: formData.debtCategory === 'Friendly' }}
        fullWidth
        sx={{ mb: 2 }}
      />
      <TextField
        label="Amount *"
        type="number"
        value={formData.amount}
        onChange={(e) => handleChange('amount', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      <TextField
        label="Borrower Name *"
        value={formData.borrowerName}
        onChange={(e) => handleChange('borrowerName', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      <TextField
        label="Debt Name *"
        value={formData.debtName}
        onChange={(e) => handleChange('debtName', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      <TextField
        label="Received Till Now"
        type="number"
        value={formData.receivedTillNow}
        onChange={(e) => handleChange('receivedTillNow', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      
      <TextField
        label="Notes"
        value={formData.notes}
        onChange={(e) => handleChange('notes', e.target.value)}
        fullWidth
        multiline
        rows={3}
        sx={{ mb: 3 }}
      />
      
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
        <Button onClick={onCancel}>Cancel</Button>
        <Button onClick={handleSave} variant="contained">Add Investment</Button>
      </Box>
    </Box>
  );
};

export default HistoricalDebtForm;