import React, { useState, useEffect } from 'react';
import {
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
  ToggleButton,
  ToggleButtonGroup,
  Button,
  Alert,
} from '@mui/material';
import TransferTransactionForm from './TransferTransactionForm';
import DebtInvestmentForm from './investment/DebtInvestmentForm';
import GoodsAndServicesTransactionPage from './GoodsAndServicesTransactionPage';
import InvestmentRedemptionForm from './investment-redemption/InvestmentRedemptionForm';
import DebtLiabilityForm from './DebtLiabilityForm';
import DebtRepaymentForm from './DebtRepaymentForm';
import { addTransaction, getTransactions } from '../../../api/transactions';
import { updateAccountBalance, getAccounts } from '../../../api/accounts';
import { getHistoricalAssets } from '../../../api/assets';
import { getUserProfile as getUser } from '../../../api/user';
import { getCurrencySymbol } from '../../../currencies';

const AddTransactionForm = ({ onClose, accounts, categories, onAddTransaction }) => {
  const [transactionData, setTransactionData] = useState({
    date: new Date().toISOString().slice(0, 10),
    transactionType: '',
    causeClass: '',
    investmentCategory: '',
    debtCategory: '',
    dividendCategory: '',
  });
  const [showCauseClass, setShowCauseClass] = useState(false);
  const [showDebtInvestmentPage, setShowDebtInvestmentPage] = useState(false);
  const [investmentData, setInvestmentData] = useState({});
  const [investmentRedemptionData, setInvestmentRedemptionData] = useState({});
  const [debtData, setDebtData] = useState({
    emiType: true, // default checked
    compoundInterest: false,
  });
  const [dividendData, setDividendData] = useState({});
  const [error, setError] = useState('');
  const [investments, setInvestments] = useState({ stocks: [], businesses: [], realEstate: [], debt: [] });
  const [userCurrency, setUserCurrency] = useState('INR');

  useEffect(() => {
    const fetchInvestments = async () => {
      // Get user currency
      const user = await getUser();
      if (user && user.currency) {
        setUserCurrency(user.currency);
      }
      const [transactions, historicalAssets] = await Promise.all([
        getTransactions(),
        getHistoricalAssets(),
      ]);
  
      const investmentQuantities = new Map();
  
      // Process historical assets first
      if (historicalAssets) {
        historicalAssets.forEach(asset => {
          if (asset.category === 'Business' && asset.businessName) {
            const currentQuantity = investmentQuantities.get(asset.businessName) || 0;
            investmentQuantities.set(asset.businessName, currentQuantity + (parseFloat(asset.quantity) || 0));
          }
        });
      }
  
      // Process transactions
      if (transactions) {
        transactions.forEach(t => {
          if (t.investmentCategory === 'Business') {
            if (t.causeClass === 'Investment' && t.businessName) {
              const currentQuantity = investmentQuantities.get(t.businessName) || 0;
              investmentQuantities.set(t.businessName, currentQuantity + (parseFloat(t.quantity) || 0));
            } else if (t.causeClass === 'Investment Redemption' && t.businessName) {
              const currentQuantity = investmentQuantities.get(t.businessName) || 0;
              investmentQuantities.set(t.businessName, currentQuantity - (parseFloat(t.quantity) || 0));
            }
          }
        });
      }
  
      // Create the final list of businesses with quantities > 0
      const updatedBusinesses = [];
      for (const [businessName, quantity] of investmentQuantities.entries()) {
        if (quantity > 0) {
          updatedBusinesses.push({ businessName, quantity });
        }
      }
  
      // For other categories, you can retain the existing logic or adapt it as needed
      const allInvestments = transactions.reduce((acc, t) => {
        if (t.causeClass === 'Investment') {
          if (t.investmentCategory === 'Stocks' && t.stockName) {
            const existing = acc.stocks.find(s => s.stockName === t.stockName);
            if (!existing) acc.stocks.push({ stockName: t.stockName, quantity: parseFloat(t.quantity || 0) });
            else existing.quantity += parseFloat(t.quantity || 0);
          } else if (t.investmentCategory === 'Real Estate' && t.propertyName) {
            if (!acc.realEstate.some(r => r.name === t.propertyName)) {
              acc.realEstate.push({ name: t.propertyName, redeemed: false });
            }
          }
        } else if (t.causeClass === 'Investment Redemption') {
          if (t.investmentCategory === 'Stocks' && t.stockName) {
            const existing = acc.stocks.find(s => s.stockName === t.stockName);
            if (existing) existing.quantity -= parseFloat(t.quantity || 0);
          } else if (t.investmentCategory === 'Real Estate' && t.property) {
            const existing = acc.realEstate.find(r => r.name === t.property);
            if (existing) existing.redeemed = true;
          }
        }
        return acc;
      }, { stocks: [], realEstate: [] });
  
      if (historicalAssets) {
        historicalAssets.forEach(asset => {
          if (asset.category === 'Stocks' && !allInvestments.stocks.some(s => s.stockName === asset.stockName)) {
            allInvestments.stocks.push({ stockName: asset.stockName, quantity: asset.quantity || 0, isHistorical: true });
          } else if (asset.category === 'Real Estate' && !allInvestments.realEstate.some(r => r.name === asset.propertyName)) {
            allInvestments.realEstate.push({ name: asset.propertyName, redeemed: false, isHistorical: true });
          }
        });
      }
  
      const filteredStocks = allInvestments.stocks.filter(s => s.quantity > 0 || s.isHistorical);
      const filteredRealEstate = allInvestments.realEstate.filter(r => !r.redeemed || r.isHistorical);
  
      setInvestments({
        stocks: filteredStocks,
        businesses: updatedBusinesses,
        realEstate: filteredRealEstate,
        debt: [], // Keep this empty as the form now fetches its own data
      });
    };
  
    fetchInvestments();
  }, []);


  const handleDividendDataChange = (field, value) => {
    setDividendData((prev) => ({ ...prev, [field]: value }));
  };

  const handleDateChange = (event) => {
    setTransactionData({ ...transactionData, date: event.target.value });
  };

  const handleTransactionTypeChange = (event, newType) => {
    if (newType !== null) {
      setTransactionData({ ...transactionData, transactionType: newType, causeClass: '' });
      if (newType === 'Transfer') {
        setShowCauseClass(false);
      } else {
        setShowCauseClass(true);
      }
    }
  };

  const handleCauseClassChange = (event) => {
    const value = event.target.value;
    setTransactionData({
      ...transactionData,
      causeClass: value,
      investmentCategory: value === 'Investment' ? '' : transactionData.investmentCategory,
      dividendCategory: value === 'Dividend' ? '' : transactionData.dividendCategory,
    });
  };

  const handleInvestmentDataChange = (field, value) => {
    const updatedData = { ...investmentData, [field]: value };
    
    // Auto-calculate amount if both avgPrice and quantity are present
    if ((field === 'avgPrice' || field === 'quantity') &&
        (field === 'avgPrice' ? value : updatedData.avgPrice) &&
        (field === 'quantity' ? value : updatedData.quantity)) {
      const avgPrice = parseFloat(field === 'avgPrice' ? value : updatedData.avgPrice) || 0;
      const quantity = parseFloat(field === 'quantity' ? value : updatedData.quantity) || 0;
      updatedData.amount = (avgPrice * quantity).toFixed(2);
    }
    
    setInvestmentData(updatedData);
  };

  useEffect(() => {
    if (
      transactionData.causeClass === 'Investment' &&
      transactionData.investmentCategory === 'Stocks' &&
      transactionData.transactionType === 'Expense'
    ) {
      handleInvestmentDataChange('payee', 'Market');
    }
  }, [transactionData.causeClass, transactionData.investmentCategory, transactionData.transactionType]);

  const handleInvestmentRedemptionDataChange = (field, value) => {
    console.log('Investment redemption data changed:', field, value);
    setInvestmentRedemptionData((prev) => {
      const newData = { ...prev, [field]: value };
      console.log('Updated investmentRedemptionData:', newData);
      return newData;
    });
  };

  const handleInvestmentCategoryChange = (event) => {
    const investmentCategory = event.target.value;
    setTransactionData({
      ...transactionData,
      investmentCategory
    });
    setInvestmentData({}); // Reset investment data when category changes
    
    // Show dedicated debt investment page when debt is selected under expense type
    if (investmentCategory === 'Debt' && transactionData.transactionType === 'Expense') {
      setShowDebtInvestmentPage(true);
    } else {
      setShowDebtInvestmentPage(false);
    }
  };


  const handleDebtCategoryChange = (event) => {
    setTransactionData({
      ...transactionData,
      debtCategory: event.target.value
    });
    // Reset debt data when category changes
    setDebtData({
      emiType: true, // default checked
      compoundInterest: false,
    });
  };

  const handleDebtDataChange = (field, value) => {
    setDebtData({ ...debtData, [field]: value });
  };



  const renderDebtCategoryOptions = () => {
    return [
      <MenuItem key="friendly" value="Friendly">
        Friendly
      </MenuItem>,
      <MenuItem key="non-friendly" value="Non-friendly">
        Non-friendly
      </MenuItem>,
    ];
  };

  const renderInvestmentCategoryOptions = () => {
    return [
      <MenuItem key="business" value="Business">
        Business
      </MenuItem>,
      <MenuItem key="stocks" value="Stocks">
        Stocks
      </MenuItem>,
      <MenuItem key="real-estate" value="Real Estate">
        Real Estate
      </MenuItem>,
      <MenuItem key="debt" value="Debt">
        Debt
      </MenuItem>,
    ];
  };


  const renderBusinessForm = () => (
    <Box sx={{ mt: 2 }}>
      <TextField
        label="Business Name"
        value={investmentData.businessName || ''}
        onChange={(e) => handleInvestmentDataChange('businessName', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} sx={{ mb: 2 }}>
        <TextField
          label="Avg. Buy Price/Share"
          type="number"
          value={investmentData.avgPrice || ''}
          onChange={(e) => handleInvestmentDataChange('avgPrice', e.target.value)}
          fullWidth
        />
        <TextField
          label="Total Quantity"
          type="number"
          value={investmentData.quantity || ''}
          onChange={(e) => handleInvestmentDataChange('quantity', e.target.value)}
          fullWidth
        />
      </Box>
      <TextField
        label="Amount"
        type="number"
        value={investmentData.amount || ''}
        onChange={(e) => handleInvestmentDataChange('amount', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} sx={{ mb: 2 }}>
        {transactionData.transactionType === 'Expense' && (
          <TextField
            label="Payee"
            value={investmentData.payee || ''}
            onChange={(e) => handleInvestmentDataChange('payee', e.target.value)}
            fullWidth
          />
        )}
        {transactionData.transactionType === 'Income' && (
          <TextField
            label="Payer"
            value={investmentData.payer || ''}
            onChange={(e) => handleInvestmentDataChange('payer', e.target.value)}
            fullWidth
          />
        )}
        <FormControl fullWidth>
          <InputLabel>Source Account</InputLabel>
          <Select
            value={investmentData.sourceAccount || ''}
            onChange={(e) => handleInvestmentDataChange('sourceAccount', e.target.value)}
            label="Source Account"
          >
            <MenuItem value=""><em>Select Account</em></MenuItem>
            {accounts.map(account => (
              <MenuItem key={account.id} value={account.id}>
                {account.name} ({account.type}) - {getCurrencySymbol(userCurrency)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>
      <TextField
        label="Notes"
        value={investmentData.notes || ''}
        onChange={(e) => handleInvestmentDataChange('notes', e.target.value)}
        fullWidth
        multiline
        rows={3}
        sx={{ mb: 2 }}
      />
    </Box>
  );

  const renderStocksForm = () => (
    <Box sx={{ mt: 2 }}>
      <TextField
        label="Stock Name"
        value={investmentData.stockName || ''}
        onChange={(e) => handleInvestmentDataChange('stockName', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} sx={{ mb: 2 }}>
        <TextField
          label="Avg. Buy Price/Share"
          type="number"
          value={investmentData.avgPrice || ''}
          onChange={(e) => handleInvestmentDataChange('avgPrice', e.target.value)}
          fullWidth
        />
        <TextField
          label="Total Quantity"
          type="number"
          value={investmentData.quantity || ''}
          onChange={(e) => handleInvestmentDataChange('quantity', e.target.value)}
          fullWidth
        />
      </Box>
      <TextField
        label="Amount"
        type="number"
        value={investmentData.amount || ''}
        onChange={(e) => handleInvestmentDataChange('amount', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} sx={{ mb: 2 }}>
        {transactionData.transactionType === 'Expense' && (
          <TextField
            label="Payee"
            value={investmentData.payee || ''}
            InputProps={{
              readOnly: true,
            }}
            fullWidth
          />
        )}
        {transactionData.transactionType === 'Income' && (
          <TextField
            label="Payer"
            value={investmentData.payer || ''}
            onChange={(e) => handleInvestmentDataChange('payer', e.target.value)}
            fullWidth
          />
        )}
        <FormControl fullWidth>
          <InputLabel>Source Account</InputLabel>
          <Select
            value={investmentData.sourceAccount || ''}
            onChange={(e) => handleInvestmentDataChange('sourceAccount', e.target.value)}
            label="Source Account"
          >
            <MenuItem value=""><em>Select Account</em></MenuItem>
            {accounts.map(account => (
              <MenuItem key={account.id} value={account.id}>
                {account.name} ({account.type})
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>
      <TextField
        label="Notes"
        value={investmentData.notes || ''}
        onChange={(e) => handleInvestmentDataChange('notes', e.target.value)}
        fullWidth
        multiline
        rows={3}
        sx={{ mb: 2 }}
      />
    </Box>
  );

  const renderRealEstateForm = () => (
    <Box sx={{ mt: 2 }}>
      <TextField
        label="Property Name"
        value={investmentData.propertyName || ''}
        onChange={(e) => handleInvestmentDataChange('propertyName', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} sx={{ mb: 2 }}>
        <TextField
          label="Value"
          type="number"
          value={investmentData.value || ''}
          onChange={(e) => handleInvestmentDataChange('value', e.target.value)}
          fullWidth
        />
        <TextField
          label="Dimensions"
          value={investmentData.dimensions || ''}
          onChange={(e) => handleInvestmentDataChange('dimensions', e.target.value)}
          fullWidth
        />
      </Box>
      <Box display="grid" gridTemplateColumns="1fr 1fr" gap={2} sx={{ mb: 2 }}>
        {transactionData.transactionType === 'Expense' && (
          <TextField
            label="Payee"
            value={investmentData.payee || ''}
            onChange={(e) => handleInvestmentDataChange('payee', e.target.value)}
            fullWidth
          />
        )}
        {transactionData.transactionType === 'Income' && (
          <TextField
            label="Payer"
            value={investmentData.payer || ''}
            onChange={(e) => handleInvestmentDataChange('payer', e.target.value)}
            fullWidth
          />
        )}
        <FormControl fullWidth>
          <InputLabel>Source Account</InputLabel>
          <Select
            value={investmentData.sourceAccount || ''}
            onChange={(e) => handleInvestmentDataChange('sourceAccount', e.target.value)}
            label="Source Account"
          >
            <MenuItem value=""><em>Select Account</em></MenuItem>
            {accounts.map(account => (
              <MenuItem key={account.id} value={account.id}>
                {account.name} ({account.type})
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>
      <TextField
        label="Address"
        value={investmentData.address || ''}
        onChange={(e) => handleInvestmentDataChange('address', e.target.value)}
        fullWidth
        multiline
        rows={2}
        sx={{ mb: 2 }}
      />
      <TextField
        label="Notes"
        value={investmentData.notes || ''}
        onChange={(e) => handleInvestmentDataChange('notes', e.target.value)}
        fullWidth
        multiline
        rows={3}
        sx={{ mb: 2 }}
      />
    </Box>
  );

  
    const renderInvestmentForm = () => {
      switch (transactionData.investmentCategory) {
        case 'Business':
          return renderBusinessForm();
        case 'Stocks':
          return renderStocksForm();
        case 'Real Estate':
          return renderRealEstateForm();
        default:
          return null;
      }
    };

  const renderDividendRealEstateForm = () => (
    <Box sx={{ mt: 2 }}>
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Property</InputLabel>
        <Select
          value={dividendData.property || ''}
          onChange={(e) => handleDividendDataChange('property', e.target.value)}
          label="Property"
        >
          {investments.realEstate.map((property, index) => (
            <MenuItem key={`${property.name}-${index}`} value={property.name}>
              {property.name} {property.isHistorical ? '(Historical)' : ''}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField
        label="Tenant"
        value={dividendData.payer || ''}
        onChange={(e) => handleDividendDataChange('payer', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      <TextField
        label="Rent"
        type="number"
        value={dividendData.amount || ''}
        onChange={(e) => handleDividendDataChange('amount', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Deposit to</InputLabel>
        <Select
          value={dividendData.depositTo || ''}
          onChange={(e) => handleDividendDataChange('depositTo', e.target.value)}
          label="Deposit to"
          MenuProps={{
            PaperProps: {
              style: {
                maxHeight: 200,
              },
            },
          }}
        >
          {accounts.map((account) => (
            <MenuItem key={account.id} value={account.id}>
              {account.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField
        label="Notes"
        value={dividendData.notes || ''}
        onChange={(e) => handleDividendDataChange('notes', e.target.value)}
        fullWidth
        multiline
        rows={3}
        sx={{ mb: 2 }}
      />
    </Box>
  );

  const renderDividendBusinessStockForm = () => (
    <Box sx={{ mt: 2 }}>
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Asset</InputLabel>
        <Select
          value={dividendData.asset || ''}
          onChange={(e) => handleDividendDataChange('asset', e.target.value)}
          label="Asset"
          MenuProps={{
            PaperProps: {
              style: {
                maxHeight: 200,
              },
            },
          }}
        >
          {transactionData.dividendCategory === 'Stock' &&
            investments.stocks.map((stock, index) => (
              <MenuItem key={`${stock.stockName}-${index}`} value={stock.stockName}>
                {stock.stockName} {stock.isHistorical ? '(Historical)' : ''}
              </MenuItem>
            ))}
          {transactionData.dividendCategory === 'Business' &&
            investments.businesses.map((business, index) => (
              <MenuItem key={`${business.businessName}-${index}`} value={business.businessName}>
                {business.businessName} {business.isHistorical ? '(Historical)' : ''}
              </MenuItem>
            ))}
        </Select>
      </FormControl>
      <TextField
        label="Dividend"
        type="number"
        value={dividendData.amount || ''}
        onChange={(e) => handleDividendDataChange('amount', e.target.value)}
        fullWidth
        sx={{ mb: 2 }}
      />
      <FormControl fullWidth sx={{ mb: 2 }}>
        <InputLabel>Deposit to</InputLabel>
        <Select
          value={dividendData.depositTo || ''}
          onChange={(e) => handleDividendDataChange('depositTo', e.target.value)}
          label="Deposit to"
          MenuProps={{
            PaperProps: {
              style: {
                maxHeight: 200,
              },
            },
          }}
        >
          {accounts.map((account) => (
            <MenuItem key={account.id} value={account.id}>
              {account.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField
        label="Notes"
        value={dividendData.notes || ''}
        onChange={(e) => handleDividendDataChange('notes', e.target.value)}
        fullWidth
        multiline
        rows={3}
        sx={{ mb: 2 }}
      />
    </Box>
  );

  const renderDividendForm = () => {
    switch (transactionData.dividendCategory) {
      case 'Real estate':
        return renderDividendRealEstateForm();
      case 'Business':
      case 'Stock':
        return renderDividendBusinessStockForm();
      default:
        return null;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!transactionData.transactionType) {
      setError('Please select a transaction type.');
      return;
    }
    
    if (transactionData.transactionType !== 'Transfer' && !transactionData.causeClass) {
      setError('Please select a cause class.');
      return;
    }

    if (transactionData.causeClass === 'Investment Redemption') {
      if (!investmentRedemptionData.investmentCategory) {
        setError('Please select an investment category.');
        return;
      }
      
    }
    
    if (transactionData.causeClass === 'Investment' && !transactionData.investmentCategory) {
      setError('Please select an investment category.');
      return;
    }
    
    // Validate debt data if debt cause class is selected
    if (transactionData.causeClass === 'Debt') {
      if (!transactionData.debtCategory) {
        setError('Please select a debt category.');
        return;
      }
      
      if (!debtData.amount || !debtData.payee || !debtData.sourceAccount) {
        setError('Please fill in all required fields.');
        return;
      }
      
      if (transactionData.debtCategory === 'Non-friendly') {
        if (!debtData.interest || !debtData.tenure) {
          setError('Please fill in all required fields.');
          return;
        }
        
        // Only require EMI field for Debt cause class, not for Investment cause class
        if (transactionData.causeClass !== 'Investment' && debtData.emiType && !debtData.emi) {
          setError('Please fill in the EMI field.');
          return;
        }
      }
    }
    
    if (transactionData.causeClass === 'Investment') {
      // Validate investment data based on category
      if (transactionData.investmentCategory === 'Business' ||
          transactionData.investmentCategory === 'Stocks') {
        if (!investmentData.avgPrice || !investmentData.quantity || !investmentData.amount) {
          setError('Please fill in all required fields.');
          return;
        }
        if (!investmentData.sourceAccount) {
          setError('Please select a source account.');
          return;
        }
        if (transactionData.transactionType === 'Expense' && !investmentData.payee) {
          setError('Please enter a payee.');
          return;
        }
        if (transactionData.transactionType === 'Income' && !investmentData.payer) {
          setError('Please enter a payer.');
          return;
        }
      } else if (transactionData.investmentCategory === 'Real Estate') {
        if (!investmentData.propertyName || !investmentData.value || !investmentData.sourceAccount) {
          setError('Please fill in all required fields.');
          return;
        }
        if (transactionData.transactionType === 'Expense' && !investmentData.payee) {
          setError('Please enter a payee.');
          return;
        }
        if (transactionData.transactionType === 'Income' && !investmentData.payer) {
          setError('Please enter a payer.');
          return;
        }
      } else if (transactionData.investmentCategory === 'Debt') {
        // Validate debt data when selected through investment category
        if (!transactionData.debtCategory) {
          setError('Please select a debt category.');
          return;
        }
        
        if (!debtData.amount || !debtData.payee || !debtData.sourceAccount) {
          setError('Please fill in all required fields.');
          return;
        }
        
        if (transactionData.debtCategory === 'Non-friendly') {
          if (!debtData.interest || !debtData.tenure) {
            setError('Please fill in all required fields.');
            return;
          }
          
          // EMI field is not required for debt under Investment cause class
          if (transactionData.causeClass === 'Investment' && debtData.emiType && !debtData.emi) {
            // For Investment cause class, EMI field is optional
            // So we don't show an error here
          } else if (debtData.emiType && !debtData.emi) {
            setError('Please fill in the EMI field.');
            return;
          }
        }
      }
    }
    
    if (transactionData.causeClass === 'Dividend') {
      if (!transactionData.dividendCategory) {
        setError('Please select a dividend category.');
        return;
      }
      if (transactionData.dividendCategory === 'Real estate') {
        if (!dividendData.payer || !dividendData.amount || !dividendData.depositTo) {
          setError('Please fill in all required fields.');
          return;
        }
      } else if (
        transactionData.dividendCategory === 'Business' ||
        transactionData.dividendCategory === 'Stock'
      ) {
        if (!dividendData.asset || !dividendData.amount || !dividendData.depositTo) {
          setError('Please fill in all required fields.');
          return;
        }
      }
    }
    
    try {
      if (transactionData.causeClass === 'Physical Compensation') {
        const { amount, sourceAccount, notes, payer } = investmentData;
        const depositAccount = accounts.find((acc) => acc.id === sourceAccount);
        if (!depositAccount) {
          setError('Deposit account not found.');
          return;
        }
        const newBalance = parseFloat(depositAccount.balance || 0) + parseFloat(amount);
        await updateAccountBalance(sourceAccount, newBalance);

        const transactionPayload = {
          type: transactionData.transactionType,
          causeClass: transactionData.causeClass,
          amount: parseFloat(amount),
          date: transactionData.date,
          sourceAccount: sourceAccount,
          notes: notes || '',
          payer: payer,
        };

        await addTransaction(transactionPayload);

        if (onAddTransaction) {
          onAddTransaction(transactionPayload);
        }
        if (onClose) {
          onClose(true);
        }
        return;
      } else if (transactionData.causeClass === 'Dividend') {
        const { amount, depositTo, notes, payer, asset, property } = dividendData;
        const depositAccount = accounts.find((acc) => acc.id === depositTo);
        if (!depositAccount) {
          setError('Deposit account not found.');
          return;
        }
        const newBalance = parseFloat(depositAccount.balance || 0) + parseFloat(amount);
        await updateAccountBalance(depositTo, newBalance);

        const transactionPayload = {
          ...dividendData,
          type: transactionData.transactionType,
          causeClass: transactionData.causeClass,
          dividendCategory: transactionData.dividendCategory,
          amount: parseFloat(amount),
          date: transactionData.date,
          sourceAccount: depositTo, // Convention: for income, source is where it's deposited
          notes: notes || '',
          payer: transactionData.dividendCategory === 'Real estate' ? payer : asset,
        };

        await addTransaction(transactionPayload);

        if (onAddTransaction) {
          onAddTransaction(transactionPayload);
        }
        
        // Reset form and close
        setTransactionData({
          date: new Date().toISOString().slice(0, 10),
          transactionType: '',
          causeClass: '',
          dividendCategory: '',
        });
        setDividendData({});
        if (onClose) {
          onClose(true);
        }
        return; // Exit after handling dividend
      } else if (transactionData.causeClass === 'Investment Redemption') {
        console.log('Processing Investment Redemption transaction');
        console.log('Investment redemption data:', investmentRedemptionData);
        const {
          investmentCategory,
          businessName,
          stockName,
          property,
          quantity,
          avgSellPrice,
          sellingPrice,
          payor,
          depositTo,
          notes,
        } = investmentRedemptionData;

        const depositAccount = accounts.find((acc) => acc.id === depositTo);
        if (!depositAccount) {
          setError('Deposit account not found.');
          return;
        }

        let amount = 0;
        if (investmentCategory === 'Business' || investmentCategory === 'Stocks') {
          amount = parseFloat(quantity) * parseFloat(avgSellPrice);
        } else if (investmentCategory === 'Real Estate') {
          amount = parseFloat(sellingPrice);
        } else if (investmentCategory === 'Debt') {
          amount = parseFloat(investmentRedemptionData.amount);
        }
        
        console.log('Calculated amount for debt redemption:', amount);
        const newBalance = parseFloat(depositAccount.balance || 0) + amount;
        await updateAccountBalance(depositTo, newBalance);

        const transactionPayload = {
          ...investmentRedemptionData,
          type: transactionData.transactionType,
          causeClass: transactionData.causeClass,
          investmentCategory,
          amount,
          date: transactionData.date,
          sourceAccount: depositTo, // Convention: for income, source is where it's deposited
          depositTo: depositTo,
          notes: notes || '',
          payer: payor,
        };
        delete transactionPayload.payor;
        
        console.log('Transaction payload for debt redemption:', transactionPayload);

        if (!transactionPayload.debtIdentifier) {
          console.error('CRITICAL: debtIdentifier is missing from the transaction payload!');
        }

        await addTransaction(transactionPayload);
        
        // Update paidTillNow for debt redemption
        if (investmentCategory === 'Debt' && transactionPayload.debtIdentifier) {
          // Get all transactions to find and update the debt
          const allTransactions = await getTransactions();
          const debtTransactionIndex = allTransactions.findIndex(t => t.id === transactionPayload.debtIdentifier);
          if (debtTransactionIndex !== -1) {
            const debtTransaction = allTransactions[debtTransactionIndex];
            const updatedDebt = {
              ...debtTransaction,
              paidTillNow: (parseFloat(debtTransaction.paidTillNow) || 0) + amount
            };
            // Since we don't have updateTransaction, we'll store this info in the redemption transaction
            // The InvestmentsView will calculate paidTillNow from redemption transactions
          }
        }

        if (onAddTransaction) {
          onAddTransaction(transactionPayload);
        }
        if (onClose) {
          onClose(true);
        }
        return;
      }
      // Handle investment transactions
      if (transactionData.causeClass === 'Investment') {
        // Handle other investment transactions
        // Get the source account
        const sourceAccount = accounts.find(acc => acc.id === investmentData.sourceAccount);
        
        if (!sourceAccount) {
          setError('Source account not found.');
          return;
        }
        
        // Calculate amount based on investment type
        let amount = 0;
        if (transactionData.investmentCategory === 'Business' ||
            transactionData.investmentCategory === 'Stocks') {
          amount = parseFloat(investmentData.amount);
        } else if (transactionData.investmentCategory === 'Real Estate') {
          amount = parseFloat(investmentData.value);
        }
        
        // Calculate new balance
        let newBalance;
        if (transactionData.transactionType === 'Expense') {
          newBalance = parseFloat(sourceAccount.balance || 0) - amount;
        } else {
          newBalance = parseFloat(sourceAccount.balance || 0) + amount;
        }
        
        // Update account balance
        await updateAccountBalance(investmentData.sourceAccount, newBalance);
        
        // Save the transaction
        const transactionPayload = {
          type: transactionData.transactionType,
          causeClass: transactionData.causeClass,
          investmentCategory: transactionData.investmentCategory,
          amount: amount,
          date: transactionData.date,
          sourceAccount: investmentData.sourceAccount,
          notes: investmentData.notes || '',
          ...investmentData
        };
        
        if (transactionData.transactionType === 'Expense') {
          transactionPayload.payee = investmentData.payee;
        } else {
          transactionPayload.payer = investmentData.payer;
        }
        
        await addTransaction(transactionPayload);
        
        // Call onAddTransaction if provided
        if (onAddTransaction) {
          onAddTransaction(transactionPayload);
        }
        
        // Reset form
        setTransactionData({
          date: new Date().toISOString().slice(0, 10),
          transactionType: '',
          causeClass: '',
          investmentCategory: '',
        });
        setInvestmentData({});
        
        // Close the form
        if (onClose) {
          onClose(true);
        }
      } else if (transactionData.causeClass === 'Debt') {
        // Get the source account
        const sourceAccount = accounts.find(acc => acc.id === debtData.sourceAccount);
        
        if (!sourceAccount) {
          setError('Source account not found.');
          return;
        }
        
        // Calculate amount
        const amount = parseFloat(debtData.amount);
        
        // Calculate new balance (expense means money is going out, so subtract)
        const newBalance = parseFloat(sourceAccount.balance || 0) - amount;
        
        // Update account balance
        await updateAccountBalance(debtData.sourceAccount, newBalance);
        
        // Save the transaction
        const transactionPayload = {
          type: transactionData.transactionType,
          causeClass: transactionData.causeClass,
          investmentCategory: transactionData.investmentCategory,
          debtCategory: transactionData.debtCategory,
          amount: amount,
          date: transactionData.date,
          sourceAccount: debtData.sourceAccount,
          notes: debtData.notes || '',
          payee: debtData.payee,
          ...debtData
        };
        
        // Add additional fields for non-friendly debt
        if (transactionData.debtCategory === 'Non-friendly') {
          transactionPayload.interest = debtData.interest;
          transactionPayload.tenure = debtData.tenure;
          transactionPayload.emiType = debtData.emiType;
          if (debtData.emiType) {
            transactionPayload.emi = debtData.emi;
          } else {
            transactionPayload.compoundInterest = debtData.compoundInterest;
          }
        }
        
        // Initialize paidTillNow for debt investments
        transactionPayload.paidTillNow = 0;
        
        await addTransaction(transactionPayload);
        
        // Call onAddTransaction if provided
        if (onAddTransaction) {
          onAddTransaction(transactionPayload);
        }
        
        // Reset form
        setTransactionData({
          date: new Date().toISOString().slice(0, 10),
          transactionType: '',
          causeClass: '',
          investmentCategory: '',
          debtCategory: '',
        });
        setDebtData({
          emiType: true,
          compoundInterest: false,
        });
        
        // Close the form
        if (onClose) {
          onClose(true);
        }
      } else {
        // For non-investment and non-debt transactions, we would handle them differently
        // For now, we'll just show an alert that they're not implemented yet
        setError('Non-investment and non-debt transactions are not implemented in this view. Please use the Transfer form or other specific forms.');
      }
    } catch (err) {
      console.error('Error processing transaction:', err);
      setError('Failed to process transaction. Please try again.');
    }
  };

  const renderCauseClassOptions = () => {
    if (transactionData.transactionType === 'Income') {
      return [
        <MenuItem key="investment-redemption" value="Investment Redemption">
          Investment Redemption
        </MenuItem>,
        <MenuItem key="dividend" value="Dividend">
          Dividend
        </MenuItem>,
        <MenuItem key="physical-compensation" value="Physical Compensation">
          Physical Compensation
        </MenuItem>,
        <MenuItem key="debt" value="Debt">
          Debt
        </MenuItem>,
      ];
    } else if (transactionData.transactionType === 'Expense') {
      return [
        <MenuItem key="goods-services" value="Goods & Services">
          Goods & Services
        </MenuItem>,
        <MenuItem key="investment" value="Investment">
          Investment
        </MenuItem>,
        <MenuItem key="debt-repayment" value="Debt Repayment">
          Debt Repayment
        </MenuItem>,
      ];
    }
    return null;
  };

  return (
    <Box
      sx={{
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
        overflowY: 'auto',
      }}
    >
      <Typography variant="h6" component="h2">
        Add Transaction
      </Typography>

      <TextField
        label="Date of Transaction"
        type="date"
        value={transactionData.date}
        onChange={handleDateChange}
        fullWidth
        InputLabelProps={{
          shrink: true,
        }}
        sx={{ mt: 2 }}
      />
      <ToggleButtonGroup
        value={transactionData.transactionType}
        exclusive
        onChange={handleTransactionTypeChange}
        fullWidth
        sx={{ mt: 2 }}
      >
        <ToggleButton value="Income" sx={{ flexGrow: 1 }}>
          Income
        </ToggleButton>
        <ToggleButton value="Expense" sx={{ flexGrow: 1 }}>
          Expense
        </ToggleButton>
        <ToggleButton value="Transfer" sx={{ flexGrow: 1 }}>
          Transfer
        </ToggleButton>
      </ToggleButtonGroup>

      {transactionData.transactionType === 'Transfer' ? (
        <TransferTransactionForm accounts={accounts} onAddTransaction={onAddTransaction} onClose={onClose} />
      ) : showDebtInvestmentPage ? (
        <DebtInvestmentForm
          accounts={accounts}
          onSave={async (data) => {
            const { amount, sourceAccount, ...rest } = data;
            const account = accounts.find(acc => acc.id === sourceAccount);
            if (!account) {
              setError('Source account not found.');
              return;
            }
            const newBalance = parseFloat(account.balance || 0) - parseFloat(amount);
            await updateAccountBalance(sourceAccount, newBalance);

            const transactionPayload = {
              type: 'Expense',
              causeClass: 'Investment',
              investmentCategory: 'Debt',
              amount: parseFloat(amount),
              sourceAccount,
              ...rest,
            };

            await addTransaction(transactionPayload);

            if (onAddTransaction) {
              onAddTransaction(transactionPayload);
            }
            if (onClose) {
              onClose(true);
            }
          }}
          onCancel={() => setShowDebtInvestmentPage(false)}
          transactionDate={transactionData.date}
        />
    ) : transactionData.causeClass === 'Goods & Services' ? (
      <GoodsAndServicesTransactionPage accounts={accounts} categories={categories} onAddTransaction={onAddTransaction} onClose={onClose} transactionDate={transactionData.date} />
    ) : transactionData.causeClass === 'Debt' && transactionData.transactionType === 'Income' ? (
      <DebtLiabilityForm accounts={accounts} onAddTransaction={onAddTransaction} onClose={onClose} transactionDate={transactionData.date} />
    ) : transactionData.causeClass === 'Debt Repayment' && transactionData.transactionType === 'Expense' ? (
      <DebtRepaymentForm accounts={accounts} onAddTransaction={onAddTransaction} onClose={onClose} transactionDate={transactionData.date} />
    ) : showCauseClass && (
      <form onSubmit={handleSubmit}>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
         <FormControl fullWidth variant="outlined" sx={{ mt: 2, transition: 'height 0.3s' }}>
           <InputLabel>Cause Class</InputLabel>
           <Select
             value={transactionData.causeClass}
             onChange={handleCauseClassChange}
             label="Cause Class"
           >
             {renderCauseClassOptions()}
           </Select>
         </FormControl>
         
         {transactionData.causeClass === 'Investment Redemption' && (
           <InvestmentRedemptionForm
             transactionData={transactionData}
             onDataChange={handleInvestmentRedemptionDataChange}
             accounts={accounts}
             investments={investments}
           />
         )}

         {transactionData.causeClass === 'Dividend' && (
           <FormControl fullWidth variant="outlined" sx={{ mt: 2 }}>
             <InputLabel>Category</InputLabel>
             <Select
               value={transactionData.dividendCategory}
               onChange={(e) =>
                 setTransactionData({ ...transactionData, dividendCategory: e.target.value })
               }
               label="Category"
             >
               <MenuItem value="Real estate">Real estate</MenuItem>
               <MenuItem value="Business">Business</MenuItem>
               <MenuItem value="Stock">Stock</MenuItem>
             </Select>
           </FormControl>
         )}

         {transactionData.causeClass === 'Dividend' && renderDividendForm()}

         {transactionData.causeClass === 'Physical Compensation' && (
           <Box sx={{ mt: 2 }}>
             <TextField
               label="Amount"
               type="number"
               value={investmentData.amount || ''}
               onChange={(e) => handleInvestmentDataChange('amount', e.target.value)}
               fullWidth
               sx={{ mb: 2 }}
             />
             <TextField
               label="Payer"
               value={investmentData.payer || ''}
               onChange={(e) => handleInvestmentDataChange('payer', e.target.value)}
               fullWidth
               sx={{ mb: 2 }}
             />
             <FormControl fullWidth sx={{ mb: 2 }}>
               <InputLabel>Deposit to</InputLabel>
               <Select
                 value={investmentData.sourceAccount || ''}
                 onChange={(e) => handleInvestmentDataChange('sourceAccount', e.target.value)}
                 label="Deposit to"
                 MenuProps={{
                   PaperProps: {
                     style: {
                       maxHeight: 200,
                     },
                   },
                 }}
               >
                 {accounts.map(account => (
                   <MenuItem key={account.id} value={account.id}>
                     {account.name} ({account.type})
                   </MenuItem>
                 ))}
               </Select>
             </FormControl>
             <TextField
               label="Notes"
               value={investmentData.notes || ''}
               onChange={(e) => handleInvestmentDataChange('notes', e.target.value)}
               fullWidth
               multiline
               rows={3}
               sx={{ mb: 2 }}
             />
           </Box>
         )}

          {transactionData.causeClass === 'Investment' && (
            <FormControl fullWidth variant="outlined" sx={{ mt: 2 }}>
              <InputLabel>Investment Category</InputLabel>
              <Select
                value={transactionData.investmentCategory}
                onChange={handleInvestmentCategoryChange}
                label="Investment Category"
              >
                {renderInvestmentCategoryOptions()}
              </Select>
            </FormControl>
          )}
          
          {transactionData.causeClass === 'Investment' && renderInvestmentForm()}
          
          {transactionData.causeClass === 'Debt' && transactionData.transactionType !== 'Income' && (
            <FormControl fullWidth variant="outlined" sx={{ mt: 2 }}>
              <InputLabel>Debt Category</InputLabel>
              <Select
                value={transactionData.debtCategory}
                onChange={handleDebtCategoryChange}
                label="Debt Category"
              >
                {renderDebtCategoryOptions()}
              </Select>
            </FormControl>
          )}
          
          {(transactionData.causeClass === 'Investment' && transactionData.investmentCategory) ||
          (transactionData.causeClass === 'Investment Redemption' && investmentRedemptionData.investmentCategory) ||
          (transactionData.causeClass === 'Dividend' && transactionData.dividendCategory) ||
          (transactionData.causeClass === 'Physical Compensation') ? (
            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              sx={{ mt: 2 }}
            >
              Add Transaction
            </Button>
          ) : null}
          
          {(transactionData.causeClass === 'Investment' &&
           transactionData.investmentCategory === 'Debt' &&
           transactionData.debtCategory) && (
            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              sx={{ mt: 2 }}
            >
              Add Transaction
            </Button>
          )}
          
          
          {transactionData.causeClass === 'Debt' && transactionData.debtCategory && transactionData.transactionType !== 'Income' && (
            <div>
              <Button
                type="submit"
                variant="contained"
                color="primary"
                fullWidth
                sx={{ mt: 2 }}
              >
                Add Transaction
              </Button>
            </div>
          )}
        </form>
      )}
    </Box>
  );
};

export default AddTransactionForm;