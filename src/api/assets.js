/**
 * This service handles all interactions with the 'historicalAssets' collection in Firestore.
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

export const getHistoricalAssets = async () => {
  const userId = getCurrentUserId();
  const q = query(collection(db, 'historicalAssets'), where('userId', '==', userId));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const addHistoricalAsset = async (asset) => {
  const userId = getCurrentUserId();
  await addDoc(collection(db, 'historicalAssets'), { ...asset, userId });
};

export const updateHistoricalAsset = async (assetId, asset) => {
  const docRef = doc(db, 'historicalAssets', assetId);
  await updateDoc(docRef, asset);
};

export const deleteHistoricalAsset = async (assetId) => {
  await deleteDoc(doc(db, 'historicalAssets', assetId));
};