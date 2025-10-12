import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Typography, IconButton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Grid, Chip } from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { getTransactions } from '../../../api/transactions';
import { getHistoricalAssets } from '../../../api/assets';
import { useCurrency } from '../../../CurrencyContext';

const BusinessDetailsPage = () => {
  const { businessName } = useParams();
  const navigate = useNavigate();
  const { formatAmount } = useCurrency();
  const [businessDetails, setBusinessDetails] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [isHistorical, setIsHistorical] = useState(false);

  useEffect(() => {
    const fetchBusinessData = async () => {
      const allTransactions = await getTransactions();
      const historicalAssets = await getHistoricalAssets();
      
      const businessHistoricalAsset = (historicalAssets || []).find(asset =>
        asset.category === 'Business' && asset.businessName === businessName
      );

      const businessTransactions = allTransactions.filter(t => t.businessName === businessName || t.asset === businessName);
      
      let allBusinessTransactions = [...businessTransactions];

      if (businessHistoricalAsset) {
        setIsHistorical(true);
        const buyTransaction = {
          date: businessHistoricalAsset.originalDate,
          category: 'Buy',
          amount: parseFloat(businessHistoricalAsset.amount || businessHistoricalAsset.totalAmount) || 0,
          quantity: parseFloat(businessHistoricalAsset.quantity) || 0,
          notes: businessHistoricalAsset.notes,
          isOriginal: true,
          causeClass: 'Investment'
        };
        allBusinessTransactions.push(buyTransaction);
      }

      allBusinessTransactions.sort((a, b) => new Date(a.date) - new Date(b.date));

      let totalAmount = 0;
      let totalQuantity = 0;
      let totalDividend = 0;

      allBusinessTransactions.forEach(t => {
        const amount = parseFloat(t.amount) || 0;
        if (t.causeClass === 'Investment') {
          totalAmount += amount;
          if (t.quantity) {
            totalQuantity += parseFloat(t.quantity);
          }
        } else if (t.causeClass === 'Investment Redemption') {
          const redeemedQuantity = parseFloat(t.quantity);
          const avgBuyPrice = totalQuantity > 0 ? totalAmount / totalQuantity : 0;
          const costBasis = avgBuyPrice * redeemedQuantity;
          totalAmount -= costBasis;
          if (t.quantity) {
            totalQuantity -= redeemedQuantity;
          }
        } else if (t.causeClass === 'Dividend') {
          totalDividend += amount;
        }
      });
      
      const finalAvgBuyPrice = totalQuantity > 0 ? totalAmount / totalQuantity : 0;

      const displayTransactions = allBusinessTransactions.reverse();

      setBusinessDetails({
        name: businessName,
        quantity: totalQuantity,
        avgBuyPrice: finalAvgBuyPrice,
        totalInvestmentValue: totalAmount,
        totalDividend: totalDividend,
      });
      setTransactions(displayTransactions);
    };

    fetchBusinessData();
  }, [businessName]);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (!businessDetails) {
    return <Typography>Loading...</Typography>;
  }

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <IconButton onClick={() => navigate('/investments')} sx={{ mr: 2 }}>
          <ArrowBackIcon />
        </IconButton>
      </Box>

      <Box sx={{ border: '2px solid #000', p: 3, mb: 3 }}>
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={4}>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>{businessDetails.name}</Typography>
            {businessDetails.quantity > 0 && <Typography variant="body2" color="text.secondary">({businessDetails.quantity} units)</Typography>}
          </Grid>
          {businessDetails.quantity > 0 &&
            <Grid item xs={4}>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>Avg. Buy Price</Typography>
              <Typography variant="body2" color="text.secondary">{formatAmount(businessDetails.avgBuyPrice)}</Typography>
            </Grid>
          }
          <Grid item xs={4}>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>Total Investment Value</Typography>
            <Typography variant="body2" color="text.secondary">{formatAmount(businessDetails.totalInvestmentValue)}</Typography>
          </Grid>
          <Grid item xs={4}>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>Total Dividend</Typography>
            <Typography variant="body2" color="text.secondary">{formatAmount(businessDetails.totalDividend)}</Typography>
          </Grid>
        </Grid>
      </Box>
      
      <Typography variant="h5" sx={{ mt: 4, mb: 2 }}>Transactions</Typography>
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
            {transactions.map((t, index) => (
              <TableRow key={index} sx={{ '& td': { border: '1px solid #000' } }}>
                <TableCell>{formatDate(t.date)}</TableCell>
                <TableCell>
                  {t.isOriginal && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      Original investment
                    </Typography>
                  )}
                  <Chip
                    label={t.isOriginal ? 'Buy' : (t.causeClass === 'Investment' ? 'Invest' : t.causeClass === 'Investment Redemption' ? 'Divest' : 'Dividend')}
                    size="small"
                    sx={{
                      borderRadius: '16px',
                      bgcolor: t.isOriginal ? '#e8f5e8' : (t.causeClass === 'Investment' ? '#e8f5e8' : t.causeClass === 'Investment Redemption' ? '#fff3e0' : '#e3f2fd'),
                      color: t.isOriginal ? '#2e7d32' : (t.causeClass === 'Investment' ? '#2e7d32' : t.causeClass === 'Investment Redemption' ? '#f57c00' : '#0d47a1')
                    }}
                  />
                </TableCell>
                <TableCell>{formatAmount(t.amount)}</TableCell>
                <TableCell>{t.notes || ''}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default BusinessDetailsPage;