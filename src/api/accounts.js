/**
 * This service handles all interactions with the 'accounts' collection in Firestore.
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
 * Adds a new account to the 'accounts' collection for the current user.
 * @param {object} accountData The account data to save.
 * @returns {Promise<void>}
 */
export const addAccount = async (accountData) => {
  const userId = getCurrentUserId();
  await addDoc(collection(db, 'accounts'), {
    ...accountData,
    userId,
    createdAt: Timestamp.now(),
  });
};

/**
 * Fetches all accounts for the current user from Firestore.
 * @returns {Promise<Array<object>>} A promise that resolves with an array of account objects.
 */
export const getAccounts = async () => {
  const userId = getCurrentUserId();
  const q = query(collection(db, 'accounts'), where('userId', '==', userId));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

/**
 * Updates an existing account in Firestore.
 * @param {string} accountId The ID of the account to update.
 * @param {object} accountData The new data for the account.
 * @returns {Promise<void>}
 */
export const updateAccount = async (accountId, accountData) => {
  const accountDocRef = doc(db, 'accounts', accountId);
  await updateDoc(accountDocRef, accountData);
};

/**
 * Updates the balance of a specific account.
 * @param {string} accountId The ID of the account to update.
 * @param {number} newBalance The new balance.
 * @returns {Promise<void>}
 */
export const updateAccountBalance = async (accountId, newBalance) => {
    const accountDocRef = doc(db, 'accounts', accountId);
    await updateDoc(accountDocRef, { balance: newBalance });
};