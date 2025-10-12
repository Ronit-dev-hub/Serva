import React, { useState, useEffect } from 'react';
import { Box, TextField, FormControl, InputLabel, Select, MenuItem } from '@mui/material';

const InvestmentRedemptionStockForm = ({ onDataChange, accounts, stockInvestments }) => {
  const [quantity, setQuantity] = useState('');
  const [avgSellPrice, setAvgSellPrice] = useState('');
  const [amount, setAmount] = useState('');

  useEffect(() => {
    if (quantity && avgSellPrice) {
      const calculatedAmount = parseFloat(quantity) * parseFloat(avgSellPrice);
      setAmount(calculatedAmount.toFixed(2));
      onDataChange('amount', calculatedAmount.toFixed(2));
    }
  }, [quantity, avgSellPrice, onDataChange]);

  const handleQuantityChange = (e) => {
    setQuantity(e.target.value);
    onDataChange('quantity', e.target.value);
  };

  const handleAvgSellPriceChange = (e) => {
    setAvgSellPrice(e.target.value);
    onDataChange('avgSellPrice', e.target.value);
  };

  return (
    <Box sx={{ mt: 2 }}>
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Stock Name</InputLabel>
        <Select
          onChange={(e) => {
            const selectedInvestment = stockInvestments.find(inv => 
              (typeof inv === 'string' ? inv : inv.name) === e.target.value
            );
            onDataChange('stockName', e.target.value);
            if (selectedInvestment && typeof selectedInvestment === 'object' && selectedInvestment.isHistorical) {
              onDataChange('isHistoricalAsset', true);
              onDataChange('historicalAssetId', selectedInvestment.asset.id);
            } else {
              onDataChange('isHistoricalAsset', false);
            }
          }}
          label="Stock Name"
        >
          {stockInvestments.map((investment, index) => {
            const name = typeof investment === 'string' ? investment : investment.name;
            const isHistorical = typeof investment === 'object' && investment.isHistorical;
            const quantity = typeof investment === 'object' ? investment.quantity : 0;
            return (
              <MenuItem key={index} value={name}>
                {name} {isHistorical ? '(Historical)' : ''}
              </MenuItem>
            );
          })}
        </Select>
      </FormControl>
      <TextField
        label="Quantity"
        type="number"
        fullWidth
        sx={{ mb: 2 }}
        onChange={handleQuantityChange}
      />
      <TextField
        label="Avg. Sell Price"
        type="number"
        fullWidth
        sx={{ mb: 2 }}
        onChange={handleAvgSellPriceChange}
      />
      <TextField
        label="Amount"
        type="number"
        fullWidth
        sx={{ mb: 2 }}
        value={amount}
        InputProps={{
          readOnly: true,
        }}
      />
      <TextField
        label="Payor"
        fullWidth
        sx={{ mb: 2 }}
        value="Market"
        InputProps={{
          readOnly: true,
        }}
        onChange={(e) => onDataChange('payor', e.target.value)}
      />
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Deposit To</InputLabel>
        <Select
          onChange={(e) => onDataChange('depositTo', e.target.value)}
          label="Deposit To"
        >
          {accounts.map((account) => (
            <MenuItem key={account.id} value={account.id}>
              {account.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField
        label="Notes"
        multiline
        rows={3}
        fullWidth
        onChange={(e) => onDataChange('notes', e.target.value)}
      />
    </Box>
  );
};

export default InvestmentRedemptionStockForm;