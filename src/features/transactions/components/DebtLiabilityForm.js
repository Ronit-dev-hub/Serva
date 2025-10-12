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
} from '@mui/material';
import { addTransaction } from '../../../api/transactions';
import { updateAccountBalance } from '../../../api/accounts';

const DebtLiabilityForm = ({ accounts, onAddTransaction, onClose, transactionDate }) => {
  const [debtCategory, setDebtCategory] = useState('');
  const [debtName, setDebtName] = useState('');
  const [formData, setFormData] = useState({
    interest: '0',
    tenure: 'Extended',
    amount: '',
    lender: '',
    depositTo: '',
    notes: '',
    emiType: false,
    emi: '',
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
    
    // Validation
    if (!debtCategory || !debtName || !formData.amount || !formData.lender || !formData.depositTo) {
      return;
    }
    
    if (debtCategory === 'Non-friendly' && (!formData.interest || !formData.tenure)) {
      return;
    }
    
    if (debtCategory === 'Non-friendly' && formData.emiType && !formData.emi) {
      return;
    }
    
    try {
      // Update account balance first
      const depositAccount = accounts.find(acc => acc.id === formData.depositTo);
      if (depositAccount) {
        const newBalance = parseFloat(depositAccount.balance || 0) + parseFloat(formData.amount);
        await updateAccountBalance(formData.depositTo, newBalance);
      }
      
      const transactionPayload = {
        type: 'Income',
        causeClass: 'Debt',
        debtCategory,
        debtName,
        amount: parseFloat(formData.amount),
        date: transactionDate,
        sourceAccount: formData.depositTo,
        payer: formData.lender,
        notes: formData.notes,
        interest: debtCategory === 'Friendly' ? '0' : formData.interest,
        tenure: debtCategory === 'Friendly' ? 'Extended' : formData.tenure,
      };

      if (debtCategory === 'Non-friendly') {
        transactionPayload.emiType = formData.emiType;
        if (formData.emiType) {
          transactionPayload.emi = formData.emi;
          transactionPayload.interestType = 'compound';
        } else {
          transactionPayload.interestType = 'simple';
        }
      }

      await addTransaction(transactionPayload);

      if (onAddTransaction) {
        onAddTransaction(transactionPayload);
      }
      
      if (onClose) {
        onClose(true);
      }
    } catch (error) {
      console.error('Error adding debt transaction:', error);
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

        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel>Deposit to</InputLabel>
          <Select
            value={formData.depositTo}
            onChange={(e) => handleInputChange('depositTo', e.target.value)}
            label="Deposit to"
            required
          >
            <MenuItem value=""><em>Select Account</em></MenuItem>
            {accounts.map(account => (
              <MenuItem key={account.id} value={account.id}>
                {account.name} ({account.type})
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <Button
          type="submit"
          variant="contained"
          color="primary"
          fullWidth
        >
          Add Transaction
        </Button>
      </Box>
    );
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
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

export default DebtLiabilityForm;