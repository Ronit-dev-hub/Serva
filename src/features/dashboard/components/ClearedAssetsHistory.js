import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  IconButton,
  Card,
  CardContent,
  Grid,
} from '@mui/material';
import { ArrowBack as ArrowBackIcon } from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { getTransactions } from '../../../api/transactions';

const ClearedAssetsHistory = ({ transactions }) => {
  const [clearedAssets, setClearedAssets] = useState([]);

  useEffect(() => {
    const filterAssets = () => {
      try {
        const assetData = {};

        if (transactions) {
          // First pass: process investments
          transactions.forEach(transaction => {
            if (transaction.causeClass === 'Investment') {
              const category = transaction.investmentCategory;
              const assetName = transaction.stockName || transaction.businessName || transaction.propertyName;
              if (!assetData[assetName]) {
                assetData[assetName] = {
                  name: assetName,
                  totalInvestment: 0,
                  totalRedemption: 0,
                  totalQuantity: 0,
                  category: category,
                };
              }
              const amount = parseFloat(transaction.amount) || 0;
              const quantity = parseFloat(transaction.quantity) || 0;
              if (category === 'Real Estate') {
                assetData[assetName].totalInvestment = amount;
              } else if (category !== 'Debt') {
                assetData[assetName].totalInvestment += amount;
                assetData[assetName].totalQuantity += quantity;
              }
            }
          });

          // Second pass: process redemptions
          transactions.forEach(transaction => {
            if (transaction.causeClass === 'Investment Redemption') {
              const category = transaction.investmentCategory;
              const assetName = transaction.stockName || transaction.businessName || transaction.property;
              if (assetData[assetName]) {
                const amount = parseFloat(transaction.amount) || 0;
                const quantity = parseFloat(transaction.quantity) || 0;
                if (category === 'Real Estate') {
                  assetData[assetName].totalRedemption = amount;
                } else if (category !== 'Debt') {
                  assetData[assetName].totalRedemption += amount;
                  assetData[assetName].totalQuantity -= quantity;
                }
              }
            }
          });
        }

        const cleared = Object.values(assetData).filter(asset => {
          if (asset.category === 'Real Estate') {
            return asset.totalInvestment > 0 && asset.totalRedemption > 0;
          }
          return asset.totalQuantity === 0 && asset.totalInvestment > 0;
        });
        setClearedAssets(cleared);
      } catch (error) {
        console.error('Error filtering transactions:', error);
      }
    };

    filterAssets();
  }, [transactions]);

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
        <IconButton component={Link} to="/investments">
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="h4" sx={{ ml: 1 }}>
          Cleared Assets History
        </Typography>
      </Box>

      {clearedAssets.length > 0 ? (
        clearedAssets.map((asset, index) => {
          const profitLoss = asset.totalRedemption - asset.totalInvestment;
          const isProfit = profitLoss >= 0;

          return (
            <Card key={index} sx={{ mb: 2 }}>
              <CardContent>
                <Grid container justifyContent="space-between" alignItems="center">
                  <Grid item>
                    <Typography variant="h6">{asset.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {asset.category}
                    </Typography>
                  </Grid>
                  <Grid item>
                    <Typography
                      variant="h6"
                      align="right"
                      sx={{ color: isProfit ? 'green' : 'red' }}
                    >
                      {isProfit ? 'Profit' : 'Loss'}: ₹{Math.abs(profitLoss).toLocaleString('en-IN')}
                    </Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          );
        })
      ) : (
        <Typography>No cleared assets found.</Typography>
      )}
    </Box>
  );
};

export default ClearedAssetsHistory;