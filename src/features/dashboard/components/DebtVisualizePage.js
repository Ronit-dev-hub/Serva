import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
  IconButton
} from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { getTransactions } from '../../../api/transactions';
import { getHistoricalAssets } from '../../../api/assets';

const DebtVisualizePage = () => {
  const navigate = useNavigate();
  const [timeInterval, setTimeInterval] = useState(6);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDebtData();
  }, [timeInterval]);

  const fetchDebtData = async () => {
    setLoading(true);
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

      const monthlyData = generateMonthlyData(debtLiabilities, debtRepayments, historicalDebts);
      setChartData(monthlyData);
    } catch (error) {
      console.error('Error fetching debt data:', error);
      setChartData([]);
    }
    setLoading(false);
  };

  const generateMonthlyData = (debtLiabilities, debtRepayments, historicalDebts) => {
    const today = new Date();
    const startDate = new Date();
    startDate.setMonth(today.getMonth() - timeInterval);

    const monthlyData = [];
    const currentDate = new Date(startDate);

    while (currentDate <= today) {
      const monthName = currentDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      
      // For the current month, use today's date; for past months, use end of month
      const targetDate = currentDate.getMonth() === today.getMonth() && currentDate.getFullYear() === today.getFullYear() 
        ? new Date(today) 
        : new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
      
      const totalLiabilities = calculateLiabilitiesForMonth(
        targetDate, 
        debtLiabilities, 
        debtRepayments, 
        historicalDebts
      );

      monthlyData.push({
        month: monthName,
        totalLiabilities: parseFloat(totalLiabilities.toFixed(2))
      });

      currentDate.setMonth(currentDate.getMonth() + 1);
    }

    return monthlyData;
  };

  const calculateLiabilitiesForMonth = (targetDate, debtLiabilities, debtRepayments, historicalDebts) => {
    const debtMap = new Map();

    // Process transaction-based debt liabilities (exactly like DebtView.js)
    debtLiabilities.forEach(transaction => {
      const transactionDate = new Date(transaction.date);
      if (transactionDate <= targetDate) {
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
      }
    });

    // Process historical debts (exactly like DebtView.js)
    historicalDebts.forEach(debt => {
      const debtDate = new Date(debt.originalDate || debt.date);
      if (debtDate <= targetDate) {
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
      }
    });

    // Process debt repayments (separate from debt transactions)
    debtRepayments.forEach(transaction => {
      const transactionDate = new Date(transaction.date);
      if (transactionDate <= targetDate) {
        const debtKey = transaction.debtName;
        
        if (debtMap.has(debtKey)) {
          const debt = debtMap.get(debtKey);
          debt.totalRepaid += parseFloat(transaction.amount || 0);
        }
      }
    });

    // Calculate current liabilities with interest (exactly like DebtView.js)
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
    
    const totalLiabilities = debtList.reduce((sum, debt) => sum + debt.currentAmount, 0);
    return totalLiabilities;
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <Paper sx={{ p: 2, border: '1px solid #ccc' }}>
          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
            {label}
          </Typography>
          <Typography variant="body2" sx={{ color: '#1976d2' }}>
            Total Liabilities: ${payload[0].value.toLocaleString()}
          </Typography>
        </Paper>
      );
    }
    return null;
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Header */}
      <Box sx={{ 
        display: 'flex', 
        alignItems: 'center', 
        mb: 3,
        borderBottom: '2px solid #000',
        pb: 2
      }}>
        <IconButton 
          onClick={() => navigate('/debt')}
          sx={{ mr: 2, border: '1px solid #000' }}
        >
          <ArrowBack />
        </IconButton>
        <Typography variant="h5" sx={{ fontWeight: 'bold', flexGrow: 1 }}>
          Debt Liabilities Trend
        </Typography>
        
        <FormControl sx={{ minWidth: 150 }}>
          <InputLabel>Time Period</InputLabel>
          <Select
            value={timeInterval}
            label="Time Period"
            onChange={(e) => setTimeInterval(e.target.value)}
            sx={{ border: '1px solid #000' }}
          >
            <MenuItem value={3}>3 Months</MenuItem>
            <MenuItem value={6}>6 Months</MenuItem>
            <MenuItem value={12}>12 Months</MenuItem>
            <MenuItem value={24}>24 Months</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Chart Container */}
      <Paper sx={{ 
        p: 3, 
        border: '2px solid #000',
        minHeight: '500px'
      }}>
        {loading ? (
          <Box sx={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center', 
            height: '400px' 
          }}>
            <Typography>Loading chart data...</Typography>
          </Box>
        ) : (
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis 
                dataKey="month" 
                stroke="#333"
                fontSize={12}
                tick={{ fill: '#333' }}
              />
              <YAxis 
                stroke="#333"
                fontSize={12}
                tick={{ fill: '#333' }}
                tickFormatter={(value) => `$${value.toLocaleString()}`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line 
                type="monotone" 
                dataKey="totalLiabilities" 
                stroke="#1976d2" 
                strokeWidth={3}
                dot={{ fill: '#1976d2', strokeWidth: 2, r: 5 }}
                activeDot={{ r: 7, stroke: '#1976d2', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Paper>

      {/* Summary Stats */}
      <Box sx={{ 
        display: 'flex', 
        gap: 2, 
        mt: 3,
        flexWrap: 'wrap'
      }}>
        {chartData.length > 0 && (
          <>
            <Paper sx={{ p: 2, border: '1px solid #000', flex: 1, minWidth: '200px' }}>
              <Typography variant="body2" color="textSecondary">
                Current Liabilities
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#1976d2' }}>
                ${chartData[chartData.length - 1]?.totalLiabilities.toLocaleString()}
              </Typography>
            </Paper>
            
            <Paper sx={{ p: 2, border: '1px solid #000', flex: 1, minWidth: '200px' }}>
              <Typography variant="body2" color="textSecondary">
                Peak Liabilities
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#d32f2f' }}>
                ${Math.max(...chartData.map(d => d.totalLiabilities)).toLocaleString()}
              </Typography>
            </Paper>
            
            <Paper sx={{ p: 2, border: '1px solid #000', flex: 1, minWidth: '200px' }}>
              <Typography variant="body2" color="textSecondary">
                Lowest Liabilities
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#2e7d32' }}>
                ${Math.min(...chartData.map(d => d.totalLiabilities)).toLocaleString()}
              </Typography>
            </Paper>
          </>
        )}
      </Box>
    </Box>
  );
};

export default DebtVisualizePage;