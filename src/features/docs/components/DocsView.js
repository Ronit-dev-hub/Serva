import React, { useState } from 'react';
import { Box, Typography, List, ListItem, ListItemButton, ListItemText, Paper, Breadcrumbs, Link, Chip, IconButton } from '@mui/material';
import { Description as DescriptionIcon, Article as ArticleIcon, Help as HelpIcon, ArrowBack } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import './DocsView.css';

const DocsView = () => {
  const [selectedDoc, setSelectedDoc] = useState(null);
  const navigate = useNavigate();

  const docCategories = [
    {
      id: 'objective',
      title: 'Objective',
      icon: <HelpIcon />,
      docs: [
        { id: 'objective-overview', title: 'Application Objective', status: 'available' }
      ]
    },
    {
      id: 'methodology',
      title: 'Methodology',
      icon: <ArticleIcon />,
      docs: [
        { id: 'methodology-overview', title: 'Financial Analysis Areas', status: 'available', isParent: true },
        { id: 'income', title: 'Income Analysis', status: 'available', isChild: true },
        { id: 'expense', title: 'Expense Analysis', status: 'available', isChild: true },
        { id: 'debt-liabilities', title: 'Debt/Liabilities', status: 'available', isChild: true },
        { id: 'investments', title: 'Investments', status: 'available', isChild: true },
        { id: 'accounts', title: 'Accounts', status: 'available', isChild: true }
      ]
    },
    {
      id: 'transaction-adding',
      title: 'Transaction Adding',
      icon: <DescriptionIcon />,
      docs: [
        { id: 'transaction-form', title: 'Add Transaction Form', status: 'available', isParent: true },
        { id: 'income-type', title: 'Income Type Transactions', status: 'available', isChild: true },
        { id: 'expense-type', title: 'Expense Type Transactions', status: 'available', isChild: true },
        { id: 'transfer-type', title: 'Transfer Type Transactions', status: 'available', isChild: true }
      ]
    },
    {
      id: 'historical',
      title: 'Historical Debt & Investments',
      icon: <DescriptionIcon />,
      docs: [
        { id: 'historical-debts', title: 'Historical Debts', status: 'available' },
        { id: 'historical-investments', title: 'Historical Investments', status: 'available' }
      ]
    }
  ];

  const docContent = {
    'objective-overview': {
      title: 'Application Objective',
      content: `
        <h2>Objective</h2>
        <p>To facilitate tracking and analysis of personal finances for Individuals and enable them to take data driven financial decisions.</p>
      `
    },
    'methodology-overview': {
      title: 'Financial Analysis Areas',
      content: `
        <h2>Methodology</h2>
        <p>Our application will be storing your registered transactions, Accounts data and your existing debt & investments data which will allow us to track and analyse 5 major areas of your personal finance.</p>
        <ul>
          <li>Income</li>
          <li>Expenses</li>
          <li>Debt/Liabilities</li>
          <li>Investments</li>
          <li>Accounts (Source/Deposit of amount for transactions)</li>
        </ul>
      `
    },
    'income': {
      title: 'Income Analysis',
      content: `
        <h2>1. Income</h2>
        <p>Income- Area dealing with analysis of the amount you earn in a specific time period. We have divided Income(amount) into three categories based on nature of income:</p>
        <ul>
          <li>a) Physical Compensation</li>
          <li>b) Dividend Income</li>
          <li>c) Investment redemption</li>
        </ul>
        
        <h3>a) Physical Compensation</h3>
        <p>Amount you receive in exchange for the work/service you offer. e.g- Salary, Freelance Income.</p>
        
        <h3>b) Dividend Income</h3>
        <p>Amount to which you are entitled for owning a particular asset and receive in various intervals of time.</p>
        
        <h3>c) Investment redemption</h3>
        <p>The amount you receive when you sell an asset of yours or on maturity of your asset(Stocks, ETF, Bond, Mutual fund, Real estate, Credit).</p>
      `
    },
    'expense': {
      title: 'Expense Analysis',
      content: `
        <h2>2. Expense</h2>
        <p>Area dealing with analysis of the amount you spend in a specific time period. We have divided expenses(amount) into three categories based on nature of expense:</p>
        <ul>
          <li>a) Goods&Services Expenses</li>
          <li>b) Investments</li>
          <li>c) Debt repayment</li>
        </ul>
        
        <h3>a) Goods&Services Expenses</h3>
        <p>Amount you spend in exchange for goods and service you receive. Classification of Goods and Services into various categories is done to track the amount you spend on different categories.</p>
        <p><strong>Goods&Services Expense Categories:</strong></p>
        <ul>
          <li>Food</li>
          <li>Dining out& Vacation</li>
          <li>Apparel&Clothes</li>
          <li>House&Utilities</li>
          <li>Mobility&Vehicle</li>
          <li>Travel&Vacation</li>
          <li>Education</li>
          <li>Personal&Family care</li>
          <li>Growth&Self-development</li>
          <li>Entertainment&Gaming</li>
          <li>Beauty&Apparel</li>
        </ul>
        
        <h3>b) Investments</h3>
        <p>The investments(amount) that you make under a specific time period.</p>
        
        <h3>c) Debt repayment</h3>
        <p>The amount you pay to reduce your existing debt/liabilities under a specific time period.</p>
      `
    },
    'debt-liabilities': {
      title: 'Debt/Liabilities',
      content: `
        <h2>3. Debt/Liabilities</h2>
        <p>Debt/Liability- Borrowed debt from others. Debts you owe to others are categorized into two categories.</p>
        <ul>
          <li>a) Friendly</li>
          <li>b) Non-Friendly</li>
        </ul>
        
        <h3>a) Friendly Debt</h3>
        <p>Debts you take with no interest & payback the principal as per convenience.</p>
        
        <h3>b) Non-Friendly Debt</h3>
        <p>Debts that you take on interest and return in a specific time period. The interest on these debts can be Compounded(EMI type) or on Simple basis(Non-EMI type).</p>
      `
    },
    'investments': {
      title: 'Investments',
      content: `
        <h2>4. Investments</h2>
        <p>Investments are classified into four categories.</p>
        <ul>
          <li>a) Business</li>
          <li>b) Stocks</li>
          <li>c) Real estate</li>
          <li>d) Debt</li>
        </ul>
        
        <h3>a) Business</h3>
        <p>Investment in a business venture or start-up by purchasing its equity.</p>
        
        <h3>b) Stocks</h3>
        <p>Investment in shares of a company by purchasing its equity.</p>
        
        <h3>c) Real estate</h3>
        <p>Properties and Real estate investments.</p>
        
        <h3>d) Debt</h3>
        <p>Debt/ Credit you lend others.</p>
        
        <p><strong>[Note]</strong> - Currently friendly debt investments and simple interest debt investments are supported in Debt investments by the application because of the rare use case of Compound interest debt investments by individuals.</p>
      `
    },
    'accounts': {
      title: 'Accounts',
      content: `
        <h2>5. Accounts</h2>
        <p>The reservoirs acting as source/deposit of transaction amount. Accounts are classified into four categories.</p>
        <ul>
          <li>a) Bank Account</li>
          <li>b) Cash in hand</li>
          <li>c) Trading account</li>
          <li>d) E-wallet</li>
        </ul>
        
        <h3>a) Bank Account</h3>
        <p>Savings and Current accounts(excluding credit cards) in various banks used for making transactions.</p>
        
        <h3>b) Cash in hand</h3>
        <p>Physical cash you have with you.</p>
        
        <h3>c) Trading account</h3>
        <p>Account which facilitates your interaction with capital market acting as source/ deposit for amounts in capital market transactions. In other words account which lets you do capital market transactions like trading stocks, derivatives, etc.</p>
        
        <h3>d) E-wallet</h3>
        <p>Digital wallets like Paytm, Google Pay, PhonePe, etc. associated with online payment applications used for making transactions.</p>
      `
    },
    'transaction-form': {
      title: 'Add Transaction Form',
      content: `
        <h2>Transaction Adding</h2>
        <h3>Add Transaction Form</h3>
        <p><strong>A)</strong> Date of occurrence of each transaction is to be selected in the date field.</p>
        <p><strong>B)</strong> Transactions in the form are classified into three types.</p>
        <ul>
          <li>I) Income Type</li>
          <li>II) Expense Type</li>
          <li>III) Transfer Type</li>
        </ul>
      `
    },
    'income-type': {
      title: 'Income Type Transactions',
      content: `
        <h2>I) Income Type</h2>
        <p>The transactions in which you are the receiver of amount. Income transactions are further classified into four cause classes in the form depending upon the objective of transaction.</p>
        <ul>
          <li>a) Physical Comp. transactions</li>
          <li>b) Dividend transactions</li>
          <li>c) Investment redemption transactions</li>
          <li>d) Debt transactions</li>
        </ul>
        
        <h3>a) Physical Comp. transactions</h3>
        <p>These transactions in which you receive money in exchange for the work/service you do for others.</p>
        
        <h3>b) Dividend transactions</h3>
        <p>Transactions in which you receive dividend from your asset holdings. (Business, Stocks, Real estate).</p>
        <p><strong>[Note]</strong> - dividend from real estate investments is considered rent for practical purposes.</p>
        
        <h3>c) Investment redemption transactions</h3>
        <p>Transactions in which you exit/sell your investments.</p>
        <p><strong>[NOTE]</strong> - Investment redemption transaction adding workflow for debt investments is as follows- you enter the amount you receive in full/partial from your debt investments & other related fields then add the transaction.</p>
        
        <h3>d) Debt transactions</h3>
        <p>Transactions in which you borrow money from outside entities.</p>
      `
    },
    'expense-type': {
      title: 'Expense Type Transactions',
      content: `
        <h2>II) Expense Type</h2>
        <p>Transaction in which money is paid by you. Expense type transactions are divided into three cause classes based on nature.</p>
        <ul>
          <li>a) Goods&Services transactions</li>
          <li>b) Debt repayment transactions</li>
          <li>c) Investment Transactions</li>
        </ul>
        
        <h3>a) Goods&Services transactions</h3>
        <p>Transactions in which you pay for goods and services you consume.</p>
        
        <h3>b) Debt repayment transactions</h3>
        <p>Transactions in which you repay your existing debts whether friendly or not.</p>
        
        <h3>c) Investment Transactions</h3>
        <p>Transactions in which you make investments into various investment categories.</p>
      `
    },
    'transfer-type': {
      title: 'Transfer Type Transactions',
      content: `
        <h2>III) Transfer Type</h2>
        <p>Transactions in which you transfer money between your own accounts. Eg use case - send money from Bank account to trading account and vice versa.</p>
      `
    },
    'historical-debts': {
      title: 'Historical Debts',
      content: `
        <h2>Historical Debts</h2>
        <p>Debts which you have taken before starting to use the application but are currently not fully repaid. You can add these debts in the Debt page of the app by the 'Add Historical Debt' form for complete analysis of your liabilities.</p>
      `
    },
    'historical-investments': {
      title: 'Historical Investments',
      content: `
        <h2>Historical Investments</h2>
        <p>Investments which you have made before starting to use the application but are currently not exited/mature. You can add these Investments in the Investment page of the app by the 'Add Historical Investment' form for complete analysis of your investments.</p>
      `
    }
  };

  const handleDocSelect = (docId) => {
    if (docContent[docId]) {
      setSelectedDoc(docId);
    }
  };

  return (
    <Box sx={{ display: 'flex', height: '100vh', bgcolor: '#f8f9fa', position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1300 }}>
      {/* Docs Sidebar */}
      <Box 
        className="docs-sidebar"
        sx={{ 
          width: 300, 
          bgcolor: '#1a237e', 
          color: 'white',
          overflow: 'auto',
          animation: 'slideDown 0.3s ease-out'
        }}
      >
        <Box sx={{ p: 3, borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', gap: 2 }}>
          <IconButton 
            onClick={() => navigate('/console')}
            sx={{ color: 'white', p: 1 }}
            aria-label="Back to application"
          >
            <ArrowBack />
          </IconButton>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 600, color: 'white' }}>
              Documentation
            </Typography>
            <Typography variant="body2" sx={{ color: '#ccc', mt: 0.5 }}>
              Learn how to use Serva effectively
            </Typography>
          </Box>
        </Box>
        
        <List sx={{ p: 0 }}>
          {docCategories.map((category) => (
            <Box key={category.id}>
              <ListItem sx={{ bgcolor: 'rgba(255,255,255,0.1)', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  {category.icon}
                  <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'white' }}>
                    {category.title}
                  </Typography>
                </Box>
              </ListItem>
              <Box className="docs-tree-container">
                {category.docs.map((doc, index) => (
                  <ListItem key={doc.id} disablePadding>
                    <ListItemButton
                      onClick={() => handleDocSelect(doc.id)}
                      disabled={doc.status === 'coming-soon'}
                      sx={{
                        pl: 4,
                        '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' },
                        '&.Mui-selected': { bgcolor: 'rgba(255,255,255,0.2)' }
                      }}
                      selected={selectedDoc === doc.id}
                    >
                      <ListItemText 
                        primary={doc.title}
                        primaryTypographyProps={{ 
                          variant: 'body2',
                          color: doc.status === 'coming-soon' ? '#999' : 'white'
                        }}
                      />
                      {doc.status === 'coming-soon' && (
                        <Chip 
                          label="Coming Soon" 
                          size="small" 
                          sx={{ 
                            bgcolor: '#fff3e0', 
                            color: '#f57c00',
                            fontSize: '0.7rem',
                            height: 20
                          }} 
                        />
                      )}
                    </ListItemButton>
                  </ListItem>
                ))}
              </Box>
            </Box>
          ))}
        </List>
      </Box>

      {/* Main Content */}
      <Box 
        className="docs-content-area"
        sx={{ 
          flex: 1, 
          overflow: 'auto',
          animation: 'slideRight 0.4s ease-out'
        }}
      >
        {selectedDoc ? (
          <Box sx={{ maxWidth: 800, mx: 'auto', p: 4 }}>
            <Breadcrumbs sx={{ mb: 3 }}>
              <Link 
                color="inherit" 
                href="#" 
                onClick={() => setSelectedDoc(null)}
                sx={{ cursor: 'pointer' }}
              >
                Documentation
              </Link>
              <Typography color="text.primary">
                {docContent[selectedDoc]?.title}
              </Typography>
            </Breadcrumbs>
            
            <Paper sx={{ p: 4, bgcolor: 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <div className="docs-content-with-tree">
                <div 
                  className="docs-content"
                  dangerouslySetInnerHTML={{ 
                    __html: docContent[selectedDoc]?.content || '' 
                  }}
                />
              </div>
            </Paper>
          </Box>
        ) : (
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            height: '100%',
            flexDirection: 'column',
            gap: 2
          }}>
            <DescriptionIcon sx={{ fontSize: 64, color: '#ccc' }} />
            <Typography variant="h6" color="text.secondary">
              Select a documentation topic to get started
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', maxWidth: 400 }}>
              Browse through the categories on the left to find guides, tutorials, and reference materials for using Serva.
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default DocsView;