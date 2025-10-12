import React, { useState, useEffect } from 'react';
import { Box, TextField, Button, Typography } from '@mui/material';
import { getUserProfile as getUser } from '../../../api/user';

const AccountView = () => {
  const [user, setUser] = useState(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isModified, setIsModified] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      const userData = await getUser();
      if (userData) {
        setUser(userData);
        setName(userData.name);
        setEmail(userData.email);
      }
    };
    fetchUser();
  }, []);

  const handleUpdate = async () => {
    if (!name || !email) {
      setError('Name and email cannot be empty.');
      return;
    }
    try {
      await window.api.updateUser({ name, email, password });
      setSuccess('Account updated successfully.');
      setIsModified(false);
    } catch (err) {
      setError('Failed to update account.');
      console.error(err);
    }
  };

  const handleLogout = () => {
    window.location.reload();
  };

  const handleFieldChange = (setter) => (event) => {
    setter(event.target.value);
    setIsModified(true);
  };

  if (!user) {
    return <Typography>Loading...</Typography>;
  }

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>
        Account Info
      </Typography>
      <TextField
        label="Full Name"
        variant="outlined"
        fullWidth
        margin="normal"
        value={name}
        onChange={handleFieldChange(setName)}
      />
      <TextField
        label="Email Address"
        variant="outlined"
        fullWidth
        margin="normal"
        value={email}
        onChange={handleFieldChange(setEmail)}
      />
      <TextField
        label="New Password"
        type="Password"
        variant="outlined"
        fullWidth
        margin="normal"
        value={password}
        onChange={handleFieldChange(setPassword)}
      />
      {error && (
        <Typography color="error" variant="body2">{error}</Typography>
      )}
      {success && (
        <Typography color="primary" variant="body2">{success}</Typography>
      )}
      <Button
        variant="contained"
        color="primary"
        sx={{ mt: 2 }}
        onClick={handleUpdate}
        disabled={!isModified}
      >
        Save Changes
      </Button>
      <Button
        variant="outlined"
        color="primary"
        sx={{ mt: 2, ml: 2 }}
        onClick={() => window.history.back()}
      >
        Back to Accounts
      </Button>
      <Button
        variant="outlined"
        color="secondary"
        sx={{ mt: 2, ml: 2 }}
        onClick={handleLogout}
      >
        Logout
      </Button>
    </Box>
  );
};

export default AccountView;