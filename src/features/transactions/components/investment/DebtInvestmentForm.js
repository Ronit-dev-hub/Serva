import React, { useState } from 'react';
import {
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Button,
  Alert,
} from '@mui/material';

const DebtInvestmentForm = ({ accounts, onSave, transactionDate, onCancel }) => {
  const [debtCategory, setDebtCategory] = useState('');
  const [debtData, setDebtData] = useState({});
  const [error, setError] = useState('');

  const handleDebtCategoryChange = (event) => {
    setDebtCategory(event.target.value);
    setDebtData({});
  };

  const handleDebtDataChange = (field, value) => {
    setDebtData((prev) => ({ ...prev, [field]: value }));
  };

  const renderDebtCategoryOptions = () => [
    <MenuItem key="friendly" value="Friendly">
      Friendly
    </MenuItem>,
    <MenuItem key="non-friendly" value="Non-friendly">
      Non-friendly
    </MenuItem>,
  ];

  const renderFriendlyDebtForm = () => (
    <Box sx={{ mt: 2 }}>
      <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} sx={{ mb: 2 }}>
        <TextField label="Interest" value="0%" InputProps={{ readOnly: true }} fullWidth />
        <TextField label="Tenure" value="Extended" InputProps={{ readOnly: true }} fullWidth />
      </Box>
      <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} sx={{ mb: 2 }}>
        <TextField
          label="Amount"
          type="number"
          value={debtData.amount || ''}
          onChange={(e) => handleDebtDataChange('amount', e.target.value)}
          fullWidth
        />
        <TextField
          label="Payee (Borrower)"
          value={debtData.payee || ''}
          onChange={(e) => handleDebtDataChange('payee', e.target.value)}
          fullWidth
        />
      </Box>
      <TextField
         label="Debt Name"
         value={debtData.debtName || ''}
         onChange={(e) => handleDebtDataChange('debtName', e.target.value)}
         fullWidth
         sx={{ mb: 2 }}
       />
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Source Account</InputLabel>
        <Select
          value={debtData.sourceAccount || ''}
          onChange={(e) => handleDebtDataChange('sourceAccount', e.target.value)}
          label="Source Account"
        >
          <MenuItem value=""><em>Select Account</em></MenuItem>
          {accounts.map((account) => (
            <MenuItem key={account.id} value={account.id}>
              {account.name} ({account.type})
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField
        label="Notes"
        value={debtData.notes || ''}
        onChange={(e) => handleDebtDataChange('notes', e.target.value)}
        fullWidth
        multiline
        rows={3}
        sx={{ mb: 2 }}
      />
    </Box>
  );

  const renderNonFriendlyDebtForm = () => (
    <Box sx={{ mt: 2 }}>
      <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} sx={{ mb: 2 }}>
        <TextField
          label="Interest (%)"
          type="number"
          value={debtData.interest || ''}
          onChange={(e) => handleDebtDataChange('interest', e.target.value)}
          fullWidth
        />
        <TextField
          label="Tenure (years)"
          type="number"
          value={debtData.tenure || ''}
          onChange={(e) => handleDebtDataChange('tenure', e.target.value)}
          fullWidth
        />
      </Box>
      <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} sx={{ mb: 2 }}>
        <TextField
          label="Amount"
          type="number"
          value={debtData.amount || ''}
          onChange={(e) => handleDebtDataChange('amount', e.target.value)}
          fullWidth
        />
        <TextField
          label="Payee (Borrower)"
          value={debtData.payee || ''}
          onChange={(e) => handleDebtDataChange('payee', e.target.value)}
          fullWidth
        />
      </Box>
      <TextField
         label="Debt Name"
         value={debtData.debtName || ''}
         onChange={(e) => handleDebtDataChange('debtName', e.target.value)}
         fullWidth
         sx={{ mb: 2 }}
       />
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Source Account</InputLabel>
        <Select
          value={debtData.sourceAccount || ''}
          onChange={(e) => handleDebtDataChange('sourceAccount', e.target.value)}
          label="Source Account"
        >
          <MenuItem value=""><em>Select Account</em></MenuItem>
          {accounts.map((account) => (
            <MenuItem key={account.id} value={account.id}>
              {account.name} ({account.type})
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField
        label="Notes"
        value={debtData.notes || ''}
        onChange={(e) => handleDebtDataChange('notes', e.target.value)}
        fullWidth
        multiline
        rows={3}
        sx={{ mb: 2 }}
      />
    </Box>
  );

  const renderDebtForm = () => {
    switch (debtCategory) {
      case 'Friendly':
        return renderFriendlyDebtForm();
      case 'Non-friendly':
        return renderNonFriendlyDebtForm();
      default:
        return null;
    }
  };

  const validateForm = () => {
    if (!debtCategory) {
      setError('Please select a debt category.');
      return false;
    }
    if (!debtData.amount || !debtData.payee || !debtData.sourceAccount || !debtData.debtName) {
      setError('Please fill in all required fields.');
      return false;
    }
    if (debtCategory === 'Non-friendly') {
      if (!debtData.interest || !debtData.tenure) {
        setError('Please fill in all required fields.');
        return false;
      }
    }
    return true;
  };

  const handleSave = () => {
    if (!validateForm()) {
      return;
    }
    const payload = {
      ...debtData,
      debtCategory,
      date: transactionDate,
    };
    onSave(payload);
  };

  return (
    <Box>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <FormControl fullWidth variant="outlined" sx={{ mt: 2 }}>
        <InputLabel>Debt Category</InputLabel>
        <Select
          value={debtCategory}
          onChange={handleDebtCategoryChange}
          label="Debt Category"
        >
          {renderDebtCategoryOptions()}
        </Select>
      </FormControl>

      {debtCategory && renderDebtForm()}

      {debtCategory && (
        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
          <Button onClick={onCancel} sx={{ mr: 1 }}>
            Cancel
          </Button>
          <Button onClick={handleSave} variant="contained" color="primary">
            Save Transaction
          </Button>
        </Box>
      )}
    </Box>
  );
};

export default DebtInvestmentForm;