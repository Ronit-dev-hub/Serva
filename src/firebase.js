// src/firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBO1fsTbSZO7JfnESbNaIEqVz7cQWEEMMg",
  authDomain: "serva-aica.firebaseapp.com",
  projectId: "serva-aica",
  storageBucket: "serva-aica.firebasestorage.app",
  messagingSenderId: "654724564755",
  appId: "1:654724564755:web:02d8246e531ec211757ce6"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);