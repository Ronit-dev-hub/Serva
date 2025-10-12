import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Alert,
} from '@mui/material';

const HistoricalBusinessForm = ({ onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    businessName: '',
    quantity: '',
    avgBuyPrice: '',
    amount: '',
    originalDate: '',
    notes: '',
  });
  const [error, setError] = useState('');

  const handleChange = (field, value) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      
      // Auto-calculate amount when quantity or avgBuyPrice changes
      if (field === 'quantity' || field === 'avgBuyPrice') {
        const qty = parseFloat(field === 'quantity' ? value : updated.quantity) || 0;
        const price = parseFloat(field === 'avgBuyPrice' ? value : updated.avgBuyPrice) || 0;
        updated.amount = (qty * price).toFixed(2);
      }
      
      return updated;
    });
    setError('');
  };

  const validateForm = () => {
    if (!formData.businessName || !formData.avgBuyPrice || !formData.quantity || !formData.originalDate) {
      setError('Please fill in all required fields.');
      return false;
    }
    if (parseFloat(formData.avgBuyPrice) <= 0 || parseFloat(formData.quantity) <= 0) {
      setError('Price and quantity must be greater than 0.');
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
      
      <TextField
        label="Business Name *"
        value={formData.businessName}
        onChange={(e) => handleChange('businessName', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      
      <TextField
        label="Quantity of Shares *"
        type="number"
        value={formData.quantity}
        onChange={(e) => handleChange('quantity', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      <TextField
        label="Avg. Buy Price per Share *"
        type="number"
        value={formData.avgBuyPrice}
        onChange={(e) => handleChange('avgBuyPrice', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      
      <TextField
        label="Total Amount"
        type="number"
        value={formData.amount}
        InputProps={{ readOnly: true }}
        fullWidth
        sx={{ mb: 2 }}
      />
      
      <TextField
        label="Original Date Taken *"
        type="date"
        value={formData.originalDate}
        onChange={(e) => handleChange('originalDate', e.target.value)}
        InputLabelProps={{ shrink: true }}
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

export default HistoricalBusinessForm;