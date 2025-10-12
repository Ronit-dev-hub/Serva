import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Typography,
  Modal,
  Backdrop,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  ListItemSecondaryAction,
  Paper,
  Grid,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Divider,
  LinearProgress,
  Tooltip,
  Fab
} from '@mui/material';
import {
  Add,
  AccountBalance,
  Wallet,
  TrendingUp,
  MoreVert,
  Edit,
  Delete,
  Visibility,
  AttachMoney,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import AddAccountForm from './AddAccountForm';
import { formatCurrency } from '../../../currencies';
import { getAccounts } from '../../../api/accounts';
import { getUserProfile } from '../../../api/user';

const AccountsView = () => {
  const [openAddAccount, setOpenAddAccount] = useState(false);
  const [accounts, setAccounts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedAccountId, setSelectedAccountId] = useState(null);
  const [userCurrency, setUserCurrency] = useState('INR');
  const navigate = useNavigate();

  const fetchAccountsAndUser = async () => {
    setIsLoading(true);
    try {
      const [storedAccounts, user] = await Promise.all([
        getAccounts(),
        getUserProfile()
      ]);
      setAccounts(storedAccounts);
      if (user && user.currency) {
        setUserCurrency(user.currency);
      }
    } catch (error) {
      console.error("Failed to fetch accounts or user profile:", error);
      // Optionally, set an error state to show in the UI
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAccountsAndUser();
  }, []);

  const handleOpenAddAccount = () => {
    setOpenAddAccount(true);
  };

  const handleCloseAddAccount = () => {
    setOpenAddAccount(false);
  };

  const handleAccountAdded = () => {
    // Refetch accounts after a new one is added
    fetchAccountsAndUser();
    handleCloseAddAccount();
  }


  const handleMenuClick = (event, accountId) => {
    setAnchorEl(event.currentTarget);
    setSelectedAccountId(accountId);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedAccountId(null);
  };

  const handleViewDetails = (account) => {
    navigate(`/account/${account.id}`);
  };

  const calculateTotalBalance = () => {
    return accounts.reduce(
      (sum, account) => sum + parseFloat(account.balance || 0),
      0
    );
  };

  const totalBalance = calculateTotalBalance();

  const getAccountIcon = (type) => {
    switch (type) {
      case 'Bank account':
        return <AccountBalance />;
      case 'Cash in hand':
        return <Wallet />;
      case 'Demat account':
        return <TrendingUp />;
      case 'E-Wallet':
        return <Wallet />;
      default:
        return <AttachMoney />;
    }
  };

  const formatAccountCurrency = (amount) => {
    return formatCurrency(amount, userCurrency);
  };

  return (
    <Box>
      {/* Header */}
      <Box mb={3}>
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          Accounts Overview
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={4}>
            <Paper sx={{ p: 2, bgcolor: 'success.light' }}>
              <Typography variant="subtitle2" color="success.contrastText">
                Total Balance
              </Typography>
              <Typography variant="h5" fontWeight="bold" color="success.contrastText">
                {formatCurrency(totalBalance, userCurrency)}
              </Typography>
            </Paper>
          </Grid>
        </Grid>
      </Box>

      {isLoading ? (
        <LinearProgress />
      ) : (
        <>
          {/* Accounts Section */}
          {accounts.length > 0 && (
            <Box mb={4}>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
                <AccountBalance sx={{ mr: 1 }} />
                Accounts
              </Typography>
              <Paper>
                <List>
                  {accounts.map((account, index) => (
                    <React.Fragment key={account.id}>
                      <ListItem
                        onClick={() => handleViewDetails(account)}
                        sx={{
                          cursor: 'pointer',
                          '&:hover': {
                            bgcolor: 'action.hover'
                          }
                        }}
                      >
                        <ListItemIcon>
                          {getAccountIcon(account.type)}
                        </ListItemIcon>
                        <ListItemText
                          primary={
                            <Typography variant="subtitle1" fontWeight="medium">
                              {account.name}
                            </Typography>
                          }
                          secondaryTypographyProps={{ component: 'div' }}
                          secondary={
                            <Box display="flex" alignItems="center" gap={1}>
                              <Chip
                                label={account.type}
                                size="small"
                                variant="outlined"
                              />
                              {account.notes && (
                                <Typography variant="body2" color="textSecondary" component="span">
                                  • {account.notes}
                                </Typography>
                              )}
                            </Box>
                          }
                        />
                        <ListItemSecondaryAction>
                          <Box display="flex" alignItems="center" gap={2}>
                            <Box textAlign="right">
                              <Typography variant="h6" fontWeight="bold">
                                {formatAccountCurrency(parseFloat(account.balance || 0))}
                              </Typography>
                              {account.lastTransaction && (
                                <Typography variant="caption" color="textSecondary">
                                  Last activity: {new Date(account.lastTransaction).toLocaleDateString()}
                                </Typography>
                              )}
                            </Box>
                            <IconButton
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMenuClick(e, account.id);
                              }}
                            >
                              <MoreVert />
                            </IconButton>
                          </Box>
                        </ListItemSecondaryAction>
                      </ListItem>
                      {index < accounts.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              </Paper>
            </Box>
          )}

          {/* Empty State */}
          {accounts.length === 0 && (
            <Paper sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="h6" color="textSecondary" gutterBottom>
                No accounts added yet
              </Typography>
              <Typography variant="body2" color="textSecondary" mb={3}>
                Start by adding your bank accounts to track your finances
              </Typography>
              <Box display="flex" justifyContent="center" gap={2}>
                <Button
                  variant="contained"
                  startIcon={<AccountBalance />}
                  onClick={handleOpenAddAccount}
                >
                  Add Account
                </Button>
              </Box>
            </Paper>
          )}
        </>
      )}

      {/* Floating Action Buttons */}
      <Box
        sx={{
          position: 'fixed',
          bottom: 725,
          right: 21,
          display: 'flex',
          flexDirection: 'column',
          gap: 2
        }}
      >
        <Tooltip title="Add Account" placement="left">
          <Fab
            color="primary"
            onClick={handleOpenAddAccount}
          >
            <Add />
          </Fab>
        </Tooltip>
      </Box>

      {/* Account Actions Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={() => {
          const account = accounts.find(a => a.id === selectedAccountId);
          handleViewDetails(account);
          handleMenuClose();
        }}>
          <ListItemIcon>
            <Visibility fontSize="small" />
          </ListItemIcon>
          View Details
        </MenuItem>
        <MenuItem onClick={handleMenuClose}>
          <ListItemIcon>
            <Edit fontSize="small" />
          </ListItemIcon>
          Edit
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleMenuClose} sx={{ color: 'error.main' }}>
          <ListItemIcon>
            <Delete fontSize="small" color="error" />
          </ListItemIcon>
          Delete
        </MenuItem>
      </Menu>

      {/* Add Account Modal */}
      <Modal
        open={openAddAccount}
        onClose={handleCloseAddAccount}
        closeAfterTransition
        BackdropComponent={Backdrop}
        BackdropProps={{
          timeout: 500,
          sx: { backdropFilter: 'blur(5px)' },
        }}
      >
        <AddAccountForm onClose={handleCloseAddAccount} onAccountAdded={handleAccountAdded} />
      </Modal>

    </Box>
  );
};

export default AccountsView;