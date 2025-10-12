import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip, IconButton } from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { styled } from '@mui/system';
import { getAccounts } from '../../../api/accounts';
import { getTransactions } from '../../../api/transactions';
import { getUserProfile as getUser } from '../../../api/user';
import { formatCurrency } from '../../../currencies';

// Enhanced curved boxes with different colors based on content type
const CurvedBox = styled(Chip)(({ variant = 'default' }) => {
  const variants = {
    default: {
      backgroundColor: '#f5f5f5',
      borderColor: '#e0e0e0',
      color: '#333'
    },
    date: {
      backgroundColor: '#e3f2fd',
      borderColor: '#bbdefb',
      color: '#1976d2'
    },
    income: {
      backgroundColor: '#e8f5e8',
      borderColor: '#c8e6c9',
      color: '#2e7d32'
    },
    expense: {
      backgroundColor: '#ffebee',
      borderColor: '#ffcdd2',
      color: '#d32f2f'
    },
    transfer: {
      backgroundColor: '#e3f2fd',
      borderColor: '#bbdefb',
      color: '#1976d2'
    },
    category: {
      backgroundColor: '#fff3e0',
      borderColor: '#ffcc02',
      color: '#f57c00'
    },
    notes: {
      backgroundColor: 'rgba(0,0,0,0.02)',
      borderColor: 'rgba(0,0,0,0.1)',
      color: '#666'
    }
  };
  
  const style = variants[variant] || variants.default;
  
  return {
    backgroundColor: style.backgroundColor,
    borderRadius: '16px',
    border: `1px solid ${style.borderColor}`,
    color: style.color,
    fontWeight: '500',
    fontSize: '0.875rem',
    height: 'auto',
    minHeight: '24px',
    '& .MuiChip-label': {
      padding: '4px 8px',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      maxWidth: '200px'
    },
    transition: 'all 0.2s ease-in-out',
    '&:hover': {
      transform: 'translateY(-1px)',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
    }
  };
});

const ScrollableContainer = styled(Box)({
  flex: 1,
  overflowY: 'auto',
  '&::-webkit-scrollbar': {
    width: '8px',
  },
  '&::-webkit-scrollbar-track': {
    background: '#f1f1f1',
    borderRadius: '4px',
  },
  '&::-webkit-scrollbar-thumb': {
    background: '#c1c1c1',
    borderRadius: '4px',
    '&:hover': {
      background: '#a8a8a8',
    },
  },
});

const AnimatedTableRow = styled(TableRow)({
  transition: 'all 0.2s ease-in-out',
  '&:hover': {
    backgroundColor: '#f8f9fa',
    transform: 'scale(1.01)',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
  }
});

const AccountDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [account, setAccount] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [userCurrency, setUserCurrency] = useState('INR');

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Get user currency, accounts and transactions
        const user = await getUser();
        if (user && user.currency) {
          setUserCurrency(user.currency);
        }
        
        const accounts = await getAccounts();
        const allTransactions = await getTransactions();
        
        // Find the account by ID
        const foundAccount = accounts.find(acc => acc.id === id);
        if (!foundAccount) {
          // If account not found, redirect to accounts page
          navigate('/accounts');
          return;
        }
        
        setAccount(foundAccount);
        
        // Filter transactions for this account
        // For transfer transactions, check both source and destination
        // For other transactions, check sourceAccount
        const accountTransactions = allTransactions.filter(transaction => {
          if (transaction.type === 'Transfer') {
            return transaction.source === id || transaction.destination === id;
          } else if (transaction.causeClass === 'Investment Redemption') {
            // For investment redemption, check depositTo field
            return transaction.depositTo === id || transaction.sourceAccount === id;
          } else {
            return transaction.sourceAccount === id;
          }
        }).map(transaction => ({
          ...transaction,
          // Attach accounts data for use in getPayeePayer function
          _accounts: accounts
        }));
        
        // Sort transactions by date in descending order (latest first)
        const sortedTransactions = accountTransactions.sort((a, b) =>
          new Date(b.date) - new Date(a.date)
        );
        
        setTransactions(sortedTransactions);
      } catch (error) {
        console.error('Error fetching account details:', error);
      }
    };

    fetchData();
  }, [id, navigate]);

 if (!account) {
    return <Typography>Loading...</Typography>;
  }

  // Format date for display
  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  // Format amount based on transaction type
  const formatAmount = (transaction) => {
    const amount = parseFloat(transaction.amount || 0);
    
    if (transaction.type === 'Transfer') {
      if (transaction.source === id) {
        return `-${formatCurrency(amount, userCurrency).replace(/^[^\d-]*/, '')}`;
      } else {
        return `+${formatCurrency(amount, userCurrency).replace(/^[^\d-]*/, '')}`;
      }
    } else if (transaction.type === 'Expense') {
      return `-${formatCurrency(amount, userCurrency).replace(/^[^\d-]*/, '')}`;
    } else if (transaction.causeClass === 'Investment Redemption') {
      return `+${formatCurrency(amount, userCurrency).replace(/^[^\d-]*/, '')}`;
    } else if (transaction.type === 'Income') {
      return `+${formatCurrency(amount, userCurrency).replace(/^[^\d-]*/, '')}`;
    } else {
      return `+${formatCurrency(amount, userCurrency).replace(/^[^\d-]*/, '')}`;
    }
  };

  // Get payee/payer based on transaction type
  const getPayeePayer = (transaction, accounts) => {
    if (transaction.type === 'Transfer') {
      if (transaction.source === id) {
        // This is an outgoing transfer, show destination account name
        const destinationAccount = accounts.find(acc => acc.id === transaction.destination);
        return destinationAccount ? destinationAccount.name : 'Unknown Account';
      } else {
        // This is an incoming transfer, show source account name
        const sourceAccount = accounts.find(acc => acc.id === transaction.source);
        return sourceAccount ? sourceAccount.name : 'Unknown Account';
      }
    } else if (transaction.type === 'Expense') {
      return transaction.payee || 'N/A';
    } else if (transaction.causeClass === 'Investment Redemption') {
      return transaction.payer || transaction.payor || 'N/A';
    } else {
      return transaction.payer || 'N/A';
    }
  };

  // Get transaction type for styling
  const getTransactionVariant = (transaction) => {
    if (transaction.type === 'Transfer') {
      return 'transfer';
    } else if (transaction.type === 'Expense') {
      return 'expense';
    } else if (transaction.type === 'Income' || transaction.causeClass === 'Investment Redemption') {
      return 'income';
    }
    return 'default';
  };

  // Get amount variant for styling
  const getAmountVariant = (transaction) => {
    const amount = parseFloat(transaction.amount || 0);
    
    if (transaction.type === 'Transfer') {
      return transaction.source === id ? 'expense' : 'income';
    } else if (transaction.type === 'Expense') {
      return 'expense';
    } else {
      return 'income';
    }
  };

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Fixed Account Header */}
      <Box
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          backgroundColor: 'white',
          borderBottom: '2px solid #e0e0e0',
          pb: 2,
          mb: 2
        }}
      >
        {/* Back arrow and Account header */}
        <Box
          display="flex"
          alignItems="center"
          mb={2}
          sx={{
            fontFamily: 'Helvetica, Arial, sans-serif',
            animation: 'fadeInDown 0.6s ease-out'
          }}
        >
          <IconButton 
            onClick={() => navigate('/accounts')}
            sx={{ 
              mr: 2,
              border: '1px solid #e0e0e0',
              '&:hover': {
                backgroundColor: '#f5f5f5'
              }
            }}
          >
            <ArrowBack />
          </IconButton>
          <Box
            display="flex"
            justifyContent="space-between"
            alignItems="center"
            sx={{ flex: 1 }}
          >
          <Typography
            variant="h4"
            component="h1"
            sx={{
              fontWeight: 'bold',
              fontFamily: 'Helvetica, Arial, sans-serif',
              background: 'linear-gradient(45deg, #1976d2, #42a5f5)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}
          >
            {account.name}
          </Typography>
          <Box sx={{ textAlign: 'right' }}>
            <Typography
              variant="h4"
              component="h1"
              sx={{
                fontWeight: 'bold',
                fontFamily: 'Helvetica, Arial, sans-serif',
                color: parseFloat(account.balance || 0) >= 0 ? '#2e7d32' : '#d32f2f'
              }}
            >
              {formatCurrency(parseFloat(account.balance || 0), userCurrency)}
            </Typography>
            <Chip 
              label={account.type}
              sx={{
                mt: 1,
                borderRadius: '12px',
                bgcolor: '#e3f2fd',
                color: '#1976d2',
                fontWeight: '500'
              }}
            />
          </Box>
        </Box>
        </Box>
      </Box>
      
      {/* Scrollable Transactions Section */}
      <ScrollableContainer>
        <TableContainer 
          component={Paper} 
          sx={{ 
            border: '2px solid #e0e0e0',
            borderRadius: '12px',
            overflow: 'hidden',
            animation: 'fadeInUp 0.6s ease-out'
          }}
        >
          <Table stickyHeader>
            <TableHead>
              <TableRow sx={{ '& th': { backgroundColor: '#f8f9fa', fontWeight: 'bold', fontSize: '1rem' } }}>
                <TableCell>Date</TableCell>
                <TableCell>Category</TableCell>
                <TableCell>Payee/Payer</TableCell>
                <TableCell>Notes</TableCell>
                <TableCell>Amount</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {transactions.map((transaction, index) => (
                <AnimatedTableRow 
                  key={transaction.id || `${transaction.date}-${index}`}
                  sx={{
                    animation: `fadeInUp 0.4s ease-out ${index * 0.05}s both`
                  }}
                >
                  <TableCell>
                    <CurvedBox variant="date" label={formatDate(transaction.date)} size="small" />
                  </TableCell>
                  <TableCell>
                    <CurvedBox 
                      variant={getTransactionVariant(transaction)}
                      label={transaction.type === 'Transfer' ? 'Transfer' : (transaction.causeClass || transaction.type || 'N/A')}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <CurvedBox 
                      variant="default" 
                      label={getPayeePayer(transaction, transaction._accounts)}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <CurvedBox 
                      variant="notes" 
                      label={transaction.notes || 'N/A'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <CurvedBox 
                      variant={getAmountVariant(transaction)} 
                      label={formatAmount(transaction)}
                      size="small"
                    />
                  </TableCell>
                </AnimatedTableRow>
              ))}
              {transactions.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} sx={{ textAlign: 'center', py: 4 }}>
                    <Typography variant="body1" color="text.secondary">
                      No transactions found for this account
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </ScrollableContainer>
      
      {/* CSS Animations */}
      <style jsx>{`
        @keyframes fadeInDown {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </Box>
  );
};

export default AccountDetails;