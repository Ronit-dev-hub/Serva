/**
 * This service handles all interactions with the 'categories' and 'budgetCategories' collections in Firestore.
 */

import { db, auth } from '../firebase';
import {
  collection,
  doc,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
} from 'firebase/firestore';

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

// --- TRANSACTION CATEGORIES ---

export const getCategories = async () => {
  const userId = getCurrentUserId();
  const q = query(collection(db, 'categories'), where('userId', '==', userId));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const addCategory = async (category) => {
  const userId = getCurrentUserId();
  await addDoc(collection(db, 'categories'), { ...category, userId });
};

export const updateCategory = async (categoryId, category) => {
  const docRef = doc(db, 'categories', categoryId);
  await updateDoc(docRef, category);
};

export const deleteCategory = async (categoryId) => {
  await deleteDoc(doc(db, 'categories', categoryId));
};


// --- BUDGET CATEGORIES ---

export const getBudgetCategories = async () => {
  const userId = getCurrentUserId();
  const q = query(collection(db, 'budgetCategories'), where('userId', '==', userId));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const addBudgetCategory = async (category) => {
  const userId = getCurrentUserId();
  await addDoc(collection(db, 'budgetCategories'), { ...category, userId });
};

export const updateBudgetCategory = async (categoryId, category) => {
  const docRef = doc(db, 'budgetCategories', categoryId);
  await updateDoc(docRef, category);
};

export const deleteBudgetCategory = async (categoryId) => {
  await deleteDoc(doc(db, 'budgetCategories', categoryId));
};