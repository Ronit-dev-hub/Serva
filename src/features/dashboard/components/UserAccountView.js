import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, TextField, Button, Typography } from '@mui/material';
import { getUserProfile, updateUser } from '../../../api/user';

const UserAccountView = ({ onLogout }) => {
  const [user, setUser] = useState({ name: '', email: '', password: '' });
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      const storedUser = await getUserProfile();
      if (storedUser) {
        setUser(storedUser);
      }
    };
    fetchUser();
  }, []);

  const handleChange = (e) => {
    setUser({ ...user, [e.target.name]: e.target.value });
  };

  const handleSaveChanges = async () => {
    await updateUser(user);
    alert('Changes saved successfully!');
  };

  const handleLogout = () => {
    onLogout(); // Call the passed onLogout prop
    navigate('/');
  };

  return (
    <Box className="user-account-view">
      <Typography variant="h4" gutterBottom>
        User Account
      </Typography>
      <TextField
        label="Name"
        name="name"
        value={user.name}
        onChange={handleChange}
        fullWidth
        margin="normal"
      />
      <TextField
        label="Email"
        name="email"
        value={user.email}
        onChange={handleChange}
        fullWidth
        margin="normal"
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        value={user.password}
        onChange={handleChange}
        fullWidth
        margin="normal"
      />
      <Button variant="contained" color="primary" onClick={handleSaveChanges}>
        Save Changes
      </Button>
      <Button variant="outlined" color="secondary" onClick={handleLogout} style={{ marginLeft: '10px' }}>
        Logout
      </Button>
    </Box>
  );
};

export default UserAccountView;