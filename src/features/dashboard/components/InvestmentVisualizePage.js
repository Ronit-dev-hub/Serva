import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { getProcessedInvestmentData } from '../../../api/transactions';
import CategoryButton from './console/CategoryButton';
import InvestmentLineChart from './visualization/InvestmentLineChart';
import InvestmentPieChart from './visualization/InvestmentPieChart';


const InvestmentVisualizePage = () => {
  const navigate = useNavigate();
  const [timeInterval, setTimeInterval] = useState(6);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [chartData, setChartData] = useState([]);
  const [pieData, setPieData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [investmentData, setInvestmentData] = useState(null);

  useEffect(() => {
    fetchData();
  }, [timeInterval, selectedCategory]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await getProcessedInvestmentData();
      setInvestmentData(data);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (investmentData) {
      processInvestmentData();
    }
  }, [investmentData, timeInterval, selectedCategory]);

  const processInvestmentData = () => {
    const { categoryTotals, timeSeriesData } = investmentData;
    
    // Filter time series data based on selected time interval
    const months = timeInterval;
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(endDate.getMonth() - months);
    
    const filteredTimeSeriesData = timeSeriesData.filter(item => {
      const [month, year] = item.date.split(' ');
      const itemDate = new Date(`${month} 1, 20${year}`);
      return itemDate >= startDate;
    }).map(item => {
      let value = 0;
      if (selectedCategory === 'all') {
        value = item.value;
      } else if (selectedCategory === 'Business') {
        value = item.business;
      } else if (selectedCategory === 'Stocks') {
        value = item.stocks;
      } else if (selectedCategory === 'Real Estate') {
        value = item.realEstate;
      } else if (selectedCategory === 'Debt') {
        value = item.debt;
      }
      return { ...item, value };
    });
    
    // Use current categoryTotals for pie chart (matches investment page values)
    const pieChartData = Object.entries(categoryTotals)
      .filter(([_, value]) => value > 0)
      .map(([name, value]) => ({ 
        name: name === 'business' ? 'Business' : 
              name === 'stocks' ? 'Stocks' : 
              name === 'realEstate' ? 'Real Estate' : 'Debt', 
        value 
      }));

    setChartData(filteredTimeSeriesData);
    setPieData(pieChartData);
  };

  const categories = [
    { name: 'all', label: 'All Categories', color: '#4CAF50' },
    { name: 'Stocks', label: 'Stocks', color: '#2196F3' },
    { name: 'Business', label: 'Business', color: '#FF9800' },
    { name: 'Real Estate', label: 'Real Estate', color: '#9C27B0' },
    { name: 'Debt', label: 'Debt', color: '#F44336' }
  ];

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
          onClick={() => navigate('/investments')}
          sx={{ mr: 2, border: '1px solid #000' }}
        >
          <ArrowBack />
        </IconButton>
        <Typography variant="h5" sx={{ fontWeight: 'bold', flexGrow: 1 }}>
          Investment Trends Visualization
        </Typography>
      </Box>

      {/* Investment Value Trends Section */}
      <Paper sx={{ p: 3, border: '2px solid #000', mb: 3, borderRadius: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold', fontSize: '1.25rem' }}>
            Investment Value Trends
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="body2" sx={{ fontWeight: 'medium', color: '#666' }}>
              Time Period
            </Typography>
            <FormControl sx={{ minWidth: 140 }}>
              <Select
                value={timeInterval}
                onChange={(e) => setTimeInterval(e.target.value)}
                sx={{ 
                  border: '2px solid #000',
                  borderRadius: 2,
                  '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                  '& .MuiSelect-select': { py: 1, px: 2, fontWeight: 'medium' }
                }}
                displayEmpty
              >
                <MenuItem value={3}>3 Months</MenuItem>
                <MenuItem value={6}>6 Months</MenuItem>
                <MenuItem value={12}>12 Months</MenuItem>
                <MenuItem value={24}>24 Months</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </Box>

        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Box sx={{ 
              height: 450, 
              border: '1px solid #e0e0e0', 
              borderRadius: 2, 
              p: 2,
              backgroundColor: '#fafafa'
            }}>
              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
                  <Typography>Loading chart data...</Typography>
                </Box>
              ) : (
                <InvestmentLineChart
                  data={chartData}
                  selectedCategory={selectedCategory}
                  categories={categories}
                />
              )}
            </Box>
          </Grid>
          
          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {categories.map(category => (
                <CategoryButton
                  key={category.name}
                  category={category.name}
                  label={category.label}
                  isSelected={selectedCategory === category.name}
                  onClick={() => setSelectedCategory(category.name)}
                  color={category.color}
                />
              ))}
            </Box>
          </Grid>
        </Grid>
      </Paper>

      {/* Capital Distribution Pie Chart */}
      <Paper sx={{ p: 3, border: '2px solid #000', borderRadius: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3, fontSize: '1.25rem' }}>
          Capital Distribution - {timeInterval} Months
        </Typography>
        <Box sx={{ 
          height: 450, 
          border: '1px solid #e0e0e0', 
          borderRadius: 2, 
          p: 2,
          backgroundColor: '#fafafa'
        }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
              <Typography>Loading pie chart data...</Typography>
            </Box>
          ) : (
            <InvestmentPieChart
              data={pieData}
              selectedPeriod={`${timeInterval} Months`}
            />
          )}
        </Box>
      </Paper>
    </Box>
  );
};

export default InvestmentVisualizePage;