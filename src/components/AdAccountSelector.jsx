import React, { useState, useEffect } from 'react';
import { getAdAccounts } from '../services/tiktokApi';
import LoadingSpinner from './LoadingSpinner';

const AdAccountSelector = ({ accessToken, onAccountSelect, selectedAccount, onError }) => {
  const [accounts, setAccounts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    fetchAdAccounts();
  }, [accessToken]);

  const fetchAdAccounts = async () => {
    setIsLoading(true);
    try {
      const response = await getAdAccounts(accessToken);
      
      if (response.code === 0) {
        const accountList = response.data.list.filter(account => 
          account.status === 'STATUS_ENABLE'
        );
        
        setAccounts(accountList);
        
        // Auto-select first account if none selected
        if (!selectedAccount && accountList.length > 0) {
          onAccountSelect(accountList[0]);
        }
      } else {
        throw new Error('Failed to fetch ad accounts');
      }
    } catch (error) {
      console.error('Error fetching ad accounts:', error);
      onError({
        title: 'Failed to Load Accounts',
        message: 'Unable to load your TikTok ad accounts. Please try again.',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAccountSelect = (account) => {
    onAccountSelect(account);
    setIsDropdownOpen(false);
  };

  const handleRefresh = () => {
    fetchAdAccounts();
  };

  if (isLoading) {
    return (
      <div className="ad-account-selector loading">
        <LoadingSpinner size="small" />
        <span>Loading ad accounts...</span>
      </div>
    );
  }

  if (accounts.length === 0) {
    return (
      <div className="ad-account-selector empty">
        <div className="empty-state">
          <span className="empty-icon">⚠️</span>
          <p>No active ad accounts found</p>
          <button onClick={handleRefresh} className="refresh-btn">
            Refresh
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="ad-account-selector">
      <div className="selector-header">
        <label>Ad Account</label>
        <button 
          onClick={handleRefresh}
          className="refresh-btn"
          title="Refresh accounts"
        >
          ↻
        </button>
      </div>
      
      <div className={`dropdown ${isDropdownOpen ? 'open' : ''}`}>
        <div 
          className="dropdown-toggle"
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        >
          {selectedAccount ? (
            <div className="selected-account">
              <span className="account-name">{selectedAccount.advertiser_name}</span>
              <span className="account-id">ID: {selectedAccount.advertiser_id}</span>
              <span className="dropdown-arrow">{isDropdownOpen ? '▲' : '▼'}</span>
            </div>
          ) : (
            <div className="placeholder">
              Select an ad account
              <span className="dropdown-arrow">▼</span>
            </div>
          )}
        </div>
        
        {isDropdownOpen && (
          <div className="dropdown-menu">
            {accounts.map(account => (
              <div
                key={account.advertiser_id}
                className={`dropdown-item ${selectedAccount?.advertiser_id === account.advertiser_id ? 'selected' : ''}`}
                onClick={() => handleAccountSelect(account)}
              >
                <div className="account-info">
                  <span className="account-name">{account.advertiser_name}</span>
                  <span className="account-details">
                    ID: {account.advertiser_id} • {account.currency} • {account.timezone}
                  </span>
                </div>
                {selectedAccount?.advertiser_id === account.advertiser_id && (
                  <span className="checkmark">✓</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      
      {selectedAccount && (
        <div className="account-details-panel">
          <div className="detail-row">
            <span className="detail-label">Account ID:</span>
            <span className="detail-value">{selectedAccount.advertiser_id}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Currency:</span>
            <span className="detail-value">{selectedAccount.currency}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Timezone:</span>
            <span className="detail-value">{selectedAccount.timezone}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">Status:</span>
            <span className="status-badge enabled">Active</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdAccountSelector;