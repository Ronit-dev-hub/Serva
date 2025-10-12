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
import { getTransactions } from '../../../api/transactions';
import { useCurrency } from '../../../CurrencyContext';

const RealEstateDetailsPage = () => {
  const { propertyName } = useParams();
  const { formatAmount } = useCurrency();
  const navigate = useNavigate();
  const [propertyDetails, setPropertyDetails] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const fetchPropertyData = async () => {
      try {
        const allTransactions = await getTransactions();
        const propertyTransactions = allTransactions.filter(
          t => t.propertyName === propertyName || (t.causeClass === 'Dividend' && t.dividendCategory === 'Real estate' && t.property === propertyName)
        );

        if (propertyTransactions.length > 0) {
          const investmentTransaction = propertyTransactions.find(t => t.causeClass === 'Investment');
          
          if (investmentTransaction) {
            setPropertyDetails({
              name: propertyName,
              value: parseFloat(investmentTransaction.amount),
              purchasedFrom: investmentTransaction.payee,
              address: investmentTransaction.address,
              dimensions: investmentTransaction.dimensions,
              originalDate: investmentTransaction.date, // Assuming original date is the investment date
            });
          }
          
          const allPropertyTransactions = propertyTransactions.map(t => {
            let category = t.causeClass;
            if (t.causeClass === 'Investment') {
              category = 'Buy';
            } else if (t.causeClass === 'Investment Redemption') {
              category = 'Sell';
            } else if (t.causeClass === 'Dividend' && t.dividendCategory === 'Real estate') {
              category = 'Rent';
            }
            return {
              date: t.date,
              category: category,
              amount: parseFloat(t.amount),
              notes: t.notes || ''
            };
          });

          allPropertyTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
          setTransactions(allPropertyTransactions);
        }
      } catch (error) {
        console.error('Error fetching real estate details:', error);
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
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <IconButton
          onClick={() => navigate('/investments')}
          sx={{ mr: 2 }}
        >
          <ArrowBackIcon />
        </IconButton>
      </Box>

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
              {formatAmount(propertyDetails.value)}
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
            {propertyDetails.originalDate && <Typography variant="body1"><strong>Original Date:</strong> {formatDate(propertyDetails.originalDate)}</Typography>}
          </Box>
        </Collapse>
      </Box>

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
                <TableCell>{formatAmount(transaction.amount)}</TableCell>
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

export default RealEstateDetailsPage;