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
  Tooltip,
  Collapse
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  ExpandMore as ExpandMoreIcon
} from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import { getTransactions } from '../../../api/transactions';
import { getHistoricalAssets } from '../../../api/assets';

const DebtInvestmentDetailsPage = () => {
  const { debtId } = useParams();
  const navigate = useNavigate();
  const [debtInvestment, setDebtInvestment] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetchDebtInvestmentDetails();
  }, [debtId, fetchDebtInvestmentDetails]);

  const fetchDebtInvestmentDetails = async () => {
    try {
      const allTransactions = await getTransactions();
      const historicalAssets = await getHistoricalAssets().catch(() => []);
      
      let debtData = null;
      let debtTransactions = [];

      // Check historical debt investments first
      const historicalDebt = historicalAssets.find(asset => 
        asset.category === 'Debt' && asset.id === debtId
      );

      if (historicalDebt) {
        debtData = {
          id: historicalDebt.id,
          name: historicalDebt.debtName,
          borrower: historicalDebt.borrowerName || 'N/A',
          category: historicalDebt.debtCategory,
          totalLent: parseFloat(historicalDebt.amount || 0),
          totalReceived: parseFloat(historicalDebt.receivedTillNow || 0),
          interest: historicalDebt.interestRate || '0',
          tenure: historicalDebt.tenure || 'Extended',
          isHistorical: true,
          originalDate: historicalDebt.originalDate,
          notes: historicalDebt.notes
        };

        // Add preset received transaction for historical debt (if any amount was received)
        if (parseFloat(historicalDebt.receivedTillNow || 0) > 0) {
          debtTransactions.push({
            date: historicalDebt.originalDate,
            category: 'Received',
            amount: parseFloat(historicalDebt.receivedTillNow || 0),
            notes: 'Received prior to adding in the application',
            isPresetReceived: true
          });
        }

        // Add original lend transaction for historical debt
        debtTransactions.push({
          date: historicalDebt.originalDate,
          category: 'Lend',
          amount: parseFloat(historicalDebt.amount || 0),
          notes: historicalDebt.notes || 'Historical debt investment (lent before using application)',
          isOriginal: true
        });
      } else {
        // Find from regular transactions
        const debtInvestmentTransactions = allTransactions.filter(t => 
          t.causeClass === 'Investment' && 
          t.investmentCategory === 'Debt' && 
          t.id === debtId
        );

        if (debtInvestmentTransactions.length > 0) {
          const firstTransaction = debtInvestmentTransactions[0];
          debtData = {
            id: firstTransaction.id,
            name: firstTransaction.debtName || firstTransaction.payee || 'Unknown',
            borrower: firstTransaction.payee || 'N/A',
            category: firstTransaction.debtCategory,
            totalLent: 0,
            totalReceived: 0,
            interest: firstTransaction.interest || '0',
            tenure: firstTransaction.tenure || 'Extended',
            isHistorical: false,
            originalDate: firstTransaction.date,
            notes: firstTransaction.notes
          };

          // Process debt investment transactions
          debtInvestmentTransactions.forEach(transaction => {
            if (transaction.type === 'Expense') {
              debtData.totalLent += parseFloat(transaction.amount || 0);
              debtTransactions.push({
                date: transaction.date,
                category: 'Lend',
                amount: parseFloat(transaction.amount || 0),
                notes: transaction.notes || ''
              });
            }
          });
        }
      }

      // Find redemption transactions (money received back)
      const redemptionTransactions = allTransactions.filter(t => 
        t.causeClass === 'Investment Redemption' && 
        t.investmentCategory === 'Debt' && 
        t.debtIdentifier === debtId
      );

      redemptionTransactions.forEach(transaction => {
        if (debtData) {
          debtData.totalReceived += parseFloat(transaction.amount || 0);
        }
        debtTransactions.push({
          date: transaction.date,
          category: 'Received',
          amount: parseFloat(transaction.amount || 0),
          notes: transaction.notes || ''
        });
      });

      if (debtData) {
        // Calculate total amount to receive with interest
        let totalAmountToReceive = debtData.totalLent;
        
        if (debtData.category === 'Non-friendly' && debtData.interest && debtData.interest !== '0' && debtData.tenure !== 'Extended') {
          const principal = debtData.totalLent;
          const rate = parseFloat(debtData.interest) / 100;
          const timeInYears = parseFloat(debtData.tenure);
          
          totalAmountToReceive = principal * (1 + rate * timeInYears);
        }

        debtData.totalAmountToReceive = totalAmountToReceive;
        debtData.currentAmountToReceive = Math.max(0, totalAmountToReceive - debtData.totalReceived);

        // Sort transactions by date (newest first)
        debtTransactions.sort((a, b) => {
          // For historical debts, ensure preset received comes before original lend
          if (a.isPresetReceived && b.isOriginal) return -1;
          if (a.isOriginal && b.isPresetReceived) return 1;
          return new Date(b.date) - new Date(a.date);
        });

        setDebtInvestment(debtData);
        setTransactions(debtTransactions);
      }
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching debt investment details:', error);
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getProgressPercentage = () => {
    if (!debtInvestment || debtInvestment.totalAmountToReceive === 0) return 0;
    return Math.min((debtInvestment.totalReceived / debtInvestment.totalAmountToReceive) * 100, 100);
  };

  const handleToggle = () => {
    setOpen(!open);
  };

  if (loading) {
    return <Typography>Loading...</Typography>;
  }

  if (!debtInvestment) {
    return <Typography>Debt investment not found</Typography>;
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header with back arrow */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <IconButton 
          onClick={() => navigate('/investments')}
          sx={{ mr: 2 }}
        >
          <ArrowBackIcon />
        </IconButton>
      </Box>

      {/* Debt Investment Details Card */}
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
              {debtInvestment.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {debtInvestment.borrower}
            </Typography>
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              ₹{debtInvestment.totalAmountToReceive.toLocaleString('en-IN')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              ₹{debtInvestment.totalLent.toLocaleString('en-IN')} lent
            </Typography>
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              {debtInvestment.interest}%
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {debtInvestment.category === 'Non-friendly' && debtInvestment.tenure !== 'Extended' 
                ? `${debtInvestment.tenure} years` 
                : 'Extended'}
            </Typography>
          </Box>
        </Box>

        {/* Progress Bar */}
        <Box sx={{ mb: 2 }}>
          <Tooltip 
            title={`Received: ₹${debtInvestment.totalReceived.toLocaleString('en-IN')} (${getProgressPercentage().toFixed(1)}%)`}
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
                  backgroundColor: '#4caf50'
                }
              }}
            />
          </Tooltip>
        </Box>
      </Box>

      {/* Collapsible Details Section */}
      {debtInvestment.isHistorical && (
        <Box sx={{ border: '1px solid #ccc', borderRadius: '4px', p: 2, mt: 2, mb: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={handleToggle}>
            <Typography variant="body1">Details</Typography>
            <IconButton size="small">
              <ExpandMoreIcon sx={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
            </IconButton>
          </Box>
          <Collapse in={open}>
            <Box sx={{ mt: 2 }}>
              <Typography variant="body1"><strong>Borrower:</strong> {debtInvestment.borrower}</Typography>
              <Typography variant="body1"><strong>Category:</strong> {debtInvestment.category}</Typography>
              <Typography variant="body1"><strong>Original Date:</strong> {formatDate(debtInvestment.originalDate)}</Typography>
              <Typography variant="body1"><strong>Notes:</strong> {debtInvestment.notes || 'No notes provided.'}</Typography>
            </Box>
          </Collapse>
        </Box>
      )}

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
                      Original investment
                    </Typography>
                  )}
                  <Chip 
                    label={transaction.category} 
                    size="small"
                    sx={{ 
                      borderRadius: '16px',
                      bgcolor: transaction.category === 'Lend' ? '#fff3e0' : '#e8f5e8',
                      color: transaction.category === 'Lend' ? '#f57c00' : '#2e7d32'
                    }}
                  />
                </TableCell>
                <TableCell>₹{transaction.amount.toLocaleString('en-IN')}</TableCell>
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

export default DebtInvestmentDetailsPage;