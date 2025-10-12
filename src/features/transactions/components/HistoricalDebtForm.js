import React, { useState } from 'react';
import {
  Box,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Button,
  Checkbox,
  Alert,
} from '@mui/material';
import { addHistoricalAsset } from '../../../api/assets';

const HistoricalDebtForm = ({ onAddDebt, onClose }) => {
  const [debtCategory, setDebtCategory] = useState('');
  const [debtName, setDebtName] = useState('');
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    interest: '0',
    tenure: 'Extended',
    amount: '',
    lender: '',
    notes: '',
    emiType: false,
    emi: '',
    originalDate: '',
    paidTillNow: '',
  });

  const handleDebtCategoryChange = (event) => {
    const category = event.target.value;
    setDebtCategory(category);
    
    if (category === 'Friendly') {
      setFormData(prev => ({
        ...prev,
        interest: '0',
        tenure: 'Extended',
        emiType: false,
        emi: '',
      }));
    } else if (category === 'Non-friendly') {
      setFormData(prev => ({
        ...prev,
        interest: '',
        tenure: '',
      }));
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    // Validation
    if (!debtCategory || !debtName || !formData.amount || !formData.lender || !formData.originalDate) {
      setError('Please fill in all required fields.');
      return;
    }
    
    if (formData.paidTillNow && parseFloat(formData.paidTillNow) > parseFloat(formData.amount)) {
      setError('Paid till now cannot exceed the total debt amount.');
      return;
    }
    
    if (debtCategory === 'Non-friendly' && (!formData.interest || !formData.tenure)) {
      setError('Please fill in interest and tenure for non-friendly debt.');
      return;
    }
    
    if (debtCategory === 'Non-friendly' && formData.emiType && !formData.emi) {
      setError('Please fill in EMI amount.');
      return;
    }
    
    try {
      console.log('Adding historical debt:', { debtCategory, debtName, formData });
      
      const historicalDebt = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2, 9),
        type: 'debt',
        debtCategory,
        debtName,
        amount: parseFloat(formData.amount),
        originalDate: formData.originalDate,
        lender: formData.lender,
        notes: formData.notes,
        interest: debtCategory === 'Friendly' ? '0' : formData.interest,
        tenure: debtCategory === 'Friendly' ? 'Extended' : formData.tenure,
        emiType: debtCategory === 'Non-friendly' ? formData.emiType : false,
        emi: formData.emiType ? formData.emi : '',
        interestType: formData.emiType ? 'compound' : 'simple',
        paidTillNow: parseFloat(formData.paidTillNow || 0),
        status: 'active'
      };

      console.log('Historical debt object:', historicalDebt);
      await addHistoricalAsset(historicalDebt);
      console.log('Historical debt added successfully');

      if (onAddDebt) {
        onAddDebt(historicalDebt);
      }
      
      if (onClose) {
        onClose(true);
      }
    } catch (error) {
      console.error('Error adding historical debt:', error);
      setError('Failed to add historical debt. Please try again.');
    }
  };

  const renderFormFields = () => {
    if (!debtCategory) return null;

    return (
      <Box sx={{ mt: 2 }}>
        <TextField
          label="Debt Name"
          value={debtName}
          onChange={(e) => setDebtName(e.target.value)}
          fullWidth
          sx={{ mb: 2 }}
          required
        />
        
        <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} sx={{ mb: 2 }}>
          <TextField
            label="Interest (%)"
            value={formData.interest}
            onChange={(e) => handleInputChange('interest', e.target.value)}
            InputProps={{ readOnly: debtCategory === 'Friendly' }}
            fullWidth
            required={debtCategory === 'Non-friendly'}
          />
          <TextField
            label="Tenure"
            value={formData.tenure}
            onChange={(e) => handleInputChange('tenure', e.target.value)}
            InputProps={{ readOnly: debtCategory === 'Friendly' }}
            fullWidth
            required={debtCategory === 'Non-friendly'}
          />
        </Box>

        <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} sx={{ mb: 2 }}>
          <TextField
            label="Amount"
            type="number"
            value={formData.amount}
            onChange={(e) => handleInputChange('amount', e.target.value)}
            fullWidth
            required
          />
          <TextField
            label="Lender"
            value={formData.lender}
            onChange={(e) => handleInputChange('lender', e.target.value)}
            fullWidth
            required
          />
        </Box>

        <TextField
          label="Paid Till Now"
          type="number"
          value={formData.paidTillNow}
          onChange={(e) => handleInputChange('paidTillNow', e.target.value)}
          fullWidth
          sx={{ mb: 2 }}
          helperText="Amount already repaid before adding to this application"
        />

        <TextField
          label="Original Date Taken"
          type="date"
          value={formData.originalDate}
          onChange={(e) => handleInputChange('originalDate', e.target.value)}
          fullWidth
          sx={{ mb: 2 }}
          InputLabelProps={{ shrink: true }}
          required
        />

        {debtCategory === 'Non-friendly' && (
          <Box sx={{ mb: 2 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.emiType}
                  onChange={(e) => handleInputChange('emiType', e.target.checked)}
                />
              }
              label="EMI Type Debt"
            />
            {formData.emiType && (
              <TextField
                label="EMI Amount"
                type="number"
                value={formData.emi}
                onChange={(e) => handleInputChange('emi', e.target.value)}
                fullWidth
                sx={{ mt: 1 }}
                required
              />
            )}
          </Box>
        )}

        <TextField
          label="Notes"
          value={formData.notes}
          onChange={(e) => handleInputChange('notes', e.target.value)}
          fullWidth
          multiline
          rows={3}
          sx={{ mb: 2 }}
        />

        <Button
          type="submit"
          variant="contained"
          color="primary"
          fullWidth
        >
          Add Historical Debt
        </Button>
      </Box>
    );
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      
      <FormControl fullWidth sx={{ mt: 2 }}>
        <InputLabel>Debt Category</InputLabel>
        <Select
          value={debtCategory}
          onChange={handleDebtCategoryChange}
          label="Debt Category"
          required
        >
          <MenuItem value="Friendly">Friendly</MenuItem>
          <MenuItem value="Non-friendly">Non-friendly</MenuItem>
        </Select>
      </FormControl>

      {renderFormFields()}
    </Box>
  );
};

export default HistoricalDebtForm;