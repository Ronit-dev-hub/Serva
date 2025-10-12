import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { getTransactions } from '../../../api/transactions';
import { getHistoricalAssets } from '../../../api/assets';

const DebtHistoryPage = () => {
  const navigate = useNavigate();
  const [repaidDebts, setRepaidDebts] = useState([]);

  useEffect(() => {
    fetchRepaidDebts();
  }, []);

  const fetchRepaidDebts = async () => {
    try {
      const transactions = await getTransactions();
      const historicalAssets = await getHistoricalAssets().catch(() => []);
      
      const debtLiabilities = transactions.filter(t => t.causeClass === 'Debt');
      const debtRepayments = transactions.filter(t => 
        t.causeClass === 'Debt Repayment' && t.type === 'Expense'
      );
      const historicalDebts = (historicalAssets || []).filter(asset => 
        asset.type === 'debt' && asset.status === 'active'
      );

      const debtMap = new Map();

      // Process transaction-based debt liabilities
      debtLiabilities.forEach(transaction => {
        const debtKey = transaction.debtName || `${transaction.payer || transaction.payee}_${transaction.debtCategory}`;
        
        if (!debtMap.has(debtKey)) {
          debtMap.set(debtKey, {
            name: transaction.debtName || transaction.payer || transaction.payee,
            lender: transaction.payer || transaction.payee || 'N/A',
            category: transaction.debtCategory,
            emiType: transaction.emiType || false,
            totalBorrowed: 0,
            totalRepaid: 0,
            emi: parseFloat(transaction.emi || 0),
            interest: transaction.interest || '0',
            tenure: transaction.tenure || 'Extended',
            isHistorical: false,
            originalDate: transaction.date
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
          name: debt.debtName,
          lender: debt.lender || 'N/A',
          category: debt.debtCategory,
          emiType: debt.emiType || false,
          totalBorrowed: parseFloat(debt.amount || 0),
          totalRepaid: parseFloat(debt.paidTillNow || 0),
          emi: parseFloat(debt.emi || 0),
          interest: debt.interest || '0',
          tenure: debt.tenure || 'Extended',
          isHistorical: true,
          originalDate: debt.originalDate
        });
      });

      // Process debt repayments
      debtRepayments.forEach(transaction => {
        const debtKey = transaction.debtName;
        
        if (debtMap.has(debtKey)) {
          const debt = debtMap.get(debtKey);
          debt.totalRepaid += parseFloat(transaction.amount || 0);
        }
      });

      // Calculate repaid debts
      const repaidDebtsList = Array.from(debtMap.values()).map(debt => {
        let totalAmountToPay = debt.totalBorrowed;
        
        if (debt.category === 'Non-friendly' && debt.interest && debt.interest !== '0' && debt.tenure !== 'Extended') {
          const principal = debt.totalBorrowed;
          const rate = parseFloat(debt.interest) / 100;
          const timeInYears = parseFloat(debt.tenure);
          
          if (debt.emiType) {
            const tenureInMonths = timeInYears * 12;
            totalAmountToPay = parseFloat(debt.emi) * tenureInMonths;
          } else {
            totalAmountToPay = principal * (1 + rate * timeInYears);
          }
        }
        
        const currentAmount = totalAmountToPay - debt.totalRepaid;
        
        return {
          ...debt,
          totalAmountToPay,
          currentAmount: Math.max(0, currentAmount)
        };
      }).filter(debt => debt.currentAmount <= 0 && debt.totalBorrowed > 0);
      
      setRepaidDebts(repaidDebtsList);
    } catch (error) {
      console.error('Error fetching repaid debts:', error);
      setRepaidDebts([]);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Header with back arrow */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton 
          onClick={() => navigate('/debt')}
          sx={{ mr: 2 }}
        >
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
          Debt History
        </Typography>
      </Box>

      {/* Repaid Debts Table */}
      <TableContainer component={Paper} sx={{ border: '2px solid #000' }}>
        <Table>
          <TableHead>
            <TableRow sx={{ '& th': { border: '1px solid #000', fontWeight: 'bold' } }}>
              <TableCell>Debt Name</TableCell>
              <TableCell>Lender</TableCell>
              <TableCell>Paid Amount</TableCell>
              <TableCell>Borrowed Amount (Principal)</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {repaidDebts.map((debt, index) => (
              <TableRow 
                key={index} 
                sx={{ '& td': { border: '1px solid #000' } }}
              >
                <TableCell>
                  <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                    {debt.name}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {debt.lender}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                    {debt.totalRepaid.toFixed(2)}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">
                    {debt.totalBorrowed.toFixed(2)}
                  </Typography>
                </TableCell>
              </TableRow>
            ))}
            {repaidDebts.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} sx={{ textAlign: 'center', py: 4 }}>
                  No repaid debts found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default DebtHistoryPage;