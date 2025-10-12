/**
 * This service handles all interactions with the 'transactions' collection in Firestore,
 * as well as complex business logic for processing investment and debt data.
 */

import { db, auth } from '../firebase';
import {
  collection,
  doc,
  addDoc,
  getDocs,
  updateDoc,
  query,
  where,
  Timestamp,
} from 'firebase/firestore';
import { getHistoricalAssets } from './assets';

/**
 * Gets the current user's UID.
 * Throws an error if the user is not authenticated.
 * @returns {string} The current user's UID.
 */
const getCurrentUserId = () => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('No authenticated user found. Please log in.');
  }
  return user.uid;
};

/**
 * Adds a new transaction to the 'transactions' collection for the current user.
 * @param {object} transactionData The transaction data to save.
 * @returns {Promise<void>}
 */
export const addTransaction = async (transactionData) => {
  const userId = getCurrentUserId();
  await addDoc(collection(db, 'transactions'), {
    ...transactionData,
    userId,
    date: transactionData.date ? Timestamp.fromDate(new Date(transactionData.date)) : Timestamp.now(),
  });
};

/**
 * Fetches all transactions for the current user from Firestore.
 * @returns {Promise<Array<object>>} A promise that resolves with an array of transaction objects.
 */
export const getTransactions = async () => {
  const userId = getCurrentUserId();
  const q = query(collection(db, 'transactions'), where('userId', '==', userId));
  const querySnapshot = await getDocs(q);
  // Convert Firestore Timestamps to JS Date objects for consistency
  return querySnapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      date: data.date?.toDate(),
    };
  });
};

export const getDebtInvestments = async () => {
  const transactions = await getTransactions();
  const debtData = {};

  // First pass: Aggregate all debt investment transactions to create debt entities
  transactions.forEach(t => {
    if (t.causeClass === 'Investment' && t.investmentCategory === 'Debt') {
      const debtId = t.id;
      if (!debtData[debtId]) {
        debtData[debtId] = {
          ...t,
          paidTillNow: 0,
        };
      }
    }
  });

  // Second pass: Aggregate all redemption transactions to update the paid amount
  transactions.forEach(t => {
    if (t.causeClass === 'Investment Redemption' && t.investmentCategory === 'Debt') {
      const debtId = t.debtIdentifier; // Redemption refers to the original debt's ID
      if (debtData[debtId]) {
        debtData[debtId].paidTillNow += parseFloat(t.amount) || 0;
      }
    }
  });

  // Return the aggregated list of debt entities
  return Object.values(debtData);
};

export const updateDebtInvestment = async (debtInvestment) => {
    // In Firestore, a "debt investment" is just a transaction. We update that document.
    const { id, ...debtData } = debtInvestment;
    const docRef = doc(db, 'transactions', id);
    await updateDoc(docRef, debtData);
};


