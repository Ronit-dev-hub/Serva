import React, { useState } from 'react';
import {
  Box,
  Typography,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Button,
  Alert,
} from '@mui/material';
import HistoricalStockForm from './historical-investment/HistoricalStockForm';
import HistoricalBusinessForm from './historical-investment/HistoricalBusinessForm';
import HistoricalRealEstateForm from './historical-investment/HistoricalRealEstateForm';
import HistoricalDebtForm from './historical-investment/HistoricalDebtForm';

const HistoricalInvestmentForm = ({ onSave, onCancel }) => {
  const [investmentCategory, setInvestmentCategory] = useState('');
  const [error, setError] = useState('');

  const handleCategoryChange = (event) => {
    setInvestmentCategory(event.target.value);
    setError('');
  };

  const handleSave = (formData) => {
    const historicalAsset = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 9),
      category: investmentCategory,
      createdAt: new Date().toISOString(),
      ...formData,
    };
    onSave(historicalAsset);
  };

  const renderCategoryForm = () => {
    switch (investmentCategory) {
      case 'Stocks':
        return <HistoricalStockForm onSave={handleSave} onCancel={onCancel} />;
      case 'Business':
        return <HistoricalBusinessForm onSave={handleSave} onCancel={onCancel} />;
      case 'Real Estate':
        return <HistoricalRealEstateForm onSave={handleSave} onCancel={onCancel} />;
      case 'Debt':
        return <HistoricalDebtForm onSave={handleSave} onCancel={onCancel} />;
      default:
        return null;
    }
  };

  return (
    <Box>
      <Typography variant="h6" component="h2" sx={{ mb: 3 }}>
        Add Historical Investment
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <FormControl fullWidth sx={{ mb: 3 }}>
        <InputLabel>Investment Category</InputLabel>
        <Select
          value={investmentCategory}
          onChange={handleCategoryChange}
          label="Investment Category"
        >
          <MenuItem value="Stocks">Stocks</MenuItem>
          <MenuItem value="Business">Business</MenuItem>
          <MenuItem value="Real Estate">Real Estate</MenuItem>
          <MenuItem value="Debt">Debt</MenuItem>
        </Select>
      </FormControl>

      {investmentCategory && renderCategoryForm()}

      {!investmentCategory && (
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
          <Button onClick={onCancel}>Cancel</Button>
        </Box>
      )}
    </Box>
  );
};

export default HistoricalInvestmentForm;