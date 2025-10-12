import React, { useState, useEffect } from 'react';
import { Box, Typography, Grid } from '@mui/material';
import { formatCurrency } from '../../../../currencies';
import { getUserProfile as getUser } from '../../../../api/user';

const IncomeExpenseOverview = ({ incomeData, expenseData }) => {
  const [userCurrency, setUserCurrency] = useState('INR');

  useEffect(() => {
    const fetchUserCurrency = async () => {
      const user = await getUser();
      if (user && user.currency) {
        setUserCurrency(user.currency);
      }
    };
    fetchUserCurrency();
  }, []);

  return (
    <Box sx={{ 
      border: '2px solid #000',
      p: 2,
      mb: 2
    }}>
      <Grid container spacing={2}>
        <Grid item xs={6}>
          <Typography variant="h6" sx={{ mb: 1 }}>Income:</Typography>
          <Typography variant="body2">Physical Comp: {formatCurrency(incomeData.physicalComp || 0, userCurrency)}</Typography>
          <Typography variant="body2">Dividends: {formatCurrency(incomeData.dividends || 0, userCurrency)}</Typography>
          <Typography variant="body2">Asset Redemption: {formatCurrency(incomeData.assetRedemption || 0, userCurrency)}</Typography>
        </Grid>
        <Grid item xs={6}>
          <Typography variant="h6" sx={{ mb: 1 }}>Expense:</Typography>
          <Typography variant="body2">Goods&Services: {formatCurrency(expenseData.goodsServices || 0, userCurrency)}</Typography>
          <Typography variant="body2">Debt Repayment: {formatCurrency(expenseData.debtRepayment || 0, userCurrency)}</Typography>
          <Typography variant="body2">Investments: {formatCurrency(expenseData.investments || 0, userCurrency)}</Typography>
        </Grid>
      </Grid>
    </Box>
  );
};

export default IncomeExpenseOverview;