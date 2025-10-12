import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Drawer,
  IconButton,
  Typography,
  Button,
  Modal,
  Backdrop,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { Routes, Route, useLocation } from 'react-router-dom';
import AddTransactionForm from '../../transactions/components/AddTransactionForm';
import { getUserProfile } from '../../../api/user';
import { getCategories } from '../../../api/categories';
import { getTransactions } from '../../../api/transactions';
import { getAccounts } from '../../../api/accounts';
import ConsoleView from './ConsoleView';
import InvestmentsView from './InvestmentsView';
import DebtView from './DebtView';
import DebtDetailsPage from './DebtDetailsPage';
import DebtHistoryPage from './DebtHistoryPage';
import DebtVisualizePage from './DebtVisualizePage';
import ConsoleVisualizePage from './ConsoleVisualizePage';
import AccountsView from './AccountsView';
import AccountView from './AccountView';
import AccountDetails from './AccountDetails';
import UserAccountView from './UserAccountView';
import FinancialAnalysisPage from './FinancialAnalysisPage';
import StockDetailsPage from './StockDetailsPage';
import BusinessDetailsPage from './BusinessDetailsPage';
import RealEstateDetailsPage from './RealEstateDetailsPage';
import HistoricalRealEstateDetailsPage from './HistoricalRealEstateDetailsPage';
import DebtInvestmentDetailsPage from './DebtInvestmentDetailsPage';
import InvestmentHistoryPage from './InvestmentHistoryPage';
import InvestmentVisualizePage from './InvestmentVisualizePage';
import FeedbackPage from '../../feedback/components/FeedbackPage';
import DocsView from '../../docs/components/DocsView';
import {
  Menu as MenuIcon,
  Dashboard,
  TrendingUp,
  AttachMoney,
  AccountBalance,
  Description,
} from '@mui/icons-material';
import SidebarContainer from '../../../components/Sidebar/SidebarContainer';
import SecurityNotice from '../../../components/SecurityNotice';
import './MainLayout.css';

