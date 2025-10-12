import React, { useState, useEffect } from 'react';
import { Box, TextField, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import { getTransactions } from '../../../../api/transactions';
import { getHistoricalAssets } from '../../../../api/assets';

const InvestmentRedemptionRealEstateForm = ({ onDataChange, accounts, realEstateInvestments }) => {
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [propertyDetails, setPropertyDetails] = useState({});

  useEffect(() => {
    const fetchPropertyDetails = async () => {
      if (selectedProperty) {
        // Check if it's a historical asset first
        const selectedInvestment = realEstateInvestments.find(inv => 
          (typeof inv === 'string' ? inv : inv.name) === selectedProperty
        );
        
        if (selectedInvestment && typeof selectedInvestment === 'object' && selectedInvestment.isHistorical) {
          const asset = selectedInvestment.asset;
          setPropertyDetails({
            address: asset.address || '',
            dimensions: asset.dimensions || ''
          });
          onDataChange('address', asset.address);
          onDataChange('dimensions', asset.dimensions);
        } else {
          // Fetch from transactions
          const transactions = await getTransactions();
          const transactionDetails = transactions.find(
            (t) => t.propertyName === selectedProperty
          );
          if (transactionDetails) {
            setPropertyDetails({
              address: transactionDetails.address || '',
              dimensions: transactionDetails.dimensions || ''
            });
            onDataChange('address', transactionDetails.address);
            onDataChange('dimensions', transactionDetails.dimensions);
          }
        }
      }
    };
    fetchPropertyDetails();
  }, [selectedProperty, onDataChange, realEstateInvestments]);

  const handlePropertyChange = (e) => {
    const selectedInvestment = realEstateInvestments.find(inv => 
      (typeof inv === 'string' ? inv : inv.name) === e.target.value
    );
    setSelectedProperty(e.target.value);
    onDataChange('property', e.target.value);
    if (selectedInvestment && typeof selectedInvestment === 'object' && selectedInvestment.isHistorical) {
      onDataChange('isHistoricalAsset', true);
      onDataChange('historicalAssetId', selectedInvestment.asset.id);
    } else {
      onDataChange('isHistoricalAsset', false);
    }
  };

  return (
    <Box sx={{ mt: 2 }}>
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Property</InputLabel>
        <Select
          onChange={handlePropertyChange}
          label="Property"
        >
          {realEstateInvestments.map((investment, index) => {
            const name = typeof investment === 'string' ? investment : investment.name;
            const isHistorical = typeof investment === 'object' && investment.isHistorical;
            const redeemed = typeof investment === 'object' ? investment.redeemed : false;
            return (
              <MenuItem key={index} value={name}>
                {name} {isHistorical ? '(Historical)' : ''}
              </MenuItem>
            );
          })}
        </Select>
      </FormControl>
      <TextField
        label="Address"
        fullWidth
        sx={{ mb: 2 }}
        value={propertyDetails.address || ''}
        InputProps={{
          readOnly: true,
        }}
      />
      <TextField
        label="Dimensions"
        fullWidth
        sx={{ mb: 2 }}
        value={propertyDetails.dimensions || ''}
        InputProps={{
          readOnly: true,
        }}
      />
      <TextField
        label="Selling Price"
        type="number"
        fullWidth
        sx={{ mb: 2 }}
        onChange={(e) => onDataChange('sellingPrice', e.target.value)}
      />
      <TextField
        label="Payer"
        fullWidth
        sx={{ mb: 2 }}
        onChange={(e) => onDataChange('payer', e.target.value)}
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

export default InvestmentRedemptionRealEstateForm;