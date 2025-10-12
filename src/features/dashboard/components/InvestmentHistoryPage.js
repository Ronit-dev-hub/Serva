import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Card,
  CardContent,
  Grid,
} from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { getTransactions } from '../../../api/transactions';
import { getHistoricalAssets } from '../../../api/assets';

const InvestmentHistoryPage = ({ transactions: propTransactions }) => {
  const [redeemedInvestments, setRedeemedInvestments] = useState([]);
  const [localTransactions, setLocalTransactions] = useState([]);
  const [historicalAssets, setHistoricalAssets] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (!propTransactions) {
          const fetchedTransactions = await getTransactions();
          setLocalTransactions(fetchedTransactions);
        }
        const fetchedHistoricalAssets = await getHistoricalAssets();
        setHistoricalAssets(fetchedHistoricalAssets || []);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchData();
  }, [propTransactions]);

  const transactions = propTransactions || localTransactions;

  useEffect(() => {
    const processRedeemedInvestments = () => {
      if (!transactions) return;

      const assetData = {};
      const dividendData = {};

      // Process historical assets first
      historicalAssets.forEach(asset => {
        const amount = parseFloat(asset.amount || asset.value) || 0;
        const assetName = asset.stockName || asset.businessName || asset.propertyName || asset.debtName;
        
        if (assetName && asset.category) {
          assetData[assetName] = {
            name: assetName,
            category: asset.category,
            totalInvestment: amount,
            totalRedemption: 0,
            totalQuantity: parseFloat(asset.quantity) || 0,
            isHistorical: true,
            lender: asset.borrowerName || asset.sellerName,
            principal: asset.category === 'Debt' ? amount : 0,
            // For historical assets, check if they have receivedTillNow (indicating partial/full redemption)
            receivedTillNow: parseFloat(asset.receivedTillNow) || 0,
          };
        }
      });

      // Process regular transactions
      transactions.forEach(transaction => {
        if (transaction.causeClass === 'Investment') {
          const category = transaction.investmentCategory;
          const assetName = transaction.stockName || transaction.businessName || transaction.propertyName || transaction.debtName;
          
          if (assetName && category) {
            if (!assetData[assetName]) {
              assetData[assetName] = {
                name: assetName,
                category: category,
                totalInvestment: 0,
                totalRedemption: 0,
                totalQuantity: 0,
                isHistorical: false,
                lender: transaction.payee,
                principal: 0,
                debtId: transaction.id,
              };
            }
            
            const amount = parseFloat(transaction.amount) || 0;
            const quantity = parseFloat(transaction.quantity) || 0;
            
            if (category === 'Real Estate') {
              assetData[assetName].totalInvestment = amount;
            } else if (category === 'Debt') {
              assetData[assetName].totalInvestment += amount;
              assetData[assetName].principal += amount;
              assetData[assetName].debtId = transaction.id;
            } else {
              assetData[assetName].totalInvestment += amount;
              assetData[assetName].totalQuantity += quantity;
            }
          }
        }
        
        if (transaction.causeClass === 'Investment Redemption') {
          const category = transaction.investmentCategory;
          let assetName = transaction.stockName || transaction.businessName || transaction.property || transaction.debtName;
          
          if (category === 'Debt') {
            const debtId = transaction.debtIdentifier;
            if (debtId) {
              // Find asset by debtId
              const matchingAsset = Object.values(assetData).find(asset => asset.debtId === debtId);
              if (matchingAsset) {
                assetName = matchingAsset.name;
              } else {
                // Find the original debt investment
                const debtInvestment = transactions.find(t => 
                  t.causeClass === 'Investment' && 
                  t.investmentCategory === 'Debt' && 
                  t.id === debtId
                );
                if (debtInvestment) {
                  assetName = debtInvestment.debtName || debtInvestment.payee;
                  assetData[assetName] = {
                    name: assetName,
                    category: 'Debt',
                    totalInvestment: parseFloat(debtInvestment.amount) || 0,
                    totalRedemption: 0,
                    totalQuantity: 0,
                    isHistorical: false,
                    lender: debtInvestment.payee,
                    principal: parseFloat(debtInvestment.amount) || 0,
                    debtId: debtId,
                  };
                }
              }
            }
          }
          
          if (assetName && assetData[assetName]) {
            const amount = parseFloat(transaction.amount) || 0;
            const quantity = parseFloat(transaction.quantity) || 0;
            
            if (category === 'Real Estate') {
              assetData[assetName].totalRedemption = amount;
            } else if (category === 'Debt') {
              assetData[assetName].totalRedemption += amount;
            } else {
              assetData[assetName].totalRedemption += amount;
              assetData[assetName].totalQuantity -= quantity;
            }
          }
        }
        
        // Process dividends
        if (transaction.causeClass === 'Dividend') {
          const assetName = transaction.stockName || transaction.businessName || transaction.property;
          if (assetName) {
            if (!dividendData[assetName]) {
              dividendData[assetName] = 0;
            }
            dividendData[assetName] += parseFloat(transaction.amount) || 0;
          }
        }
      });

      // Filter for redeemed investments
      const redeemed = Object.values(assetData).filter(asset => {
        if (asset.category === 'Real Estate') {
          return asset.totalInvestment > 0 && asset.totalRedemption > 0;
        } else if (asset.category === 'Debt') {
          // For debt, show if there's any redemption OR if it's historical with receivedTillNow > 0
          return asset.totalRedemption > 0 || (asset.isHistorical && asset.receivedTillNow > 0);
        }
        return asset.totalQuantity === 0 && asset.totalInvestment > 0;
      }).map(asset => {
        const dividend = dividendData[asset.name] || 0;
        let profitLoss = 0;
        
        if (asset.category === 'Debt') {
          // For debt, profit/loss is redemption amount minus principal
          // Use receivedTillNow for historical assets if totalRedemption is 0
          const actualRedemption = asset.totalRedemption > 0 ? asset.totalRedemption : asset.receivedTillNow;
          profitLoss = actualRedemption - asset.principal;
          // Update totalRedemption for display purposes
          if (asset.totalRedemption === 0 && asset.receivedTillNow > 0) {
            asset.totalRedemption = asset.receivedTillNow;
          }
        } else {
          // For non-debt investments, profit/loss is redemption + dividends minus investment
          profitLoss = (asset.totalRedemption ) - asset.totalInvestment;
        }
        
        return {
          ...asset,
          dividend,
          profitLoss,
        };
      });

      setRedeemedInvestments(redeemed);
    };

    processRedeemedInvestments();
  }, [transactions, historicalAssets]);

  const formatCurrency = (amount) => {
    return `₹${Math.abs(amount).toLocaleString('en-IN')}`;
  };

  const renderInvestmentCard = (investment, index) => {
    const isDebt = investment.category === 'Debt';
    const isProfit = investment.profitLoss >= 0;

    if (isDebt) {
      // Case 2: Debt investment layout
      return (
        <Card key={index} sx={{ mb: 2, border: '1px solid #000' }}>
          <CardContent sx={{ p: 2 }}>
            <Grid container>
              <Grid item xs={8}>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                  {investment.name}
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  Debt
                </Typography>
              </Grid>
              <Grid item xs={4} sx={{ textAlign: 'right' }}>
                <Typography variant="h6" color="text.secondary"  sx={{ fontWeight: 'bold', mb: 0.5 }}>
                  Received: {formatCurrency(investment.totalRedemption)}
                </Typography>
                <Typography variant="body1" color="text.secondary">
                  Lent: {formatCurrency(investment.principal)}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      );
    } else {
      // Case 1: Non-debt investment layout
      return (
        <Card key={index} sx={{ mb: 2, border: '1px solid #000' }}>
          <CardContent sx={{ p: 2 }}>
            <Grid container>
              <Grid item xs={8}>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                  {investment.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  ({investment.category})
                </Typography>
              </Grid>
              <Grid item xs={4} sx={{ textAlign: 'right' }}>
                <Typography 
                  variant="h6" 
                  sx={{ 
                    fontWeight: 'bold', 
                    color: isProfit ? 'green' : 'red',
                    mb: 0.5 
                  }}
                >
                  {isProfit ? 'Profit' : 'Loss'}: {formatCurrency(investment.profitLoss)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Dividend: {formatCurrency(investment.dividend)}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      );
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton component={Link} to="/investments">
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" sx={{ ml: 1 }}>
          Investment History
        </Typography>
      </Box>

      {redeemedInvestments.length > 0 ? (
        redeemedInvestments.map((investment, index) => 
          renderInvestmentCard(investment, index)
        )
      ) : (
        <Typography variant="body1" sx={{ textAlign: 'center', mt: 4 }}>
          No redeemed investments found.
        </Typography>
      )}
    </Box>
  );
};

export default InvestmentHistoryPage;