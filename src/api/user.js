/**
 * This service handles all interactions with the 'users' collection in Firestore.
 */

import { db, auth } from '../firebase';
import { doc, getDoc, updateDoc } from 'firebase/firestore';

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
 * Fetches the current user's profile from the 'users' collection in Firestore.
 * @returns {Promise<object|null>} A promise that resolves with the user's profile data or null if not found.
 */
export const getUserProfile = async () => {
  const userId = getCurrentUserId();
  const userDocRef = doc(db, 'users', userId);
  const userDoc = await getDoc(userDocRef);
  return userDoc.exists() ? { id: userDoc.id, ...userDoc.data() } : null;
};

/**
 * Updates the current user's profile in Firestore.
 * @param {object} userData The user data to update.
 * @returns {Promise<void>}
 */
export const updateUser = async (userData) => {
  const userId = getCurrentUserId();
  const userDocRef = doc(db, 'users', userId);
  await updateDoc(userDocRef, userData);
};