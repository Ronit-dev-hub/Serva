import React, { useState, useEffect } from 'react';
import { Typography } from '@mui/material';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import SignupView from './features/authentication/components/SignupView';
import LoginView from './features/authentication/components/LoginView';
import WelcomeView from './features/authentication/components/WelcomeView';
import MainLayout from './features/dashboard/components/MainLayout';

function App() {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      if (authUser) {
        // User is signed in, get their data from Firestore
        const userDocRef = doc(db, 'users', authUser.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          setUser({
            uid: authUser.uid,
            email: authUser.email,
            ...userDoc.data(),
          });
        } else {
          // Handle case where user exists in Auth but not Firestore
          setUser({ uid: authUser.uid, email: authUser.email });
        }
      } else {
        // User is signed out
        setUser(null);
      }
      setIsLoading(false);
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
  };

  if (isLoading) {
    return <Typography>Loading...</Typography>;
  }

  return (
    <BrowserRouter>
      <Routes>
        {user ? (
          <Route path="/*" element={<MainLayout user={user} onLogout={handleLogout} onTransactionAdded={handleTransactionAdded} />} />
        ) : (
          <>
            <Route path="/" element={<WelcomeView />} />
            <Route path="/login" element={<LoginView />} />
            <Route path="/signup" element={<SignupView />} />
          </>
        )}
      </Routes>
    </BrowserRouter>
  );

  function handleTransactionAdded(transaction) {
    // This function will be passed to the ConsoleView and then to the AddTransactionForm.
    // It will be called when a new transaction is added, triggering a re-render.
    console.log('Transaction added in App.js:', transaction);
  }
}

export default App;