const MainLayout = ({ children, onLogout, onTransactionAdded }) => {
  const [openAddTransaction, setOpenAddTransaction] = useState(false);
  const [user, setUser] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  // const [dataUpdateKey, setDataUpdateKey] = useState(0); // Removed unused state
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

 const fetchUserAndAccounts = useCallback(async () => {
    try {
      console.log('Fetching user and accounts...');
      const userData = await getUserProfile();
      setUser(userData);
      console.log('User data:', userData);

      const storedAccounts = await getAccounts();
      setAccounts(storedAccounts);
      console.log('Accounts:', storedAccounts);

      const storedCategories = await getCategories();
      setCategories(storedCategories);
      console.log('Categories:', storedCategories);

      console.log('Fetching transactions...');
      const allTransactions = await getTransactions();
      console.log('Fetched transactions:', allTransactions);
      setTransactions(allTransactions);
      console.log('Transactions state updated');
    } catch (error) {
      console.error('Error fetching user and accounts:', error);
    }
  }, []);

  useEffect(() => {
    fetchUserAndAccounts();
  }, [fetchUserAndAccounts]);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleOpenAddTransaction = () => {
    setOpenAddTransaction(true);
  };

  const handleCloseAddTransaction = async (shouldRefresh) => {
    setOpenAddTransaction(false);
    if (shouldRefresh) {
      await fetchUserAndAccounts();
    }
  };

  const handleTransactionAdded = (newTransaction) => {
    setTransactions((prevTransactions) => [...prevTransactions, newTransaction]);
  };

  const navigationItems = [
    { id: 'console', label: 'Console', icon: <Dashboard />, path: '/console' },
    {
      id: 'investments',
      label: 'Investments',
      icon: <TrendingUp />,
      path: '/investments',
    },
    { id: 'debt', label: 'Debt', icon: <AttachMoney />, path: '/debt' },
    {
      id: 'accounts',
      label: 'Accounts',
      icon: <AccountBalance />,
      path: '/accounts',
    },
    { id: 'docs', label: 'Docs', icon: <Description />, path: '/docs' },
  ];

  const isAccountPage = location.pathname === '/account';
  const isDocsPage = location.pathname === '/docs';

  const sidebarContent = (
    <SidebarContainer
      navigationItems={navigationItems}
      userAccounts={accounts}
    />
  );

  return (
    <Box className="main-layout">
      {!isDocsPage && (
        <Box className="sidebar">
          {isMobile ? (
            <Drawer
              variant="temporary"
              open={mobileOpen}
              onClose={handleDrawerToggle}
              ModalProps={{
                keepMounted: true,
              }}
              sx={{
                display: { xs: 'block', sm: 'none' },
                '& .MuiDrawer-paper': {
                  boxSizing: 'border-box',
                  width: 250,
                },
              }}
            >
              {sidebarContent}
            </Drawer>
          ) : (
            sidebarContent
          )}
        </Box>
      )}
      <Box className={`content ${isDocsPage ? 'docs-mode' : ''}`}>
        {isMobile && (
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' } }}
          >
            <MenuIcon />
          </IconButton>
        )}
        <SecurityNotice />
        <Routes>
          <Route path="/" element={<ConsoleView transactions={transactions} categories={categories} fetchData={fetchUserAndAccounts} />} />
          <Route path="/console" element={<ConsoleView transactions={transactions} categories={categories} fetchData={fetchUserAndAccounts} />} />
          <Route path="/console/visualize" element={<ConsoleVisualizePage />} />
          <Route path="/investments" element={<InvestmentsView transactions={transactions} onAddTransaction={handleOpenAddTransaction} />} />
          <Route path="/debt" element={<DebtView />} />
          <Route path="/debt/visualize" element={<DebtVisualizePage />} />
          <Route path="/debt/history" element={<DebtHistoryPage />} />
          <Route path="/debt/:debtName" element={<DebtDetailsPage />} />
          <Route path="/accounts" element={<AccountsView />} />
          <Route path="/account" element={<AccountView />} />
          <Route path="/account/:id" element={<AccountDetails />} />
          <Route path="/user-account" element={<UserAccountView onLogout={onLogout} />} />
          <Route path="/financial-analysis" element={<FinancialAnalysisPage transactions={transactions} categories={categories} fetchData={fetchUserAndAccounts} />} />
          <Route path="/investments/stock/:stockName" element={<StockDetailsPage />} />
          <Route path="/investments/business/:businessName" element={<BusinessDetailsPage />} />
          <Route path="/investments/real-estate/:propertyName" element={<RealEstateDetailsPage />} />
          <Route path="/investments/historical-real-estate/:propertyName" element={<HistoricalRealEstateDetailsPage />} />
          <Route path="/investments/debt/:debtId" element={<DebtInvestmentDetailsPage />} />
          <Route path="/investments/history" element={<InvestmentHistoryPage transactions={transactions} />} />
          <Route path="/investments/visualize" element={<InvestmentVisualizePage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
          <Route path="/docs" element={<DocsView />} />
        </Routes>
        {!isAccountPage && !isDocsPage && (
          <Button
            variant="contained"
            onClick={handleOpenAddTransaction}
            sx={{
              position: 'fixed',
              bottom: 16,
              right: 16,
              borderRadius: '16px',
            }}
          >
            Add Transaction
          </Button>
        )}
        <Modal
          open={openAddTransaction}
          onClose={() => handleCloseAddTransaction(false)}
          closeAfterTransition
          BackdropComponent={Backdrop}
          BackdropProps={{
            timeout: 500,
            sx: { backdropFilter: 'blur(5px)' },
          }}
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Box sx={{
            bgcolor: 'background.paper',
            boxShadow: 24,
            p: 4,
            borderRadius: 2,
            maxWidth: '600px',
            width: '90%',
            maxHeight: '90vh',
            overflow: 'auto',
            m: 2
          }}>
            <AddTransactionForm
              onClose={handleCloseAddTransaction}
              accounts={accounts}
              categories={categories}
              onAddTransaction={handleTransactionAdded}
            />
          </Box>
        </Modal>
      </Box>
    </Box>
  );
};

export default MainLayout;