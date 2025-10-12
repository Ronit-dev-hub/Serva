import React, { useState } from 'react';
import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material';

import { addAccount } from '../../../api/accounts';

const AddAccountForm = ({ onClose, onAccountAdded }) => {
  const [accountType, setAccountType] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [formValues, setFormValues] = useState({});

  const handleAccountTypeChange = (event) => {
    setAccountType(event.target.value);
    setShowDetails(true);
    setFormValues({});
  };

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormValues((prevValues) => ({ ...prevValues, [name]: value }));
  };

  const handleSubmit = async () => {
    const newAccount = {
      type: accountType,
      ...formValues,
    };
    await addAccount(newAccount);
    onAccountAdded(); // This will trigger the refresh in the parent component
  };

  const renderDetails = () => {
    if (
      accountType === 'Bank account' ||
      accountType === 'Cash in hand' ||
      accountType === 'Trading account' ||
      accountType === 'E-Wallet'
    ) {
      return (
        <Box display="flex" flexDirection="column" gap={2}>
          <TextField
            label="Account Name"
            name="name"
            fullWidth
            onChange={handleInputChange}
          />
          <TextField
            label="Starting Balance"
            name="balance"
            fullWidth
            onChange={handleInputChange}
          />
          <TextField
            label="Notes"
            name="notes"
            fullWidth
            multiline
            rows={4}
            onChange={handleInputChange}
          />
        </Box>
      );
    }
    return null;
  };

  return (
    <Box
      sx={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 600,
        bgcolor: 'background.paper',
        border: '2px solid #000',
        boxShadow: 24,
        p: 4,
      }}
    >
      <Typography variant="h6" component="h2">
        Add Account
      </Typography>
      <FormControl fullWidth sx={{ mt: 2 }}>
        <InputLabel>Account Type</InputLabel>
        <Select value={accountType} onChange={handleAccountTypeChange}>
          <MenuItem value="Bank account">Bank account</MenuItem>
          <MenuItem value="Cash in hand">Cash in hand</MenuItem>
          <MenuItem value="Trading account">Trading account</MenuItem>
          <MenuItem value="E-Wallet">E-Wallet</MenuItem>
        </Select>
      </FormControl>
      <Box mt={2}>{showDetails && renderDetails()}</Box>
      <Button
        onClick={handleSubmit}
        variant="contained"
        color="primary"
        sx={{
          mt: 2,
          padding: '10px 20px',
          fontSize: '1.1rem',
          fontWeight: 'bold',
        }}
      >
        Add Account
      </Button>
    </Box>
  );
};

export default AddAccountForm;