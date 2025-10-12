import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Box, useMediaQuery, useTheme, Divider, Typography, IconButton } from '@mui/material';
import NavigationItem from './NavigationItem';
import { getUserProfile } from '../../api/user';
import { formatCurrency } from '../../currencies';
import './Sidebar.css';
import { AccountCircle } from '@mui/icons-material';
import FeedbackIcon from './FeedbackIcon';

const SidebarContainer = ({ navigationItems, userAccounts }) => {
  // Separate main navigation from bottom items
  const mainNavItems = navigationItems.filter(item => item.id !== 'docs');
  const docsItem = navigationItems.find(item => item.id === 'docs');
  const [isCollapsed] = useState(false);
  const [user, setUser] = useState(null);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const location = useLocation();
  const activePath = location.pathname;

  useEffect(() => {
    const fetchUser = async () => {
      const userData = await getUserProfile();
      setUser(userData);
    };
    fetchUser();
  }, []);

  const totalBalance = userAccounts.reduce((sum, account) => sum + (parseFloat(account.balance) || 0), 0);

  if (isMobile) {
    return null;
  }

  return (
    <Box
      className={`sidebar-container ${isCollapsed ? 'collapsed' : ''}`}
      component="nav"
      aria-label="Main navigation"
    >
      {!isCollapsed && user && (
        <Box className="user-greeting">
          <Typography variant="h6" className="greeting-text">
            Hi, {user.name?.split(' ')[0] || 'User'}
          </Typography>
        </Box>
      )}
      <Box className="navigation-items">
        {mainNavItems.map((item) => (
          <React.Fragment key={item.id}>
            <NavigationItem
              {...item}
              isActive={activePath === item.path}
              isCollapsed={isCollapsed}
            />
            {item.id === 'accounts' && !isCollapsed && (
              <Box className="user-accounts-container">
                <Box className="user-accounts-scrollable">
                  {userAccounts.map((account) => (
                    <Link to={`/account/${account.id}`} key={account.id} className="account-item-link">
                      <Box className="account-item">
                        <Typography variant="body2" className="account-name">
                          {account.name}
                        </Typography>
                        <Typography variant="body2" className="account-balance">
                          {formatCurrency(parseFloat(account.balance) || 0, user?.currency || 'INR')}
                        </Typography>
                      </Box>
                    </Link>
                  ))}
                </Box>
                <Divider className="separator" />
                <Box className="total-balance">
                  <Typography variant="body1" className="total-balance-label">
                    Total Balance
                  </Typography>
                  <Typography variant="body1" className="total-balance-amount">
                    {formatCurrency(parseFloat(totalBalance) || 0, user?.currency || 'INR')}
                  </Typography>
                </Box>
              </Box>
            )}
          </React.Fragment>
        ))}
      </Box>
      <Box className="user-account-icon-wrapper">
        {docsItem && (
          <NavigationItem
            {...docsItem}
            isActive={activePath === docsItem.path}
            isCollapsed={isCollapsed}
          />
        )}
        <Box className="user-account-icon">
          <Link to="/feedback">
            <FeedbackIcon />
          </Link>
          <IconButton component={Link} to="/user-account" aria-label="User Account">
            <AccountCircle />
          </IconButton>
        </Box>
      </Box>
    </Box>
  );
};

export default SidebarContainer;