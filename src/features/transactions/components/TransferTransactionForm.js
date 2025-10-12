import React, { useState } from 'react';
import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
  Alert,
} from '@mui/material';
import { addTransaction } from '../../../api/transactions';
import { updateAccountBalance } from '../../../api/accounts';

const TransferTransactionForm = ({ accounts, onAddTransaction, onClose }) => {
  const [sourceAccountId, setSourceAccountId] = useState('');
  const [depositAccountId, setDepositAccountId] = useState('');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const handleSourceAccountChange = (e) => {
    const selectedAccountId = e.target.value;
    const selectedAccount = accounts.find(acc => acc.id === selectedAccountId);

    if (selectedAccount && selectedAccount.type === 'Credit card') {
      setError('Credit Card accounts cannot be used as a source for transfers.');
      setSourceAccountId('');
    } else {
      setError('');
      setSourceAccountId(selectedAccountId);
      if (selectedAccountId === depositAccountId) {
        setDepositAccountId('');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!sourceAccountId || !depositAccountId || !amount) {
      setError('Please fill in all fields.');
      return;
    }
    
    try {
      // Get the source and destination accounts
      const sourceAccount = accounts.find(acc => acc.id === sourceAccountId);
      const destinationAccount = accounts.find(acc => acc.id === depositAccountId);
      
      if (!sourceAccount || !destinationAccount) {
        setError('Source or destination account not found.');
        return;
      }
      
      // Calculate new balances
      const transferAmount = parseFloat(amount);
      const newSourceBalance = parseFloat(sourceAccount.balance || 0) - transferAmount;
      const newDestinationBalance = parseFloat(destinationAccount.balance || 0) + transferAmount;
      
      // Update account balances
      await updateAccountBalance(sourceAccountId, newSourceBalance);
      await updateAccountBalance(depositAccountId, newDestinationBalance);
      
      // Save the transaction
      const transactionData = {
        type: 'Transfer',
        source: sourceAccountId,
        destination: depositAccountId,
        amount: transferAmount,
        notes,
        date: new Date().toISOString()
      };
      await addTransaction(transactionData);
      
      // Reset form
      setSourceAccountId('');
      setDepositAccountId('');
      setAmount('');
      setNotes('');
      
      // Call onAddTransaction if provided
      if (onAddTransaction) {
        onAddTransaction(transactionData);
      }
      
      // Close the form
      if (onClose) {
        onClose();
      }
    } catch (err) {
      console.error('Error processing transfer:', err);
      setError('Failed to process transfer. Please try again.');
    }
  };

  const availableDepositAccounts = accounts.filter(acc => acc.id !== sourceAccountId);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h6" component="h2" gutterBottom>
        Transfer Transaction
      </Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <form onSubmit={handleSubmit}>
        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel>Source Account</InputLabel>
          <Select
            value={sourceAccountId}
            onChange={handleSourceAccountChange}
            label="Source Account"
          >
            <MenuItem value="">
              <em>Select Source Account</em>
            </MenuItem>
            {accounts.map(account => (
              <MenuItem key={account.id} value={account.id}>
                {account.name} ({account.type})
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel>Deposit Account</InputLabel>
          <Select
            value={depositAccountId}
            onChange={(e) => setDepositAccountId(e.target.value)}
            label="Deposit Account"
            disabled={!sourceAccountId}
          >
            <MenuItem value="">
              <em>Select Deposit Account</em>
            </MenuItem>
            {availableDepositAccounts.map(account => (
              <MenuItem key={account.id} value={account.id}>
                {account.name} ({account.type})
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField
          label="Amount"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          fullWidth
          sx={{ mb: 2 }}
        />
        <TextField
          label="Notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          fullWidth
          multiline
          rows={3}
          sx={{ mb: 2 }}
        />
        <Button type="submit" variant="contained" color="primary" fullWidth>
          Add Transaction
        </Button>
      </form>
    </Box>
  );
};

TransferTransactionForm.defaultProps = {
  accounts: []
};

export default TransferTransactionForm;