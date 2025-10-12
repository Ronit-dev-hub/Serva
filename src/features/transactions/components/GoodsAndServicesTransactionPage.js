import React, { useState, useEffect } from 'react';
import {
  Box,
  FormControl,
  InputLabel,
  Autocomplete,
  TextField,
  Typography,
  Button,
  Alert,
} from '@mui/material';
import { addTransaction } from '../../../api/transactions';
import { updateAccountBalance } from '../../../api/accounts';
import { getBudgetCategories } from '../../../api/categories';

const GoodsAndServicesTransactionPage = ({ onClose, accounts, categories, onAddTransaction, transactionDate }) => {
  const [transactionData, setTransactionData] = useState({
    category: '',
    amount: '',
    payee: '',
    sourceAccount: '',
    notes: '',
  });
  const [budgetCategories, setBudgetCategories] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadBudgetCategories = async () => {
      try {
        const budgetCats = await getBudgetCategories();
        setBudgetCategories(budgetCats);
      } catch (error) {
        console.error('Error loading budget categories:', error);
      }
    };
    loadBudgetCategories();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setTransactionData(prevData => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!transactionData.category || !transactionData.amount || !transactionData.payee || !transactionData.sourceAccount) {
      setError('Please fill in all required fields.');
      return;
    }
    
    try {
      const amount = parseFloat(transactionData.amount);
      const sourceAccount = accounts.find(acc => acc.id === transactionData.sourceAccount);
      
      if (!sourceAccount) {
        setError('Source account not found.');
        return;
      }
      
      const newBalance = parseFloat(sourceAccount.balance || 0) - amount;
      await updateAccountBalance(transactionData.sourceAccount, newBalance);
      
      const transactionPayload = {
        type: 'Expense',
        causeClass: 'Goods & Services',
        date: transactionDate,
        ...transactionData,
        amount,
      };
      
      await addTransaction(transactionPayload);
      
      if (onAddTransaction) {
        onAddTransaction(transactionPayload);
      }
      
      if (onClose) {
        onClose(true); // pass true to indicate a refresh is needed
      }
    } catch (err) {
      console.error('Error processing transaction:', err);
      setError('Failed to process transaction. Please try again.');
    }
  };

  return (
    <Box
      sx={{
        width: 600,
        bgcolor: 'background.paper',
        p: 4,
        boxSizing: 'border-box',
      }}
    >
      <Typography variant="h6" component="h2">
        Goods & Services Transaction
      </Typography>
      
      <form onSubmit={handleSubmit}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        
        <Autocomplete
          options={[...(categories || []), ...budgetCategories.map(cat => ({ name: cat.name }))]}
          getOptionLabel={(option) => option.name}
          onChange={(e, value) => handleChange({ target: { name: 'category', value: value ? value.name : '' } })}
          renderInput={(params) => <TextField {...params} label="Category" variant="outlined" />}
          ListboxProps={{ style: { maxHeight: 200, overflow: 'auto' } }}
          sx={{ mt: 2 }}
        />

        <TextField
          label="Amount"
          name="amount"
          type="number"
          value={transactionData.amount}
          onChange={handleChange}
          fullWidth
          sx={{ mt: 2 }}
        />

        <TextField
          label="Payee"
          name="payee"
          value={transactionData.payee}
          onChange={handleChange}
          fullWidth
          sx={{ mt: 2 }}
        />

        <Autocomplete
          options={accounts || []}
          getOptionLabel={(option) => `${option.name} (${option.type})`}
          onChange={(e, value) => handleChange({ target: { name: 'sourceAccount', value: value ? value.id : '' } })}
          renderInput={(params) => <TextField {...params} label="Source Account" variant="outlined" />}
          sx={{ mt: 2 }}
        />

        <TextField
          label="Notes"
          name="notes"
          value={transactionData.notes}
          onChange={handleChange}
          fullWidth
          multiline
          rows={3}
          sx={{ mt: 2 }}
        />
        
        <Button
          type="submit"
          variant="contained"
          color="primary"
          fullWidth
          sx={{ mt: 2 }}
        >
          Add Transaction
        </Button>
      </form>
    </Box>
  );
};

export default GoodsAndServicesTransactionPage;