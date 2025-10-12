import React, { createContext, useContext, useState, useEffect } from 'react';
import { formatCurrency, getCurrencySymbol } from './currencies';
import { getUserProfile } from './api/user';

const CurrencyContext = createContext();

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};

export const CurrencyProvider = ({ children }) => {
  const [currencyCode, setCurrencyCode] = useState('INR');

  useEffect(() => {
    const fetchUserCurrency = async () => {
      const user = await getUserProfile();
      if (user && user.currency) {
        setCurrencyCode(user.currency);
      }
    };
    fetchUserCurrency();
  }, []);

  const formatAmount = (amount) => {
    return formatCurrency(amount, currencyCode);
  };

  const getSymbol = () => {
    return getCurrencySymbol(currencyCode);
  };

  return (
    <CurrencyContext.Provider value={{ formatAmount, getSymbol, currencyCode }}>
      {children}
    </CurrencyContext.Provider>
  );
};