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
  Alert,
} from '@mui/material';
import { addTransaction, getTransactions } from '../../../api/transactions';
import { updateAccountBalance } from '../../../api/accounts';
import { getHistoricalAssets } from '../../../api/assets';

const DebtRepaymentForm = ({ accounts, onAddTransaction, onClose, transactionDate }) => {
  const [selectedDebt, setSelectedDebt] = useState('');
  const [debts, setDebts] = useState([]);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    amount: '',
    payee: '',
    sourceAccount: '',
    notes: '',
  });

  useEffect(() => {
    fetchDebts();
  }, []);

  const fetchDebts = async () => {
    try {
      const [transactions, historicalAssets] = await Promise.all([
        getTransactions(),
        getHistoricalAssets().catch(() => [])
      ]);

      const debtLiabilities = transactions.filter(t => t.causeClass === 'Debt');
      const debtRepayments = transactions.filter(t => 
        t.causeClass === 'Debt Repayment' && t.type === 'Expense'
      );
      const historicalDebts = (historicalAssets || []).filter(asset => 
        asset.type === 'debt' && asset.status === 'active'
      );

      const debtMap = new Map();

      // Process transaction-based debts
      debtLiabilities.forEach(transaction => {
        const debtKey = transaction.debtName || `${transaction.payer || transaction.payee}_${transaction.debtCategory}`;
        
        if (!debtMap.has(debtKey)) {
          debtMap.set(debtKey, {
            id: debtKey,
            name: transaction.debtName || transaction.payer || transaction.payee,
            category: transaction.debtCategory,
            emiType: transaction.emiType || false,
            totalBorrowed: 0,
            totalRepaid: 0,
            emi: parseFloat(transaction.emi || 0),
            lender: transaction.payer || transaction.payee,
            tenure: transaction.tenure || 'Extended',
            originalDate: transaction.date,
            interest: transaction.interest || '0',
            isHistorical: false
          });
        }

        const debt = debtMap.get(debtKey);
        if (transaction.type === 'Income') {
          debt.totalBorrowed += parseFloat(transaction.amount || 0);
        } else if (transaction.type === 'Expense') {
          debt.totalRepaid += parseFloat(transaction.amount || 0);
        }
      });

      // Process historical debts
      historicalDebts.forEach(debt => {
        const debtKey = debt.debtName;
        
        debtMap.set(debtKey, {
          id: debtKey,
          name: debt.debtName,
          category: debt.debtCategory,
          emiType: debt.emiType || false,
          totalBorrowed: parseFloat(debt.amount || 0),
          totalRepaid: parseFloat(debt.paidTillNow || 0),
          emi: parseFloat(debt.emi || 0),
          lender: debt.lender,
          tenure: debt.tenure || 'Extended',
          originalDate: debt.originalDate,
          interest: debt.interest || '0',
          isHistorical: true
        });
      });

      // Process repayments
      debtRepayments.forEach(transaction => {
        const debtKey = transaction.debtName || `${transaction.payee}_${transaction.debtCategory}`;
        
        if (debtMap.has(debtKey)) {
          const debt = debtMap.get(debtKey);
          // For historical debts, the transaction amount represents additional repayment beyond paidTillNow
          debt.totalRepaid += parseFloat(transaction.amount || 0);
        }
      });

      // Calculate total amount to pay with interest and filter active debts
      const activeDebts = Array.from(debtMap.values()).map(debt => {
        let totalAmountToPay = debt.totalBorrowed;
        
        // Calculate interest for non-friendly debts based on tenure
        if (debt.category === 'Non-friendly' && debt.interest && debt.interest !== '0' && debt.tenure !== 'Extended') {
          const principal = debt.totalBorrowed;
          const rate = parseFloat(debt.interest) / 100;
          const timeInYears = parseFloat(debt.tenure);
          
          if (debt.emiType) {
            // Compound interest for EMI type
            totalAmountToPay = principal * Math.pow(1 + rate, timeInYears);
          } else {
            // Simple interest for Non-EMI type
            totalAmountToPay = principal * (1 + rate * timeInYears);
          }
        }
        
        return {
          ...debt,
          totalAmountToPay,
          remainingAmount: Math.max(0, totalAmountToPay - debt.totalRepaid)
        };
      })
      .filter(debt => debt.remainingAmount > 0)
      .sort((a, b) => a.name.localeCompare(b.name));

      setDebts(activeDebts);
    } catch (error) {
      console.error('Error fetching debts:', error);
      setError('Failed to load debts');
    }
  };

  const handleDebtChange = (event) => {
    const debtId = event.target.value;
    const debt = debts.find(d => d.id === debtId);
    
    setSelectedDebt(debtId);
    setError('');
    
    if (debt) {
      setFormData(prev => ({
        ...prev,
        payee: debt.lender,
        amount: debt.category === 'Non-friendly' && debt.emiType ? debt.emi.toString() : ''
      }));
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedDebt || !formData.amount || !formData.sourceAccount) {
      setError('Please fill in all required fields');
      return;
    }

    const debt = debts.find(d => d.id === selectedDebt);
    const sourceAccount = accounts.find(acc => acc.id === formData.sourceAccount);
    const repaymentAmount = parseFloat(formData.amount);
    const remainingDebt = debt.remainingAmount;

    // Validation
    if (repaymentAmount > remainingDebt) {
      setError('Repayment amount cannot exceed remaining debt balance');
      return;
    }

    if (sourceAccount && repaymentAmount > parseFloat(sourceAccount.balance || 0)) {
      setError('Insufficient account balance');
      return;
    }

    if (debt.category === 'Non-friendly' && debt.emiType && repaymentAmount !== debt.emi) {
      setError('EMI amount must be paid in full');
      return;
    }

    try {
      // Update account balance
      if (sourceAccount) {
        const newBalance = parseFloat(sourceAccount.balance || 0) - repaymentAmount;
        await updateAccountBalance(formData.sourceAccount, newBalance);
      }

      const transactionPayload = {
        type: 'Expense',
        causeClass: 'Debt Repayment',
        debtName: debt.name,
        debtCategory: debt.category,
        amount: repaymentAmount,
        date: transactionDate,
        sourceAccount: formData.sourceAccount,
        payee: formData.payee,
        notes: formData.notes,
      };

      await addTransaction(transactionPayload);

      if (onAddTransaction) {
        onAddTransaction(transactionPayload);
      }
      
      if (onClose) {
        onClose(true);
      }
    } catch (error) {
      console.error('Error adding debt repayment:', error);
      setError('Failed to add repayment transaction');
    }
  };

  const selectedDebtData = debts.find(d => d.id === selectedDebt);
  const isEMIType = selectedDebtData?.category === 'Non-friendly' && selectedDebtData?.emiType;
  const remainingBalance = selectedDebtData ? selectedDebtData.remainingAmount : 0;

  return (
    <Box component="form" onSubmit={handleSubmit}>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Select Debt</InputLabel>
        <Select
          value={selectedDebt}
          onChange={handleDebtChange}
          label="Select Debt to Repay"
          required
        >
          <MenuItem value=""><em>Select Debt</em></MenuItem>
          {debts.map(debt => (
            <MenuItem key={debt.id} value={debt.id}>
              {debt.name} - {debt.category} (₹{debt.remainingAmount.toFixed(2)} remaining)
            </MenuItem> 
          ))}
        </Select>
      </FormControl>

      {selectedDebt && (
        <Box>
          {selectedDebtData && (
            <Box sx={{ mb: 2, p: 2, bgcolor: '#f5f5f5', borderRadius: 1 }}>
              <Typography variant="body2">
                <strong>Debt Info:</strong> {selectedDebtData.category} | 
                {selectedDebtData.emiType ? ` EMI: ₹${selectedDebtData.emi}` : ' Non-EMI'} | 
                Remaining: ₹{remainingBalance.toFixed(2)}
                {selectedDebtData.emiType && selectedDebtData.tenure !== 'Extended' && 
                  ` | Tenure: ${selectedDebtData.tenure} years`}
              </Typography>
            </Box>
          )}

          <TextField
            label={isEMIType ? "EMI Amount" : "Amount"}
            type="number"
            value={formData.amount}
            onChange={(e) => handleInputChange('amount', e.target.value)}
            fullWidth
            sx={{ mb: 2 }}
            InputProps={{ readOnly: isEMIType }}
            required
            helperText={isEMIType ? "Full EMI amount required" : `Max: ₹${remainingBalance.toFixed(2)}`}
          />

          <TextField
            label="Payee"
            value={formData.payee}
            onChange={(e) => handleInputChange('payee', e.target.value)}
            fullWidth
            sx={{ mb: 2 }}
            InputProps={{ readOnly: true }}
            required
          />

          <FormControl fullWidth sx={{ mb: 2 }}>
            <InputLabel>Source Account</InputLabel>
            <Select
              value={formData.sourceAccount}
              onChange={(e) => handleInputChange('sourceAccount', e.target.value)}
              label="Source Account"
              required
              MenuProps={{
                PaperProps: {
                  style: {
                    maxHeight: 200,
                  },
                },
              }}
            >
              <MenuItem value=""><em>Select Account</em></MenuItem>
              {accounts.map(account => (
                <MenuItem key={account.id} value={account.id}>
                  {account.name} ({account.type}) - ₹{account.balance}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="Notes"
            value={formData.notes}
            onChange={(e) => handleInputChange('notes', e.target.value)}
            fullWidth
            multiline
            rows={2}
            sx={{ mb: 2 }}
          />

          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
          >
            Add Repayment Transaction
          </Button>
        </Box>
      )}
    </Box>
  );
};

export default DebtRepaymentForm;