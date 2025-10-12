import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
  IconButton,
  Grid
} from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { getTransactions } from '../../../api/transactions';
import { getBudgetCategories } from '../../../api/categories';
import CategoryButton from './console/CategoryButton';

const ConsoleVisualizePage = () => {
  const navigate = useNavigate();
  const [timeInterval, setTimeInterval] = useState(6);
  const [selectedIncomeCategory, setSelectedIncomeCategory] = useState('all');
  const [selectedExpenseCategory, setSelectedExpenseCategory] = useState('all');
  const [incomeData, setIncomeData] = useState([]);
  const [expenseData, setExpenseData] = useState([]);
  const [expensePieData, setExpensePieData] = useState([]);
  const [incomeCategories, setIncomeCategories] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [, setBudgetCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const pieColors = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00ff00', '#ff00ff'];

  useEffect(() => {
    fetchData();
  }, [timeInterval, selectedIncomeCategory, selectedExpenseCategory, fetchData]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const transactions = await getTransactions();
      const budgetCats = await getBudgetCategories();
      const { incomeChartData, expenseChartData, piechartData, incomeCategs, expenseCategs } = 
        processTransactionData(transactions, budgetCats);
      
      setIncomeData(incomeChartData);
      setExpenseData(expenseChartData);
      setExpensePieData(piechartData);
      setIncomeCategories(incomeCategs);
      setExpenseCategories(expenseCategs);
      setBudgetCategories(budgetCats);
    } catch (error) {
      console.error('Error fetching transaction data:', error);
    }
    setLoading(false);
  };

  const processTransactionData = (transactions, budgetCats) => {
    const today = new Date();
    const startDate = new Date();
    startDate.setMonth(today.getMonth() - timeInterval);

    const incomeTransactions = transactions.filter(t => t.type === 'Income');
    const expenseTransactions = transactions.filter(t => t.type === 'Expense');

    // Get unique categories - replace 'Debt' with 'Dividend' for income
    const incomeCategs = [...new Set(incomeTransactions.map(t => t.causeClass))]
      .filter(Boolean)
      .map(cat => cat === 'Debt' ? 'Dividend' : cat)
      .filter(cat => cat !== 'Debt');
    const expenseCategs = [...new Set(expenseTransactions.map(t => t.causeClass))].filter(Boolean);

    // Generate monthly data
    const incomeChartData = generateMonthlyData(incomeTransactions, 'Income');
    const expenseChartData = generateMonthlyData(expenseTransactions, 'Expense');
    
    // Generate pie chart data for expenses using budget categories
    const piechartData = generatePieChartData(expenseTransactions, budgetCats);

    return { 
      incomeChartData, 
      expenseChartData, 
      piechartData, 
      incomeCategs, 
      expenseCategs 
    };
  };

  const generateMonthlyData = (transactions, type) => {
    const today = new Date();
    const startDate = new Date();
    startDate.setMonth(today.getMonth() - timeInterval);

    const monthlyData = [];
    const currentDate = new Date(startDate);

    while (currentDate <= today) {
      const monthName = currentDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      
      const filteredTransactions = transactions.filter(t => {
        const transactionDate = new Date(t.date);
        const selectedCategory = type === 'Income' ? selectedIncomeCategory : selectedExpenseCategory;
        return transactionDate.getMonth() === currentDate.getMonth() && 
               transactionDate.getFullYear() === currentDate.getFullYear() &&
               t.type === type &&
               (selectedCategory === 'all' || t.causeClass === selectedCategory);
      });

      const totalAmount = filteredTransactions.reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

      monthlyData.push({
        month: monthName,
        amount: parseFloat(totalAmount.toFixed(2))
      });

      currentDate.setMonth(currentDate.getMonth() + 1);
    }

    return monthlyData;
  };

  const generatePieChartData = (expenseTransactions, budgetCats) => {
    const today = new Date();
    const startDate = new Date();
    startDate.setMonth(today.getMonth() - timeInterval);

    const filteredTransactions = expenseTransactions.filter(t => {
      const transactionDate = new Date(t.date);
      return transactionDate >= startDate && transactionDate <= today && 
             t.causeClass === 'Goods & Services';
    });

    const categoryTotals = {};
    filteredTransactions.forEach(t => {
      const category = t.category || 'Other';
      categoryTotals[category] = (categoryTotals[category] || 0) + parseFloat(t.amount || 0);
    });

    return Object.entries(categoryTotals).map(([name, value]) => ({
      name,
      value: parseFloat(value.toFixed(2))
    }));
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <Paper sx={{ p: 2, border: '1px solid #ccc' }}>
          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
            {label}
          </Typography>
          <Typography variant="body2" sx={{ color: payload[0].stroke }}>
            Amount: ${payload[0].value.toLocaleString()}
          </Typography>
        </Paper>
      );
    }
    return null;
  };

  const PieTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <Paper sx={{ p: 2, border: '1px solid #ccc' }}>
          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
            {payload[0].name}
          </Typography>
          <Typography variant="body2">
            ${payload[0].value.toLocaleString()}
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
          onClick={() => navigate('/console')}
          sx={{ mr: 2, border: '1px solid #000' }}
        >
          <ArrowBack />
        </IconButton>
        <Typography variant="h5" sx={{ fontWeight: 'bold', flexGrow: 1 }}>
          Financial Trends Visualization
        </Typography>
      </Box>

      {/* Income Section */}
      <Paper sx={{ p: 3, border: '2px solid #000', mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            Income Trends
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

        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Box sx={{ height: 300 }}>
              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                  <Typography>Loading...</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={incomeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                    <XAxis dataKey="month" stroke="#333" fontSize={12} />
                    <YAxis stroke="#333" fontSize={12} tickFormatter={(value) => `$${value.toLocaleString()}`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line 
                      type="monotone" 
                      dataKey="amount" 
                      stroke="#4caf50" 
                      strokeWidth={3}
                      dot={{ fill: '#4caf50', strokeWidth: 2, r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </Box>
          </Grid>
          
          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <CategoryButton
                category="all"
                label="All Categories"
                isSelected={selectedIncomeCategory === 'all'}
                onClick={() => setSelectedIncomeCategory('all')}
                color="#4caf50"
              />
              {incomeCategories.map(category => (
                <CategoryButton
                  key={category}
                  category={category}
                  label={category}
                  isSelected={selectedIncomeCategory === category}
                  onClick={() => setSelectedIncomeCategory(category)}
                  color="#4caf50"
                />
              ))}
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Expense Section */}
      <Paper sx={{ p: 3, border: '2px solid #000', mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            Expense Trends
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

        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Box sx={{ height: 300 }}>
              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                  <Typography>Loading...</Typography>
                </Box>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={expenseData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                    <XAxis dataKey="month" stroke="#333" fontSize={12} />
                    <YAxis stroke="#333" fontSize={12} tickFormatter={(value) => `$${value.toLocaleString()}`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line 
                      type="monotone" 
                      dataKey="amount" 
                      stroke="#f44336" 
                      strokeWidth={3}
                      dot={{ fill: '#f44336', strokeWidth: 2, r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </Box>
          </Grid>
          
          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <CategoryButton
                category="all"
                label="All Categories"
                isSelected={selectedExpenseCategory === 'all'}
                onClick={() => setSelectedExpenseCategory('all')}
                color="#f44336"
              />
              {expenseCategories.map(category => (
                <CategoryButton
                  key={category}
                  category={category}
                  label={category}
                  isSelected={selectedExpenseCategory === category}
                  onClick={() => setSelectedExpenseCategory(category)}
                  color="#f44336"
                />
              ))}
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Expense Pie Chart */}
      <Paper sx={{ p: 3, border: '2px solid #000' }}>
        <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
          Goods & Services Categories Distribution
        </Typography>
        <Box sx={{ height: 400 }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
              <Typography>Loading...</Typography>
            </Box>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expensePieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={120}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {expensePieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip content={<PieTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Box>
      </Paper>
    </Box>
  );
};

export default ConsoleVisualizePage;