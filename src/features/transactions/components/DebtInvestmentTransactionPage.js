import React from 'react';
import { Box, Typography } from '@mui/material';
import DebtInvestmentForm from './investment/DebtInvestmentForm';
import { addTransaction } from '../../../api/transactions';
import { updateAccountBalance } from '../../../api/accounts';

const DebtInvestmentTransactionPage = ({ onClose, accounts, onAddTransaction, transactionDate }) => {
  const handleSave = async (data) => {
    const { amount, sourceAccount, ...rest } = data;
    const account = accounts.find((acc) => acc.id === sourceAccount);
    if (!account) {
      // setError('Source account not found.'); // This should be handled in the form
      return;
    }
    const newBalance = parseFloat(account.balance || 0) - parseFloat(amount);
    await updateAccountBalance(sourceAccount, newBalance);

    const transactionPayload = {
      type: 'Expense',
      causeClass: 'Investment',
      investmentCategory: 'Debt',
      amount: parseFloat(amount),
      sourceAccount,
      date: transactionDate,
      ...rest,
    };

    await addTransaction(transactionPayload);

    if (onAddTransaction) {
      onAddTransaction(transactionPayload);
    }
    if (onClose) {
      onClose(true);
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
        Debt Investment Transaction
      </Typography>
      <DebtInvestmentForm
        accounts={accounts}
        onSave={handleSave}
        onCancel={onClose}
        transactionDate={transactionDate}
      />
    </Box>
  );
};

export default DebtInvestmentTransactionPage;