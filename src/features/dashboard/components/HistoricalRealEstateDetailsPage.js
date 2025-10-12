import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  IconButton,
  Paper,
  Grid,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Collapse,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  ExpandMore as ExpandMoreIcon
} from '@mui/icons-material';
import { getHistoricalAssets } from '../../../api/assets';
import { getTransactions } from '../../../api/transactions';

const HistoricalRealEstateDetailsPage = () => {
  const { propertyName } = useParams();
  const navigate = useNavigate();
  const [propertyDetails, setPropertyDetails] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const fetchPropertyData = async () => {
      try {
        const historicalAssets = await getHistoricalAssets();
        const allTransactions = await getTransactions();

        const propertyAsset = historicalAssets.find(
          asset => asset.category === 'Real Estate' && asset.propertyName === propertyName
        );

        if (propertyAsset) {
          setPropertyDetails({
            name: propertyAsset.propertyName,
            value: parseFloat(propertyAsset.value),
            purchasedFrom: propertyAsset.sellerName,
            address: propertyAsset.address,
            dimensions: propertyAsset.dimensions,
            originalDate: propertyAsset.originalDate,
            notes: propertyAsset.notes
          });

          const propertyTransactions = allTransactions.filter(
            t => (t.causeClass === 'Investment Redemption' && t.property === propertyName) ||
                 (t.causeClass === 'Dividend' && t.dividendCategory === 'Real estate' && t.property === propertyName)
          );

          const buyTransaction = {
            date: propertyAsset.originalDate,
            category: 'Buy',
            amount: parseFloat(propertyAsset.value),
            notes: 'Initial historical investment',
            isOriginal: true
          };

          const allPropertyTransactions = [buyTransaction, ...propertyTransactions.map(t => ({
            date: t.date,
            category: t.causeClass === 'Investment Redemption' ? 'Sell' : 'Rent',
            amount: parseFloat(t.amount),
            notes: t.notes || ''
          }))];

          allPropertyTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
          setTransactions(allPropertyTransactions);
        }
      } catch (error) {
        console.error('Error fetching historical real estate details:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPropertyData();
  }, [propertyName]);
  
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const handleToggle = () => {
    setOpen(!open);
  };

  if (loading) {
    return <Typography>Loading...</Typography>;
  }

  if (!propertyDetails) {
    return <Typography>Property not found</Typography>;
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* Header with back arrow */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <IconButton
          onClick={() => navigate('/investments')}
          sx={{ mr: 2 }}
        >
          <ArrowBackIcon />
        </IconButton>
      </Box>

      {/* Property Details Card */}
      <Box sx={{
        border: '2px solid #000',
        p: 3,
        mb: 3
      }}>
        <Box sx={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 20,
          mb: 3
        }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              {propertyDetails.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {propertyDetails.address}
            </Typography>
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              ₹{propertyDetails.value.toLocaleString('en-IN')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Original Value
            </Typography>
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              {propertyDetails.dimensions}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Dimensions
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Collapsible Details Section */}
      <Box sx={{ border: '1px solid #ccc', borderRadius: '4px', p: 2, mt: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }} onClick={handleToggle}>
          <Typography variant="body1">Details</Typography>
          <IconButton size="small">
            <ExpandMoreIcon sx={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
          </IconButton>
        </Box>
        <Collapse in={open}>
          <Box sx={{ mt: 2 }}>
            <Typography variant="body1"><strong>Purchased From:</strong> {propertyDetails.purchasedFrom || 'N/A'}</Typography>
            <Typography variant="body1"><strong>Original Date:</strong> {formatDate(propertyDetails.originalDate)}</Typography>
            <Typography variant="body1"><strong>Notes:</strong> {propertyDetails.notes || 'No notes provided.'}</Typography>
          </Box>
        </Collapse>
      </Box>

      {/* Transactions Table */}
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
            {transactions.map((transaction, index) => (
              <TableRow key={index} sx={{ '& td': { border: '1px solid #000' } }}>
                <TableCell>{formatDate(transaction.date)}</TableCell>
                <TableCell>
                  {transaction.isOriginal && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      Original investment
                    </Typography>
                  )}
                  <Chip
                    label={transaction.category}
                    size="small"
                    sx={{
                      borderRadius: '16px',
                      bgcolor: transaction.category === 'Buy' ? '#e8f5e8' : transaction.category === 'Sell' ? '#fff3e0' : '#e3f2fd',
                      color: transaction.category === 'Buy' ? '#2e7d32' : transaction.category === 'Sell' ? '#f57c00' : '#0d47a1'
                    }}
                  />
                </TableCell>
                <TableCell>₹{transaction.amount.toLocaleString('en-IN')}</TableCell>
                <TableCell>{transaction.notes}</TableCell>
              </TableRow>
            ))}
            {transactions.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} sx={{ textAlign: 'center', py: 4 }}>
                  No transactions found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default HistoricalRealEstateDetailsPage;