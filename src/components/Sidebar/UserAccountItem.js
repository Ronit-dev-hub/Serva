import React from 'react';
import './Sidebar.css';

const UserAccountItem = ({ name, balance }) => {
  return (
    <div className="user-account-item">
      <span className="account-name">{name}</span>
      <span className="account-balance">{balance}</span>
    </div>
  );
};

export default UserAccountItem;