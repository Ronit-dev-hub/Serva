import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Modal
} from '@mui/material';
import {
  Visibility as EyeIcon,
  History as HistoryIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { getProcessedInvestmentData } from '../../../api/transactions';
import { addHistoricalAsset } from '../../../api/assets';
import HistoricalInvestmentForm from '../../transactions/components/HistoricalInvestmentForm';

const InvestmentsView = ({ transactions: propTransactions, onAddTransaction }) => {
  const navigate = useNavigate();
  const [investmentData, setInvestmentData] = useState({
    businessInvestments: [],
    stocksInvestments: [],
    realEstateInvestments: [],
    debtInvestments: [],
    categoryTotals: { business: 0, stocks: 0, realEstate: 0, debt: 0 },
    totalInvested: 0
  });
  const [showHistoricalForm, setShowHistoricalForm] = useState(false);
  const [allInvestments, setAllInvestments] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getProcessedInvestmentData();
        setInvestmentData(data);
        
        // Flatten all investments into a single array for the table
        const flatInvestments = [
          ...data.businessInvestments.map(inv => ({ ...inv, type: 'Business', route: `/investments/business/${inv.name}` })),
          ...data.stocksInvestments.map(inv => ({ ...inv, type: 'Stocks/Bonds/ETF', route: `/investments/stock/${inv.name}` })),
          ...data.realEstateInvestments.map(inv => ({ 
            ...inv, 
            type: 'Real Estate', 
            route: inv.isHistorical ? `/investments/historical-real-estate/${inv.name}` : `/investments/real-estate/${inv.name}`,
            totalAmount: inv.value,
            avgBuyPrice: inv.value,
            totalQuantity: 1
          })),
          ...data.debtInvestments.map(inv => ({ 
            ...inv, 
            name: inv.debtName || inv.payee,
            type: 'Debt', 
            route: `/investments/debt/${inv.debtId}`,
            totalAmount: inv.toReceive,
            avgBuyPrice: inv.toReceive,
            totalQuantity: 1
          }))
        ];
        setAllInvestments(flatInvestments);
      } catch (error) {
        console.error('Error fetching investment data:', error);
      }
    };
    fetchData();
  }, []);

  const handleSaveHistoricalInvestment = async (assetData) => {
    try {
      await addHistoricalAsset(assetData);
      const data = await getProcessedInvestmentData();
      setInvestmentData(data);
      
      // Update flattened investments
      const flatInvestments = [
        ...data.businessInvestments.map(inv => ({ ...inv, type: 'Business', route: `/investments/business/${inv.name}` })),
        ...data.stocksInvestments.map(inv => ({ ...inv, type: 'Stocks/Bonds/ETF', route: `/investments/stock/${inv.name}` })),
        ...data.realEstateInvestments.map(inv => ({ 
          ...inv, 
          type: 'Real Estate', 
          route: inv.isHistorical ? `/investments/historical-real-estate/${inv.name}` : `/investments/real-estate/${inv.name}`,
          totalAmount: inv.value,
          avgBuyPrice: inv.value,
          totalQuantity: 1
        })),
        ...data.debtInvestments.map(inv => ({ 
          ...inv, 
          name: inv.debtName || inv.payee,
          type: 'Debt', 
          route: `/investments/debt/${inv.debtId}`,
          totalAmount: inv.toReceive,
          avgBuyPrice: inv.toReceive,
          totalQuantity: 1
        }))
      ];
      setAllInvestments(flatInvestments);
      setShowHistoricalForm(false);
    } catch (error) {
      console.error('Error saving historical investment:', error);
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      {/* Header Section */}
      <Box sx={{ 
        border: '2px solid #000', 
        p: 2, 
        mb: 3,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            Total Invested: ₹{investmentData.totalInvested.toFixed(2)}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <IconButton 
            onClick={() => navigate('/investments/visualize')}
            sx={{ border: '1px solid #000' }}
          >
            <EyeIcon />
          </IconButton>
          <Button 
            variant="outlined" 
            sx={{ border: '2px solid #000', color: '#000' }}
            onClick={() => setShowHistoricalForm(true)}
          >
            Add Historical Investment
          </Button>
          <IconButton 
            onClick={() => navigate('/investments/history')}
            sx={{ border: '1px solid #000' }}
          >
            <HistoryIcon />
          </IconButton>
        </Box>
      </Box>

      {/* Investments Table */}
      <TableContainer component={Paper} sx={{ border: '2px solid #000' }}>
        <Table>
          <TableHead>
            <TableRow sx={{ '& th': { border: '1px solid #000', fontWeight: 'bold' } }}>
              <TableCell>Investment</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Amount</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {allInvestments.map((investment, index) => (
              <TableRow 
                key={index} 
                sx={{ 
                  '& td': { border: '1px solid #000' },
                  cursor: 'pointer',
                  '&:hover': { backgroundColor: '#f5f5f5' }
                }}
                onClick={() => navigate(investment.route)}
              >
                <TableCell>{investment.name}</TableCell>
                <TableCell>
                  <Chip 
                    label={investment.type} 
                    size="small"
                    sx={{ 
                      borderRadius: '16px',
                      bgcolor: investment.type === 'Business' ? '#e8f5e8' : 
                               investment.type === 'Stocks/Bonds/ETF' ? '#e3f2fd' :
                               investment.type === 'Real Estate' ? '#fff3e0' : '#ffe8e8',
                      color: investment.type === 'Business' ? '#2e7d32' : 
                             investment.type === 'Stocks/Bonds/ETF' ? '#1976d2' :
                             investment.type === 'Real Estate' ? '#f57c00' : '#d32f2f'
                    }}
                  />
                </TableCell>
                <TableCell>₹{(investment.totalAmount || 0).toFixed(2)}</TableCell>
              </TableRow>
            ))}
            {allInvestments.length === 0 && (
              <TableRow>
                <TableCell colSpan={3} sx={{ textAlign: 'center', py: 4 }}>
                  No investments found
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Add Investment Modal */}
      <Modal
        open={showHistoricalForm}
        onClose={() => setShowHistoricalForm(false)}
        BackdropProps={{
          style: {
            backdropFilter: 'blur(5px)',
          },
        }}
      >
        <Box sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 600,
          bgcolor: 'background.paper',
          border: '2px solid #000',
          boxShadow: 24,
          p: 4,
          maxHeight: '90vh',
          overflowY: 'auto'
        }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Add Historical Investment
          </Typography>
          
          <HistoricalInvestmentForm
            onSave={handleSaveHistoricalInvestment}
            onCancel={() => setShowHistoricalForm(false)}
          />
        </Box>
      </Modal>
    </Box>
  );
};

export default InvestmentsView;