import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Alert,
} from '@mui/material';

const HistoricalRealEstateForm = ({ onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    propertyName: '',
    address: '',
    value: '',
    dimensions: '',
    originalDate: '',
    sellerName: '',
    notes: '',
  });
  const [error, setError] = useState('');

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  const validateForm = () => {
    if (!formData.propertyName || !formData.address || !formData.value || !formData.originalDate) {
      setError('Please fill in all required fields.');
      return false;
    }
    if (parseFloat(formData.value) <= 0) {
      setError('Value must be greater than 0.');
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
        label="Property Name *"
        value={formData.propertyName}
        onChange={(e) => handleChange('propertyName', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      
      <TextField
        label="Address *"
        value={formData.address}
        onChange={(e) => handleChange('address', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      
      <TextField
        label="Value *"
        type="number"
        value={formData.value}
        onChange={(e) => handleChange('value', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      <TextField
        label="Dimensions"
        value={formData.dimensions}
        onChange={(e) => handleChange('dimensions', e.target.value)}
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
        label="Seller Name"
        value={formData.sellerName}
        onChange={(e) => handleChange('sellerName', e.target.value)}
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

export default HistoricalRealEstateForm;