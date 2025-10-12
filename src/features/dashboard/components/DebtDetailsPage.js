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
  Paper,
  Chip,
  LinearProgress,
  Tooltip
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon
} from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import { getTransactions } from '../../../api/transactions';
import { getHistoricalAssets } from '../../../api/assets';

const DebtDetailsPage = () => {
  const { debtName } = useParams();
  const navigate = useNavigate();
  const [debt, setDebt] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDebtDetails();
  }, [debtName, fetchDebtDetails]);

  const fetchDebtDetails = async () => {
    try {
      const allTransactions = await getTransactions();
      const historicalAssets = await getHistoricalAssets().catch(() => []);
      
      // Find debt from transactions or historical assets
      let debtData = null;
      let debtTransactions = [];

      // Check historical debts first
      const historicalDebt = historicalAssets.find(asset => 
        asset.type === 'debt' && 
        asset.debtName === debtName && 
        asset.status === 'active'
      );

      if (historicalDebt) {
        debtData = {
          name: historicalDebt.debtName,
          lender: historicalDebt.lender || 'N/A',
          category: historicalDebt.debtCategory,
          emiType: historicalDebt.emiType || false,
          totalBorrowed: parseFloat(historicalDebt.amount || 0),
          totalRepaid: parseFloat(historicalDebt.paidTillNow || 0),
          emi: parseFloat(historicalDebt.emi || 0),
          interest: historicalDebt.interest || '0',
          tenure: historicalDebt.tenure || 'Extended',
          isHistorical: true,
          originalDate: historicalDebt.originalDate
        };

        // Add preset repayment transaction for historical debt (if any amount was paid)
        if (parseFloat(historicalDebt.paidTillNow || 0) > 0) {
          debtTransactions.push({
            date: historicalDebt.originalDate,
            category: 'Repayment',
            amount: parseFloat(historicalDebt.paidTillNow || 0),
            notes: 'Paid prior to adding in the application',
            isPresetRepayment: true
          });
        }

        // Add original borrow transaction for historical debt
        debtTransactions.push({
          date: historicalDebt.originalDate,
          category: 'Borrow',
          amount: parseFloat(historicalDebt.amount || 0),
          notes: historicalDebt.notes || 'Historical debt (borrowed before using application)',
          isOriginal: true
        });
      } else {
        // Find from regular transactions
        const debtLiabilities = allTransactions.filter(t => 
          t.causeClass === 'Debt' && 
          (t.debtName === debtName || `${t.payer || t.payee}_${t.debtCategory}` === debtName)
        );

        if (debtLiabilities.length > 0) {
          const firstTransaction = debtLiabilities[0];
          debtData = {
            name: firstTransaction.debtName || firstTransaction.payer || firstTransaction.payee,
            lender: firstTransaction.payer || firstTransaction.payee || 'N/A',
            category: firstTransaction.debtCategory,
            emiType: firstTransaction.emiType || false,
            totalBorrowed: 0,
            totalRepaid: 0,
            emi: parseFloat(firstTransaction.emi || 0),
            interest: firstTransaction.interest || '0',
            tenure: firstTransaction.tenure || 'Extended',
            isHistorical: false,
            originalDate: firstTransaction.date
          };

          // Process debt transactions
          debtLiabilities.forEach(transaction => {
            if (transaction.type === 'Income') {
              debtData.totalBorrowed += parseFloat(transaction.amount || 0);
              debtTransactions.push({
                date: transaction.date,
                category: 'Borrow',
                amount: parseFloat(transaction.amount || 0),
                notes: transaction.notes || ''
              });
            }
          });
        }
      }

      // Find repayment transactions
      const repaymentTransactions = allTransactions.filter(t => 
        t.causeClass === 'Debt Repayment' && 
        t.type === 'Expense' && 
        t.debtName === debtName
      );

      repaymentTransactions.forEach(transaction => {
        if (debtData) {
          debtData.totalRepaid += parseFloat(transaction.amount || 0);
        }
        debtTransactions.push({
          date: transaction.date,
          category: 'Repayment',
          amount: parseFloat(transaction.amount || 0),
          notes: transaction.notes || ''
        });
      });

      if (debtData) {
        // Calculate total amount to pay with interest
        let totalAmountToPay = debtData.totalBorrowed;
        
        if (debtData.category === 'Non-friendly' && debtData.interest && debtData.interest !== '0' && debtData.tenure !== 'Extended') {
          const principal = debtData.totalBorrowed;
          const rate = parseFloat(debtData.interest) / 100;
          const timeInYears = parseFloat(debtData.tenure);
          
          if (debtData.emiType) {
            const tenureInMonths = timeInYears * 12;
            totalAmountToPay = parseFloat(debtData.emi) * tenureInMonths;
          } else {
            totalAmountToPay = principal * (1 + rate * timeInYears);
          }
        }

        debtData.totalAmountToPay = totalAmountToPay;
        debtData.currentAmount = Math.max(0, totalAmountToPay - debtData.totalRepaid);

        // Sort transactions by date (newest first)
        debtTransactions.sort((a, b) => {
          // For historical debts, ensure preset repayment comes before original borrow
          if (a.isPresetRepayment && b.isOriginal) return -1;
          if (a.isOriginal && b.isPresetRepayment) return 1;
          return new Date(b.date) - new Date(a.date);
        });

        setDebt(debtData);
        setTransactions(debtTransactions);
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching debt details:', error);
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getProgressPercentage = () => {
    if (!debt || debt.totalAmountToPay === 0) return 0;
    return Math.min((debt.totalRepaid / debt.totalAmountToPay) * 100, 100);
  };

  if (loading) {
    return <Typography>Loading...</Typography>;
  }

  if (!debt) {
    return <Typography>Debt not found</Typography>;
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header with back arrow */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <IconButton 
          onClick={() => navigate('/debt')}
          sx={{ mr: 2 }}
        >
          <ArrowBackIcon />
        </IconButton>
      </Box>

      {/* Debt Details Card */}
      <Box sx={{ 
        border: '2px solid #000', 
        p: 3, 
        mb: 3
      }}>
        <Box sx={{ 
          display: 'grid', 
          gridTemplateColumns: '1fr 1fr 1fr', 
          gap: 20,
          mb: 3
        }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              {debt.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {debt.lender}
            </Typography>
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              {debt.totalAmountToPay.toFixed(2)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {debt.totalBorrowed.toFixed(2)}
            </Typography>
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              {debt.interest}%
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {debt.category === 'Non-friendly' && debt.tenure !== 'Extended' 
                ? `${debt.tenure} years` 
                : 'Extended'}
            </Typography>
          </Box>
        </Box>

        {/* Progress Bar */}
        <Box sx={{ mb: 2 }}>
          <Tooltip 
            title={`Paid: ${debt.totalRepaid.toFixed(2)} (${getProgressPercentage().toFixed(1)}%)`}
            arrow
          >
            <LinearProgress
              variant="determinate"
              value={getProgressPercentage()}
              sx={{
                height: 20,
                borderRadius: 1,
                backgroundColor: '#e0e0e0',
                '& .MuiLinearProgress-bar': {
                  backgroundColor: '#000'
                }
              }}
            />
          </Tooltip>
        </Box>
      </Box>

      {/* Transactions Table */}
      <TableContainer component={Paper} sx={{ border: '2px solid #000' }}>
        <Table>
          <TableHead>
            <TableRow sx={{ '& th': { border: '1px solid #000', fontWeight: 'bold' } }}>
              <TableCell>Date</TableCell>
              <TableCell>Category</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Notes</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {transactions.map((transaction, index) => (
              <TableRow key={index} sx={{ '& td': { border: '1px solid #000' } }}>
                <TableCell>{formatDate(transaction.date)}</TableCell>
                <TableCell>
                  {transaction.isOriginal && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      Original date taken
                    </Typography>
                  )}
                  <Chip 
                    label={transaction.category} 
                    size="small"
                    sx={{ 
                      borderRadius: '16px',
                      bgcolor: transaction.category === 'Borrow' ? '#fff3e0' : '#e8f5e8',
                      color: transaction.category === 'Borrow' ? '#f57c00' : '#2e7d32'
                    }}
                  />
                </TableCell>
                <TableCell>{transaction.amount.toFixed(2)}</TableCell>
                <TableCell>{transaction.notes}</TableCell>
              </TableRow>
            ))}
            {transactions.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} sx={{ textAlign: 'center', py: 4 }}>
                  No transactions found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default DebtDetailsPage;