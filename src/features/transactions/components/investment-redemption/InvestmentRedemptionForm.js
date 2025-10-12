import React, { useState } from 'react';
import {
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
} from '@mui/material';
import InvestmentRedemptionBusinessForm from './InvestmentRedemptionBusinessForm';
import InvestmentRedemptionStockForm from './InvestmentRedemptionStockForm';
import InvestmentRedemptionRealEstateForm from './InvestmentRedemptionRealEstateForm';
import InvestmentRedemptionDebtForm from './InvestmentRedemptionDebtForm';

const InvestmentRedemptionForm = ({ onDataChange, accounts, investments }) => {
  const [investmentCategory, setInvestmentCategory] = useState('');

  const handleCategoryChange = (e) => {
    const category = e.target.value;
    setInvestmentCategory(category);
    onDataChange('investmentCategory', category);
  };

  const renderInvestmentForm = () => {
    if (!investments) {
      return null;
    }

    switch (investmentCategory) {
      case 'Business':
        return (
          <InvestmentRedemptionBusinessForm
            onDataChange={onDataChange}
            accounts={accounts}
            businessInvestments={investments.businesses.map(b => ({ name: b.businessName, quantity: b.quantity }))}
          />
        );
      case 'Stocks':
        return (
          <InvestmentRedemptionStockForm
            onDataChange={onDataChange}
            accounts={accounts}
            stockInvestments={investments.stocks.map(s => ({ name: s.stockName, isHistorical: s.isHistorical, quantity: s.quantity }))}
          />
        );
      case 'Real Estate':
        return (
          <InvestmentRedemptionRealEstateForm
            onDataChange={onDataChange}
            accounts={accounts}
            realEstateInvestments={investments.realEstate}
          />
        );
      case 'Debt':
        return (
          <InvestmentRedemptionDebtForm
            onDataChange={onDataChange}
            accounts={accounts}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Box>
      <FormControl fullWidth sx={{ mt: 2 }}>
        <InputLabel>Investment Category</InputLabel>
        <Select
          value={investmentCategory}
          onChange={handleCategoryChange}
          label="Investment Category"
        >
          <MenuItem value="Business">Business</MenuItem>
          <MenuItem value="Stocks">Stocks</MenuItem>
          <MenuItem value="Real Estate">Real Estate</MenuItem>
          <MenuItem value="Debt">Debt</MenuItem>
        </Select>
      </FormControl>
      {renderInvestmentForm()}
    </Box>
  );
};

export default InvestmentRedemptionForm;