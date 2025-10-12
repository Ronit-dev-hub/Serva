import { addBudgetCategory } from '../../../../api/categories';

export const seedDemoCategories = async () => {
  const demoCategories = [
    {
      id: 'demo-1',
      name: 'Groceries',
      budgeted: 500,
      spent: 0,
      notes: 'Monthly grocery budget'
    },
    {
      id: 'demo-2', 
      name: 'Transportation',
      budgeted: 200,
      spent: 0,
      notes: 'Gas, public transport, etc.'
    },
    {
      id: 'demo-3',
      name: 'Entertainment',
      budgeted: 150,
      spent: 0,
      notes: 'Movies, dining out, etc.'
    }
  ];

  try {
    for (const category of demoCategories) {
      await addBudgetCategory(category);
    }
    console.log('Demo categories seeded successfully');
  } catch (error) {
    console.error('Error seeding demo categories:', error);
  }
};