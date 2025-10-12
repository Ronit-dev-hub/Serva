// Demo data generator for testing the investment visualization
export const generateDemoInvestmentData = (selectedPeriod, selectedCategory) => {
  const periodMonths = {
    '3 Months': 3,
    '6 Months': 6,
    '12 Months': 12,
    '24 Months': 24
  };

  const months = periodMonths[selectedPeriod] || 6;
  const endDate = new Date();
  const startDate = new Date();
  startDate.setMonth(endDate.getMonth() - months);

  // Generate sample line chart data
  const lineChartData = [];
  const totalWeeks = Math.ceil(months * 4.33);
  
  for (let i = 0; i <= totalWeeks; i++) {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + (i * 7));
    
    if (date > endDate) break;
    
    // Generate progressive investment values with some volatility
    const baseValue = (i / totalWeeks) * 50000; // Base growth
    const volatility = Math.sin(i * 0.3) * 5000; // Some ups and downs
    const categoryMultiplier = selectedCategory === 'All Categories' || selectedCategory === 'all' ? 1 : 0.7;
    
    lineChartData.push({
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      value: Math.max(0, (baseValue + volatility) * categoryMultiplier)
    });
  }

  // Generate sample pie chart data
  const pieChartData = [
    { name: 'Stocks', value: 25000 },
    { name: 'Business', value: 15000 },
    { name: 'Real Estate', value: 35000 },
    { name: 'Debt', value: 10000 }
  ];

  return { lineChartData, pieChartData };
};