import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Tooltip } from '@mui/material';
import './console/Console.css';
import MonthSelector from './console/MonthSelector';
import IncomeExpenseOverview from './console/IncomeExpenseOverview';
import BudgetCategoryList from './console/BudgetCategoryList';
import BudgetCategoryModal from './console/BudgetCategoryModal';
import { getTransactions } from '../../../api/transactions';
import { getBudgetCategories, addBudgetCategory, updateBudgetCategory, deleteBudgetCategory } from '../../../api/categories';

const ConsoleView = () => {
  const navigate = useNavigate();
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return now.toISOString().slice(0, 7);
  });
  const [transactions, setTransactions] = useState([]);
  const [budgetCategories, setBudgetCategories] = useState([]);
  const [, setIsLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [fetchedTransactions, fetchedCategories] = await Promise.all([
        getTransactions(),
        getBudgetCategories()
      ]);
      setTransactions(fetchedTransactions);
      
      const categoriesWithSpent = fetchedCategories.map(category => {
        const spent = calculateSpentForCategory(category.name, fetchedTransactions);
        const monthlyBudgets = category.monthlyBudgets || {};
        const budgeted = monthlyBudgets[selectedMonth] || 0;
        return { ...category, spent, budgeted };
      });
      setBudgetCategories(categoriesWithSpent);

    } catch (error) {
      console.error('Error loading console data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedMonth, fetchData]);

  const calculateSpentForCategory = (categoryName, currentTransactions) => {
    const filteredTransactions = currentTransactions.filter(t => {
      const transactionDate = new Date(t.date);
      const monthStart = new Date(selectedMonth + '-01');
      const monthEnd = new Date(selectedMonth + '-01');
      monthEnd.setMonth(monthEnd.getMonth() + 1);
      return transactionDate >= monthStart && transactionDate < monthEnd;
    });

    return filteredTransactions
      .filter(t => t.type === 'Expense' && t.causeClass === 'Goods & Services' && t.category === categoryName)
      .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);
  };

  const calculateIncomeExpense = () => {
    const filteredTransactions = transactions.filter(t => {
      const transactionDate = new Date(t.date);
      const monthStart = new Date(selectedMonth + '-01');
      const monthEnd = new Date(selectedMonth + '-01');
      monthEnd.setMonth(monthEnd.getMonth() + 1);
      return transactionDate >= monthStart && transactionDate < monthEnd;
    });

    const income = { physicalComp: 0, dividends: 0, assetRedemption: 0 };
    const expense = { goodsServices: 0, debtRepayment: 0, investments: 0 };

    filteredTransactions.forEach(t => {
      const amount = parseFloat(t.amount) || 0;
      if (t.type === 'Income' && t.causeClass !== 'Debt') {
        if (t.causeClass === 'Physical Compensation') income.physicalComp += amount;
        else if (t.causeClass === 'Dividend') income.dividends += amount;
        else if (t.causeClass === 'Investment Redemption') income.assetRedemption += amount;
      } else if (t.type === 'Expense') {
        if (t.causeClass === 'Goods & Services') expense.goodsServices += amount;
        else if (t.causeClass === 'Debt Repayment') expense.debtRepayment += amount;
        else if (t.causeClass === 'Investment') expense.investments += amount;
      }
    });

    return { income, expense };
  };

  const handleVisualize = () => {
    navigate('/console/visualize');
  };

  const handleAddCategory = () => {
    setEditingCategory(null);
    setModalOpen(true);
  };

  const handleEditCategory = (category) => {
    setEditingCategory(category);
    setModalOpen(true);
  };

  const handleSaveCategory = async (categoryData) => {
    try {
      const monthlyBudgets = editingCategory?.monthlyBudgets || {};
      monthlyBudgets[selectedMonth] = categoryData.budgeted;
      
      const categoryWithMonthlyBudgets = {
        ...categoryData,
        monthlyBudgets,
        budgeted: undefined // Remove global budgeted field
      };
      
      if (editingCategory) {
        await updateBudgetCategory(categoryWithMonthlyBudgets);
      } else {
        await addBudgetCategory(categoryWithMonthlyBudgets);
      }
      await fetchData();
    } catch (error) {
      console.error('Error saving category:', error);
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    if (window.confirm('Are you sure you want to delete this category?')) {
      try {
        await deleteBudgetCategory(categoryId);
        await fetchData();
      } catch (error) {
        console.error('Error deleting category:', error);
      }
    }
  };

  const handleRolloverCategory = async (category) => {
    const nextMonth = getNextMonth(selectedMonth);
    const rolloverKey = `${selectedMonth}-${nextMonth}`;
    const rolledOverMonths = category.rolledOverMonths || [];
    
    if (rolledOverMonths.includes(rolloverKey)) {
      alert(`${category.name} has already been rolled over from ${selectedMonth} to ${nextMonth}`);
      return;
    }
    
    const difference = category.budgeted - category.spent;
    const monthlyBudgets = { ...category.monthlyBudgets };
    const currentNextMonthBudget = monthlyBudgets[nextMonth] || 0;
    monthlyBudgets[nextMonth] = currentNextMonthBudget + difference;
    
    await updateBudgetCategory({
      ...category,
      monthlyBudgets,
      rolledOverMonths: [...rolledOverMonths, rolloverKey]
    });
    
    await fetchData();
    alert(`${category.name} budget rolled over to ${nextMonth}`);
  };

  const handleCopyBudgets = async () => {
    const nextMonth = getNextMonth(selectedMonth);
    const updatedCategories = [];
    
    for (const category of budgetCategories) {
      const monthlyBudgets = { ...category.monthlyBudgets };
      monthlyBudgets[nextMonth] = category.budgeted;
      
      updatedCategories.push({
        ...category,
        monthlyBudgets
      });
    }
    
    for (const category of updatedCategories) {
      await updateBudgetCategory(category);
    }
    
    alert(`Budgets copied to ${nextMonth}`);
  };

  const getNextMonth = (currentMonth) => {
    const date = new Date(currentMonth + '-01');
    date.setMonth(date.getMonth() + 1);
    return date.toISOString().slice(0, 7);
  };

  const { income, expense } = useMemo(() => calculateIncomeExpense(), [transactions, selectedMonth, calculateIncomeExpense]);

  return (
    <Box className="console-view" sx={{ p: 2 }}>
      <MonthSelector
        selectedMonth={selectedMonth}
        onMonthChange={setSelectedMonth}
        onVisualize={handleVisualize}
      />
      
      <IncomeExpenseOverview
        incomeData={income}
        expenseData={expense}
      />
      
      <Box sx={{ mb: 2 }}>
        <Tooltip title="Copy current month's budgeted amounts for all categories to next month">
          <span>
            <Button 
              variant="outlined" 
              onClick={handleCopyBudgets}
              disabled={budgetCategories.length === 0}
            >
              Copy All Budgets to Next Month
            </Button>
          </span>
        </Tooltip>
      </Box>
      
      <BudgetCategoryList
        categories={budgetCategories}
        onAddCategory={handleAddCategory}
        onEditCategory={handleEditCategory}
        onDeleteCategory={handleDeleteCategory}
        onRolloverCategory={handleRolloverCategory}
        selectedMonth={selectedMonth}
      />
      
      <BudgetCategoryModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveCategory}
        category={editingCategory}
        selectedMonth={selectedMonth}
      />
    </Box>
  );
};

export default ConsoleView;