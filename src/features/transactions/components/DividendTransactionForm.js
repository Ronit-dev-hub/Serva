import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Button,
  Alert,
} from '@mui/material';
import { getHistoricalAssets } from '../../../api/assets';
import { getTransactions } from '../../../api/transactions';

const DividendTransactionForm = ({ accounts, onSave, onCancel, transactionDate }) => {
  const [formData, setFormData] = useState({
    investmentCategory: '',
    investmentName: '',
    amount: '',
    sourceAccount: '',
    notes: '',
  });
  const [historicalAssets, setHistoricalAssets] = useState([]);
  const [transactionInvestments, setTransactionInvestments] = useState([]);
  const [availableInvestments, setAvailableInvestments] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [assets, transactions] = await Promise.all([
          getHistoricalAssets(),
          getTransactions()
        ]);
        setHistoricalAssets(assets || []);
        
        const investmentHoldings = transactions.reduce((acc, t) => {
          if (t.causeClass === 'Investment' && (t.investmentCategory === 'Stocks' || t.investmentCategory === 'Business')) {
            const assetName = t.investmentCategory === 'Stocks' ? t.stockName : t.businessName;
            if (!acc[assetName]) {
              acc[assetName] = { quantity: 0, type: t.investmentCategory };
            }
            acc[assetName].quantity += parseFloat(t.quantity || 0);
          } else if (t.causeClass === 'Investment Redemption' && (t.investmentCategory === 'Stocks' || t.investmentCategory === 'Business')) {
            const assetName = t.investmentCategory === 'Stocks' ? t.stockName : t.businessName;
            if (acc[assetName]) {
              acc[assetName].quantity -= parseFloat(t.quantity || 0);
            }
          }
          return acc;
        }, {});
        
        const transactionBased = [];
        for (const assetName in investmentHoldings) {
          // Show ALL investments, including redeemed ones (quantity = 0)
          transactionBased.push({
            name: assetName,
            category: investmentHoldings[assetName].type,
            quantity: investmentHoldings[assetName].quantity,
            stockName: investmentHoldings[assetName].type === 'Stocks' ? assetName : undefined,
            businessName: investmentHoldings[assetName].type === 'Business' ? assetName : undefined
          });
        }
        setTransactionInvestments(transactionBased);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (formData.investmentCategory) {
      const historicalFiltered = historicalAssets.filter(asset => 
        asset.category === formData.investmentCategory && 
        (asset.category === 'Stocks' || asset.category === 'Business')
      ).map(asset => ({ ...asset, isHistorical: true }));
      
      const transactionFiltered = transactionInvestments.filter(asset => 
        asset.category === formData.investmentCategory
      );
      
      // Merge and remove duplicates, prioritizing transaction-based data
      const merged = [...transactionFiltered];
      historicalFiltered.forEach(historical => {
        const assetName = historical.stockName || historical.businessName;
        const exists = merged.some(t => 
          (t.stockName || t.businessName) === assetName
        );
        if (!exists) {
          merged.push(historical);
        }
      });
      
      setAvailableInvestments(merged);
    } else {
      setAvailableInvestments([]);
    }
  }, [formData.investmentCategory, historicalAssets, transactionInvestments]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  const validateForm = () => {
    if (!formData.investmentCategory || !formData.investmentName || !formData.amount || !formData.sourceAccount) {
      setError('Please fill in all required fields.');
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
    
    const selectedAsset = availableInvestments.find(asset => 
      (asset.stockName || asset.businessName) === formData.investmentName
    );

    const dividendData = {
      type: 'Income',
      causeClass: 'Dividend',
      investmentCategory: formData.investmentCategory,
      amount: parseFloat(formData.amount),
      sourceAccount: formData.sourceAccount,
      date: transactionDate,
      notes: formData.notes,
      historicalAssetId: selectedAsset?.id,
    };

    if (formData.investmentCategory === 'Stocks') {
      dividendData.stockName = formData.investmentName;
    } else if (formData.investmentCategory === 'Business') {
      dividendData.businessName = formData.investmentName;
    }

    onSave(dividendData);
  };

  const getInvestmentName = (asset) => {
    if (asset.category === 'Stocks') return asset.stockName || asset.name;
    if (asset.category === 'Business') return asset.businessName || asset.name;
    return 'Unknown';
  };

  return (
    <Box sx={{ width: 500, bgcolor: 'background.paper', p: 4 }}>
      <Typography variant="h6" component="h2" sx={{ mb: 3 }}>
        Add Dividend Transaction
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Investment Category *</InputLabel>
        <Select
          value={formData.investmentCategory}
          onChange={(e) => handleChange('investmentCategory', e.target.value)}
          label="Investment Category *"
        >
          <MenuItem value="Stocks">Stocks</MenuItem>
          <MenuItem value="Business">Business</MenuItem>
        </Select>
      </FormControl>

      {formData.investmentCategory && (
        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel>Investment *</InputLabel>
          <Select
            value={formData.investmentName}
            onChange={(e) => handleChange('investmentName', e.target.value)}
            label="Investment *"
          >
            {availableInvestments.map((asset, index) => (
              <MenuItem key={asset.id || index} value={getInvestmentName(asset)}>
                {getInvestmentName(asset)} {asset.isHistorical ? '(Historical)' : ''}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}

      <TextField
        label="Dividend Amount *"
        type="number"
        value={formData.amount}
        onChange={(e) => handleChange('amount', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />

      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Deposit To *</InputLabel>
        <Select
          value={formData.sourceAccount}
          onChange={(e) => handleChange('sourceAccount', e.target.value)}
          label="Deposit To *"
        >
          {accounts.map((account) => (
            <MenuItem key={account.id} value={account.id}>
              {account.name} ({account.type})
            </MenuItem>
          ))}
        </Select>
      </FormControl>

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
        <Button onClick={handleSave} variant="contained">Add Dividend</Button>
      </Box>
    </Box>
  );
};

export default DividendTransactionForm;