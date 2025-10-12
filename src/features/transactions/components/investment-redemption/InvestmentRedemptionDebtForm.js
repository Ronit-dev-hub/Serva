import React, { useState, useEffect } from 'react';
import {
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Button,
  Typography,
} from '@mui/material';
import { getTransactions } from '../../../../api/transactions';
import { getHistoricalAssets } from '../../../../api/assets';

const InvestmentRedemptionDebtForm = ({ onDataChange, accounts }) => {
  const [selectedDebt, setSelectedDebt] = useState('');
  const [allDebts, setAllDebts] = useState([]);
  const [formData, setFormData] = useState({
    amount: '',
    payer: '',
    depositAccount: '',
    notes: '',
  });

  useEffect(() => {
    const fetchDebts = async () => {
      try {
        const transactions = await getTransactions();
        const historicalAssets = await getHistoricalAssets();

        const debtMap = {};

        // Process historical assets first
        if (historicalAssets) {
          historicalAssets
            .filter(asset => asset.category === 'Debt')
            .forEach(asset => {
              debtMap[asset.id] = {
                ...asset,
                isHistorical: true,
                debtId: asset.id,
                paidTillNow: 0,
              };
            });
        }

        // Process transaction-based debts and redemptions
        if (transactions) {
          transactions.forEach(t => {
            if (t.causeClass === 'Investment' && t.investmentCategory === 'Debt') {
              debtMap[t.id] = {
                ...t,
                isHistorical: false,
                debtId: t.id,
                paidTillNow: parseFloat(t.paidTillNow) || 0,
              };
            } else if (t.causeClass === 'Investment Redemption' && t.investmentCategory === 'Debt' && t.debtIdentifier) {
              if (debtMap[t.debtIdentifier]) {
                debtMap[t.debtIdentifier].paidTillNow += parseFloat(t.amount || 0);
              }
            }
          });
        }

        const activeDebts = Object.values(debtMap).filter(d => {
          const totalAmount = parseFloat(d.amount) || 0;
          const paidAmount = d.paidTillNow || 0;
          return totalAmount > paidAmount;
        });

        setAllDebts(activeDebts);
      } catch (error) {
        console.error('Error fetching debts:', error);
      }
    };

    fetchDebts();
  }, []);

  const handleDebtSelection = (debtId) => {
    setSelectedDebt(debtId);
    const debt = allDebts.find(d => d.debtId === debtId);
    
    if (debt) {
      const payerName = debt.isHistorical ? debt.borrowerName : debt.payee;
      const updatedFormData = {
        ...formData,
        payer: payerName,
      };
      setFormData(updatedFormData);
      
      // Pass data to parent
      onDataChange('debtIdentifier', debtId);
      onDataChange('payer', payerName);
      onDataChange('depositTo', formData.depositAccount);
    }
  };

  const handleFieldChange = (field, value) => {
    const updatedFormData = { ...formData, [field]: value };
    setFormData(updatedFormData);
    onDataChange(field, value);
    if (field === 'depositAccount') {
      onDataChange('depositTo', value);
    }
  };
  const friendlyDebts = allDebts.filter(debt => debt.debtCategory === 'Friendly');
  const nonFriendlyDebts = allDebts.filter(debt => debt.debtCategory === 'Non-friendly');

  return (
    <Box sx={{ mt: 2 }}>
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Select Debt</InputLabel>
        <Select
          value={selectedDebt}
          onChange={(e) => handleDebtSelection(e.target.value)}
          label="Select Debt"
        >
          {friendlyDebts.length > 0 && [
            <MenuItem key="friendly-header" disabled>
              <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                Friendly Debts
              </Typography>
            </MenuItem>,
            ...friendlyDebts.map((debt) => {
              const remainingAmount = (parseFloat(debt.amount) || 0) - (parseFloat(debt.paidTillNow) || 0);
              return (
                <MenuItem key={`friendly-${debt.debtId}`} value={debt.debtId}>
                  {debt.debtName} (₹{remainingAmount.toLocaleString('en-IN')})
                </MenuItem>
              );
            })
          ]}
          
          {nonFriendlyDebts.length > 0 && [
            <MenuItem key="non-friendly-header" disabled>
              <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                Non-Friendly Debts
              </Typography>
            </MenuItem>,
            ...nonFriendlyDebts.map((debt) => {
              const remainingAmount = (parseFloat(debt.amount) || 0) - (parseFloat(debt.paidTillNow) || 0);
              return (
                <MenuItem key={`non-friendly-${debt.debtId}`} value={debt.debtId}>
                  {debt.debtName} (₹{remainingAmount.toLocaleString('en-IN')})
                </MenuItem>
              );
            })
          ]}
        </Select>
      </FormControl>

      {selectedDebt && (
        <Box>
          <TextField
            label="Amount"
            type="number"
            value={formData.amount}
            onChange={(e) => handleFieldChange('amount', e.target.value)}
            fullWidth
            sx={{ mb: 2 }}
            helperText="Amount paid back by the borrower"
          />

          <TextField
            label="Payer"
            value={formData.payer}
            InputProps={{ readOnly: true }}
            fullWidth
            sx={{ mb: 2 }}
            helperText="Auto-filled from debt investment"
          />

          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel>Deposit Account</InputLabel>
            <Select
              value={formData.depositAccount}
              onChange={(e) => handleFieldChange('depositAccount', e.target.value)}
              label="Deposit Account"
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
            onChange={(e) => handleFieldChange('notes', e.target.value)}
            fullWidth
            multiline
            rows={3}
            sx={{ mb: 2 }}
          />
        </Box>
      )}
    </Box>
  );
};

export default InvestmentRedemptionDebtForm;