export const getProcessedInvestmentData = async () => {
  const [transactions, historicalAssets, debts] = await Promise.all([
    getTransactions(),
    getHistoricalAssets(),
    getDebtInvestments()
  ]);

  const businessData = {};
  const stocksData = {};
  const realEstateDataMap = {};

  // Process historical assets first
  historicalAssets.forEach(asset => {
    const amount = parseFloat(asset.amount || asset.value) || 0;
    if (asset.category === 'Business') {
      const businessName = asset.businessName || 'Unknown Business';
      if (!businessData[businessName]) {
        businessData[businessName] = { name: businessName, totalAmount: 0, totalQuantity: 0 };
      }
      businessData[businessName].totalAmount += amount;
      businessData[businessName].totalQuantity += parseFloat(asset.quantity) || 0;
    } else if (asset.category === 'Stocks') {
      const stockName = asset.stockName || 'Unknown Stock';
      if (!stocksData[stockName]) {
        stocksData[stockName] = { name: stockName, totalAmount: 0, totalQuantity: 0 };
      }
      stocksData[stockName].totalAmount += amount;
      stocksData[stockName].totalQuantity += parseFloat(asset.quantity) || 0;
    } else if (asset.category === 'Real Estate') {
      const propertyName = asset.propertyName || 'Unnamed Property';
      if (!realEstateDataMap[propertyName]) {
        realEstateDataMap[propertyName] = {
          name: propertyName,
          value: amount,
          dimensions: asset.dimensions || 'N/A',
          address: asset.address || 'N/A',
          redeemed: false,
          isHistorical: true,
        };
      }
    }
  });

  // First pass: process investments
  transactions.forEach(transaction => {
    const amount = parseFloat(transaction.amount) || 0;
    if (transaction.causeClass === 'Investment') {
      const category = transaction.investmentCategory;
      if (category === 'Business') {
        const businessName = transaction.businessName || 'Unknown Business';
        if (!businessData[businessName]) {
          businessData[businessName] = { name: businessName, totalAmount: 0, totalQuantity: 0 };
        }
        businessData[businessName].totalAmount += amount;
        businessData[businessName].totalQuantity += parseFloat(transaction.quantity) || 0;
      } else if (category === 'Stocks') {
        const stockName = transaction.stockName || 'Unknown Stock';
        if (!stocksData[stockName]) {
          stocksData[stockName] = { name: stockName, totalAmount: 0, totalQuantity: 0 };
        }
        stocksData[stockName].totalAmount += amount;
        stocksData[stockName].totalQuantity += parseFloat(transaction.quantity) || 0;
      } else if (category === 'Real Estate') {
        const propertyName = transaction.propertyName || 'Unnamed Property';
        if (!realEstateDataMap[propertyName]) {
          realEstateDataMap[propertyName] = {
            name: propertyName,
            value: amount,
            dimensions: transaction.dimensions || 'N/A',
            address: transaction.address || 'N/A',
            redeemed: false,
            isHistorical: false,
          };
        }
      }
    }
  });

  // Second pass: process redemptions
  transactions.forEach(transaction => {
    const amount = parseFloat(transaction.amount) || 0;
    if (transaction.causeClass === 'Investment Redemption') {
      const category = transaction.investmentCategory;
      if (category === 'Business') {
        const businessName = transaction.businessName || 'Unknown Business';
        if (businessData[businessName]) {
          const redeemedQuantity = parseFloat(transaction.quantity) || 0;
          const avgBuyPrice = businessData[businessName].totalQuantity > 0 ? businessData[businessName].totalAmount / businessData[businessName].totalQuantity : 0;
          const costBasis = avgBuyPrice * redeemedQuantity;
          businessData[businessName].totalAmount -= costBasis;
          businessData[businessName].totalQuantity -= redeemedQuantity;
        }
      } else if (category === 'Stocks') {
        const stockName = transaction.stockName || 'Unknown Stock';
        if (stocksData[stockName]) {
          const redeemedQuantity = parseFloat(transaction.quantity) || 0;
          const avgBuyPrice = stocksData[stockName].totalQuantity > 0 ? stocksData[stockName].totalAmount / stocksData[stockName].totalQuantity : 0;
          const costBasis = avgBuyPrice * redeemedQuantity;
          stocksData[stockName].totalAmount -= costBasis;
          stocksData[stockName].totalQuantity -= redeemedQuantity;
        }
      } else if (category === 'Real Estate') {
        const propertyName = transaction.property;
        if (realEstateDataMap[propertyName] && !realEstateDataMap[propertyName].redeemed) {
          realEstateDataMap[propertyName].redeemed = true;
          realEstateDataMap[propertyName].sellingPrice = amount;
        }
      }
    }
  });

  Object.values(businessData).forEach(b => {
    b.avgBuyPrice = b.totalQuantity > 0 ? b.totalAmount / b.totalQuantity : 0;
  });
  Object.values(stocksData).forEach(s => {
    s.avgBuyPrice = s.totalQuantity > 0 ? s.totalAmount / s.totalQuantity : 0;
  });

  const processedDebts = debts.map(debt => {
    const paidTillNow = debt.paidTillNow;
    let toReceive;
    if (debt.debtCategory === 'Friendly') {
      toReceive = parseFloat(debt.amount) - paidTillNow;
    } else {
      const interest = parseFloat(debt.interest) || 0;
      const tenure = parseFloat(debt.tenure) || 0;
      const principal = parseFloat(debt.amount);
      const totalWithInterest = (principal * interest * tenure) / 100 + principal;
      toReceive = totalWithInterest - paidTillNow;
    }
    return {
      ...debt,
      paidTillNow,
      toReceive: Math.max(0, toReceive),
      totalLent: parseFloat(debt.amount),
      category: debt.debtCategory,
    };
  });
  
  const finalBusiness = Object.values(businessData).filter(b => b.totalQuantity > 0);
  const finalStocks = Object.values(stocksData).filter(s => s.totalQuantity > 0);
  const finalRealEstate = Object.values(realEstateDataMap).filter(p => !p.redeemed);
  const finalDebts = processedDebts.filter(d => d.toReceive > 0);

  const businessTotal = finalBusiness.reduce((sum, b) => sum + b.totalAmount, 0);
  const stocksTotal = finalStocks.reduce((sum, s) => sum + s.totalAmount, 0);
  const realEstateTotal = finalRealEstate.reduce((sum, p) => sum + p.value, 0);
  const debtTotal = finalDebts.reduce((sum, d) => sum + d.toReceive, 0);

  // The time series generation is complex and depends on dates.
  // For now, we will return an empty array and address it if visualizations are broken.
  const generateTimeSeriesData = () => {
      return [];
  }

  return {
    businessInvestments: finalBusiness,
    stocksInvestments: finalStocks,
    realEstateInvestments: finalRealEstate,
    debtInvestments: finalDebts,
    categoryTotals: {
      business: businessTotal,
      stocks: stocksTotal,
      realEstate: realEstateTotal,
      debt: debtTotal
    },
    totalInvested: businessTotal + stocksTotal + realEstateTotal + debtTotal,
    timeSeriesData: generateTimeSeriesData()
  };
};