import React, { useState, useMemo } from 'react';
import { Box, Typography, Button, Paper, Grid, TextField } from '@mui/material';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, Sector } from 'recharts';
import './FinancialAnalysisPage.css';

const FinancialAnalysisPage = ({ transactions, categories }) => {
  const [startDate, setStartDate] = useState(new Date(new Date().setMonth(new Date().getMonth() - 1)));
  const [endDate, setEndDate] = useState(new Date());
  const [selectedIncomeCategory, setSelectedIncomeCategory] = useState('All');
  const [activeIndex, setActiveIndex] = useState(0);

  const onPieEnter = (_, index) => {
    setActiveIndex(index);
  };

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const transactionDate = new Date(t.date);
      return transactionDate >= startDate && transactionDate <= endDate;
    });
  }, [transactions, startDate, endDate]);

  const incomeData = useMemo(() => {
    const monthlyIncome = {};
    filteredTransactions.forEach(t => {
      if (t.type === 'income' && t.causeClass !== 'Debt') {
        if (selectedIncomeCategory === 'All' || t.causeClass === selectedIncomeCategory) {
          const month = new Date(t.date).toLocaleString('default', { month: 'short', year: '2-digit' });
          if (!monthlyIncome[month]) {
            monthlyIncome[month] = 0;
          }
          monthlyIncome[month] += parseFloat(t.amount);
        }
      }
    });
    return Object.keys(monthlyIncome).map(month => ({
      month,
      income: monthlyIncome[month]
    }));
  }, [filteredTransactions, selectedIncomeCategory]);

  const incomeCategories = useMemo(() => {
    const categories = new Set();
    transactions.forEach(t => {
      if (t.type === 'income' && t.causeClass !== 'Debt') {
        categories.add(t.causeClass);
      }
    });
    return ['All', ...Array.from(categories)];
  }, [transactions]);

  const expenseData = useMemo(() => {
    const categorySpending = {};
    filteredTransactions.forEach(t => {
      if (t.type === 'expense' && t.causeClass === 'Goods & Services') {
        const category = t.category || 'Uncategorized';
        if (!categorySpending[category]) {
          categorySpending[category] = 0;
        }
        categorySpending[category] += parseFloat(t.amount);
      }
    });
    return Object.keys(categorySpending).map(category => ({
      name: category,
      value: categorySpending[category]
    }));
  }, [filteredTransactions]);

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  const renderActiveShape = (props) => {
    const RADIAN = Math.PI / 180;
    const { cx, cy, midAngle, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props;
    const sin = Math.sin(-RADIAN * midAngle);
    const cos = Math.cos(-RADIAN * midAngle);
    const sx = cx + (outerRadius + 10) * cos;
    const sy = cy + (outerRadius + 10) * sin;
    const mx = cx + (outerRadius + 30) * cos;
    const my = cy + (outerRadius + 30) * sin;
    const ex = mx + (cos >= 0 ? 1 : -1) * 22;
    const ey = my;
    const textAnchor = cos >= 0 ? 'start' : 'end';

    return (
      <g>
        <text x={cx} y={cy} dy={8} textAnchor="middle" fill={fill}>
          {payload.name}
        </text>
        <Sector
          cx={cx}
          cy={cy}
          innerRadius={innerRadius}
          outerRadius={outerRadius}
          startAngle={startAngle}
          endAngle={endAngle}
          fill={fill}
        />
        <Sector
          cx={cx}
          cy={cy}
          startAngle={startAngle}
          endAngle={endAngle}
          innerRadius={outerRadius + 6}
          outerRadius={outerRadius + 10}
          fill={fill}
        />
        <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" />
        <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none" />
        <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} textAnchor={textAnchor} fill="#333">{`$${value.toFixed(2)}`}</text>
        <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} dy={18} textAnchor={textAnchor} fill="#999">
          {`(Rate ${(percent * 100).toFixed(2)}%)`}
        </text>
      </g>
    );
  };

  return (
    <div className="financial-analysis-page">
      <Box className="header">
        <Typography variant="h4" className="page-title">Financial Analysis</Typography>
        <Box className="date-range">
          <LocalizationProvider dateAdapter={AdapterDateFns}>
            <DatePicker
              label="Start Date"
              value={startDate}
              onChange={(newValue) => setStartDate(newValue)}
              renderInput={(params) => <TextField {...params} size="small" />}
            />
            <DatePicker
              label="End Date"
              value={endDate}
              onChange={(newValue) => setEndDate(newValue)}
              renderInput={(params) => <TextField {...params} size="small" />}
            />
          </LocalizationProvider>
        </Box>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={9}>
          <Paper className="chart-paper">
            <Typography variant="h6">Income Analysis</Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={incomeData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="income" stroke="#8884d8" />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
        <Grid item xs={12} md={3}>
          <Paper className="category-paper">
            <Typography variant="h6">Income Categories</Typography>
            {incomeCategories.map(category => (
              <Button
                key={category}
                variant={selectedIncomeCategory === category ? 'contained' : 'outlined'}
                onClick={() => setSelectedIncomeCategory(category)}
                fullWidth
              >
                {category}
              </Button>
            ))}
          </Paper>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Paper className="chart-paper">
            <Typography variant="h6">Expense Analysis</Typography>
            <ResponsiveContainer width="100%" height={400}>
              <PieChart>
                <Pie
                  activeIndex={activeIndex}
                  activeShape={renderActiveShape}
                  data={expenseData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  onMouseEnter={onPieEnter}
                >
                  {expenseData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>
      </Grid>
    </div>
  );
};

export default FinancialAnalysisPage;