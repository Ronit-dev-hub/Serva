import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Modal,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert
} from '@mui/material';
import {
  Visibility as EyeIcon,
  History as HistoryIcon,
  Add as AddIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { getTransactions } from '../../../api/transactions';
import { getAccounts } from '../../../api/accounts';
import { getHistoricalAssets } from '../../../api/assets';
import HistoricalDebtForm from '../../transactions/components/HistoricalDebtForm';

const DebtView = () => {
  const navigate = useNavigate();
  const [debts, setDebts] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [totalLiabilities, setTotalLiabilities] = useState(0);
  const [toPayThisMonth, setToPayThisMonth] = useState(0);
  const [showAddDebtModal, setShowAddDebtModal] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDebtsAndCalculate();
    fetchAccounts();
  }, []);

  const fetchAccounts = async () => {
    try {
      const accountsData = await getAccounts();
      setAccounts(accountsData || []);
    } catch (error) {
      console.error('Error fetching accounts:', error);
    }
  };

  const fetchDebtsAndCalculate = async () => {
    try {
      const transactions = await getTransactions();
      const historicalAssets = await getHistoricalAssets().catch(() => []);
      
      // Get debt liabilities (transactions with causeClass 'Debt')
      const debtLiabilities = transactions.filter(t => 
        t.causeClass === 'Debt'
      );
      
      // Get debt repayments (Expense transactions with causeClass 'Debt Repayment')
      const debtRepayments = transactions.filter(t => 
        t.causeClass === 'Debt Repayment' && t.type === 'Expense'
      );

      // Get historical debts
      const historicalDebts = (historicalAssets || []).filter(asset => 
        asset.type === 'debt' && asset.status === 'active'
      );

      const debtMap = new Map();
      let totalEMI = 0;

      // Process transaction-based debt liabilities
      debtLiabilities.forEach(transaction => {
        const debtKey = transaction.debtName || `${transaction.payer || transaction.payee}_${transaction.debtCategory}`;
        
        if (!debtMap.has(debtKey)) {
          debtMap.set(debtKey, {
            name: transaction.debtName || transaction.payer || transaction.payee,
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
        
        // For Income transactions, it's money received (borrowed)
        // For Expense transactions, it's money paid out (repayment)
        if (transaction.type === 'Income') {
          debt.totalBorrowed += parseFloat(transaction.amount || 0);
        } else if (transaction.type === 'Expense') {
          debt.totalRepaid += parseFloat(transaction.amount || 0);
        }
        
        // Calculate EMI for this month
        if (transaction.debtCategory === 'Non-friendly' && transaction.emiType && transaction.emi) {
          totalEMI += parseFloat(transaction.emi);
        }
      });

      // Process historical debts
      historicalDebts.forEach(debt => {
        const debtKey = debt.debtName;
        
        debtMap.set(debtKey, {
          name: debt.debtName,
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
        
        // Calculate EMI for this month for historical debts
        if (debt.debtCategory === 'Non-friendly' && debt.emiType && debt.emi) {
          totalEMI += parseFloat(debt.emi);
        }
      });

      // Process debt repayments (separate from debt transactions)
      debtRepayments.forEach(transaction => {
        const debtKey = transaction.debtName;
        
        if (debtMap.has(debtKey)) {
          const debt = debtMap.get(debtKey);
          debt.totalRepaid += parseFloat(transaction.amount || 0);
        }
      });

      // Calculate current liabilities with interest
      const debtList = Array.from(debtMap.values()).map(debt => {
        let totalAmountToPay = debt.totalBorrowed;
        
        // Calculate interest for non-friendly debts based on tenure
        if (debt.category === 'Non-friendly' && debt.interest && debt.interest !== '0' && debt.tenure !== 'Extended') {
          const principal = debt.totalBorrowed;
          const rate = parseFloat(debt.interest) / 100;
          const timeInYears = parseFloat(debt.tenure);
          
          if (debt.emiType) {
            // For EMI type, total repayable amount is EMI * tenure in months
            const tenureInMonths = timeInYears * 12;
            totalAmountToPay = parseFloat(debt.emi) * tenureInMonths;
          } else {
            // Simple interest for Non-EMI type
            totalAmountToPay = principal * (1 + rate * timeInYears);
          }
        }
        
        const currentAmount = totalAmountToPay - debt.totalRepaid;
        
        return {
          ...debt,
          totalAmountToPay,
          currentAmount: Math.max(0, currentAmount)
        };
      }).filter(debt => debt.currentAmount > 0);
      
      setDebts(debtList);
      
      const totalLiab = debtList.reduce((sum, debt) => sum + debt.currentAmount, 0);
      setTotalLiabilities(totalLiab);
      setToPayThisMonth(totalEMI);
    } catch (error) {
      console.error('Error fetching debts:', error);
      setDebts([]);
      setTotalLiabilities(0);
      setToPayThisMonth(0);
    }
  };



  return (
    <Box sx={{ p: 3 }}>
      {/* Header Section */}
      <Box sx={{ 
        border: '2px solid #000', 
        p: 2, 
        mb: 3,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
           Total Liabilities: {totalLiabilities.toFixed(2)} 
          </Typography>
          <Typography variant="body1">
            To pay this month: {toPayThisMonth.toFixed(2)}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <IconButton 
            onClick={() => navigate('/debt/visualize')}
            sx={{ border: '1px solid #000' }}
          >
            <EyeIcon />
          </IconButton>
          <Button 
            variant="outlined" 
            sx={{ border: '2px solid #000', color: '#000' }}
            onClick={() => setShowAddDebtModal(true)}
          >
            Add Historical Debt
          </Button>
          <IconButton 
            onClick={() => navigate('/debt/history')}
            sx={{ border: '1px solid #000' }}
          >
            <HistoryIcon />
          </IconButton>
        </Box>
      </Box>

      {/* Debts Table */}
      <TableContainer component={Paper} sx={{ border: '2px solid #000' }}>
        <Table>
          <TableHead>
            <TableRow sx={{ '& th': { border: '1px solid #000', fontWeight: 'bold' } }}>
              <TableCell>Debt</TableCell>
              <TableCell>Category</TableCell>
              <TableCell>Amount</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {debts.map((debt, index) => (
              <TableRow 
                key={index} 
                sx={{ 
                  '& td': { border: '1px solid #000' },
                  cursor: 'pointer',
                  '&:hover': { backgroundColor: '#f5f5f5' }
                }}
                onClick={() => navigate(`/debt/${encodeURIComponent(debt.name)}`)}
              >
                <TableCell>{debt.name}</TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Chip 
                      label={debt.category} 
                      size="small"
                      sx={{ 
                        borderRadius: '16px',
                        bgcolor: debt.category === 'Friendly' ? '#e8f5e8' : '#ffe8e8',
                        color: debt.category === 'Friendly' ? '#2e7d32' : '#d32f2f'
                      }}
                    />
                    <Chip 
                      label={debt.emiType ? 'EMI' : 'Non-EMI'} 
                      size="small"
                      sx={{ 
                        borderRadius: '16px',
                        bgcolor: debt.emiType ? '#e3f2fd' : '#fff3e0',
                        color: debt.emiType ? '#1976d2' : '#f57c00'
                      }}
                    />
                  </Box>
                </TableCell>
                <TableCell>{(debt.currentAmount || 0).toFixed(2)}</TableCell>
              </TableRow>
            ))}
            {debts.length === 0 && (
              <TableRow>
                <TableCell colSpan={3} sx={{ textAlign: 'center', py: 4 }}>
                  No debts found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add Debt Modal */}
      <Modal
        open={showAddDebtModal}
        onClose={() => setShowAddDebtModal(false)}
      >
        <Box sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 500,
          bgcolor: 'background.paper',
          border: '2px solid #000',
          boxShadow: 24,
          p: 4,
          maxHeight: '90vh',
          overflowY: 'auto'
        }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Add Historical Debt
          </Typography>
          
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          
          <HistoricalDebtForm 
            onAddDebt={() => {
              setShowAddDebtModal(false);
              fetchDebtsAndCalculate();
            }}
            onClose={() => setShowAddDebtModal(false)}
          />
          

        </Box>
      </Modal>
    </Box>
  );
};

export default DebtView;