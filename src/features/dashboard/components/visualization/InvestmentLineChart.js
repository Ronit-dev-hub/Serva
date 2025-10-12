import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Box, Typography, Paper } from '@mui/material';

const InvestmentLineChart = ({ data, selectedCategory, categories }) => {
  const formatCurrency = (value) => {
    if (value >= 100000) {
      return `₹${(value / 100000).toFixed(1)}L`;
    } else if (value >= 1000) {
      return `₹${(value / 1000).toFixed(0)}k`;
    }
    return `₹${value.toFixed(0)}`;
  };

  const getLineColor = () => {
    const category = categories?.find(cat => cat.name === selectedCategory);
    return category?.color || '#4CAF50';
  };

  const getCategoryLabel = () => {
    const category = categories?.find(cat => cat.name === selectedCategory);
    return category?.label || selectedCategory;
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <Paper sx={{ 
          p: 2, 
          border: '2px solid #000',
          borderRadius: 2,
          backgroundColor: 'white',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
        }}>
          <Typography variant="body2" sx={{ fontWeight: 'bold', mb: 0.5 }}>
            {label}
          </Typography>
          <Typography variant="body2" sx={{ 
            color: payload[0].stroke,
            fontWeight: 'medium'
          }}>
            {getCategoryLabel()}: {formatCurrency(payload[0].value)}
          </Typography>
        </Paper>
      );
    }
    return null;
  };

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart 
        data={data}
        margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
      >
        <CartesianGrid 
          strokeDasharray="2 2" 
          stroke="#e0e0e0" 
          strokeWidth={1}
          horizontal={true}
          vertical={false}
        />
        <XAxis 
          dataKey="date" 
          stroke="#666" 
          fontSize={11}
          tickLine={false}
          axisLine={{ stroke: '#e0e0e0', strokeWidth: 1 }}
          tick={{ fill: '#666' }}
        />
        <YAxis 
          stroke="#666" 
          fontSize={11} 
          tickFormatter={formatCurrency}
          tickLine={false}
          axisLine={{ stroke: '#e0e0e0', strokeWidth: 1 }}
          tick={{ fill: '#666' }}
          width={60}
        />
        <Tooltip content={<CustomTooltip />} />
        <Line 
          type="monotone" 
          dataKey="value" 
          stroke={getLineColor()} 
          strokeWidth={4}
          dot={{ 
            fill: getLineColor(), 
            strokeWidth: 2, 
            r: 5,
            stroke: 'white'
          }}
          activeDot={{ 
            r: 7, 
            stroke: getLineColor(),
            strokeWidth: 3,
            fill: 'white'
          }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default InvestmentLineChart;