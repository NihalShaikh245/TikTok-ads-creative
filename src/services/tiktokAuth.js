import axios from 'axios';
import { getErrorDescription } from './mockApi';

// Check if we should use mock or real API
const USE_MOCK_API = process.env.REACT_APP_USE_MOCK_API === 'true';

// Generate random state for CSRF protection
export const generateState = () => {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
};

// Store state in session storage
const storeOAuthState = (state) => {
  sessionStorage.setItem('tiktok_oauth_state', state);
};

const getStoredOAuthState = () => {
  return sessionStorage.getItem('tiktok_oauth_state');
};

const clearOAuthState = () => {
  sessionStorage.removeItem('tiktok_oauth_state');
};

// Main OAuth initiation function
export const initiateOAuth = () => {
  if (USE_MOCK_API) {
    return initiateMockOAuth();
  }
  return initiateRealOAuth();
};

const initiateRealOAuth = () => {
  const clientId = process.env.REACT_APP_TIKTOK_CLIENT_ID;
  const redirectUri = encodeURIComponent(process.env.REACT_APP_TIKTOK_REDIRECT_URI);
  const scope = encodeURIComponent(process.env.REACT_APP_TIKTOK_SCOPE);
  const state = generateState();
  
  storeOAuthState(state);
  
  const authUrl = `${process.env.REACT_APP_TIKTOK_AUTH_URL}?` +
    `client_key=${clientId}` +
    `&scope=${scope}` +
    `&response_type=code` +
    `&redirect_uri=${redirectUri}` +
    `&state=${state}`;
  
  // Redirect to TikTok OAuth
  window.location.href = authUrl;
  
  return Promise.resolve();
};

const initiateMockOAuth = () => {
  // For development/testing without real TikTok credentials
  console.log('Using mock OAuth flow');
  
  return new Promise((resolve, reject) => {
    // Simulate OAuth flow with a popup/modal
    const shouldSucceed = Math.random() > 0.2; // 80% success rate
    
    setTimeout(() => {
      if (shouldSucceed) {
        const mockToken = 'mock_access_token_' + Date.now();
        const mockRefreshToken = 'mock_refresh_token_' + Date.now();
        
        localStorage.setItem('tiktok_access_token', mockToken);
        localStorage.setItem('tiktok_refresh_token', mockRefreshToken);
        localStorage.setItem('tiktok_token_expires', Date.now() + 3600000); // 1 hour
        
        // Reload to trigger app state update
        window.location.reload();
        resolve();
      } else {
        // Simulate different error scenarios
        const errors = [
          'access_denied',
          'invalid_client',
          'geo_restricted',
          'server_error'
        ];
        const randomError = errors[Math.floor(Math.random() * errors.length)];
        
        reject(new Error(randomError));
      }
    }, 1500);
  });
};

// Exchange authorization code for access token
export const exchangeCodeForToken = async (code) => {
  if (USE_MOCK_API) {
    return exchangeMockCodeForToken(code);
  }
  return exchangeRealCodeForToken(code);
};

const exchangeRealCodeForToken = async (code) => {
  const clientId = process.env.REACT_APP_TIKTOK_CLIENT_ID;
  const clientSecret = process.env.REACT_APP_TIKTOK_CLIENT_SECRET;
  const redirectUri = process.env.REACT_APP_TIKTOK_REDIRECT_URI;
  
  try {
    const response = await axios.post(
      process.env.REACT_APP_TIKTOK_TOKEN_URL,
      {
        client_key: clientId,
        client_secret: clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri
      },
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Cache-Control': 'no-cache'
        }
      }
    );
    
    if (response.data.error) {
      throw new Error(response.data.error);
    }
    
    return response.data;
    
  } catch (error) {
    console.error('Token exchange error:', error.response?.data || error.message);
    
    // Handle specific TikTok API errors
    if (error.response?.data?.error === 'invalid_client') {
      throw new Error('invalid_client: Invalid client credentials');
    } else if (error.response?.data?.error === 'invalid_grant') {
      throw new Error('invalid_grant: Invalid authorization code');
    } else if (error.response?.status === 403) {
      throw new Error('geo_restricted: API not available in this region');
    } else if (error.response?.status === 429) {
      throw new Error('rate_limit: Too many requests');
    }
    
    throw error;
  }
};

const exchangeMockCodeForToken = async (code) => {
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Simulate different responses based on "code"
  if (code === 'invalid_code') {
    throw new Error('invalid_grant');
  } else if (code === 'geo_blocked') {
    throw new Error('geo_restricted');
  } else if (code === 'client_error') {
    throw new Error('invalid_client');
  }
  
  return {
    access_token: 'mock_access_token_' + Date.now(),
    refresh_token: 'mock_refresh_token_' + Date.now(),
    expires_in: 3600,
    scope: process.env.REACT_APP_TIKTOK_SCOPE,
    open_id: 'mock_open_id_' + Date.now()
  };
};

// Refresh expired token
export const refreshAccessToken = async () => {
  const refreshToken = localStorage.getItem('tiktok_refresh_token');
  
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }
  
  if (USE_MOCK_API) {
    return refreshMockToken(refreshToken);
  }
  
  return refreshRealToken(refreshToken);
};

const refreshRealToken = async (refreshToken) => {
  const clientId = process.env.REACT_APP_TIKTOK_CLIENT_ID;
  const clientSecret = process.env.REACT_APP_TIKTOK_CLIENT_SECRET;
  
  try {
    const response = await axios.post(
      process.env.REACT_APP_TIKTOK_TOKEN_URL,
      {
        client_key: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token'
      },
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );
    
    if (response.data.error) {
      throw new Error(response.data.error);
    }
    
    // Update stored tokens
    localStorage.setItem('tiktok_access_token', response.data.access_token);
    localStorage.setItem('tiktok_refresh_token', response.data.refresh_token);
    localStorage.setItem('tiktok_token_expires', 
      Date.now() + (response.data.expires_in * 1000)
    );
    
    return response.data.access_token;
    
  } catch (error) {
    console.error('Token refresh error:', error);
    
    if (error.response?.data?.error === 'invalid_grant') {
      // Refresh token is invalid, need to re-authenticate
      localStorage.removeItem('tiktok_access_token');
      localStorage.removeItem('tiktok_refresh_token');
      localStorage.removeItem('tiktok_token_expires');
      throw new Error('TOKEN_EXPIRED');
    }
    
    throw error;
  }
};

const refreshMockToken = async (refreshToken) => {
  await new Promise(resolve => setTimeout(resolve, 800));
  
  if (refreshToken === 'invalid_refresh_token') {
    throw new Error('TOKEN_EXPIRED');
  }
  
  const newToken = 'refreshed_token_' + Date.now();
  localStorage.setItem('tiktok_access_token', newToken);
  localStorage.setItem('tiktok_token_expires', Date.now() + 3600000);
  
  return newToken;
};

// Validate token and check expiration
export const validateAccessToken = async (token) => {
  if (!token) return false;
  
  const expiresAt = localStorage.getItem('tiktok_token_expires');
  
  // Check if token is expired
  if (expiresAt && Date.now() > parseInt(expiresAt)) {
    try {
      // Attempt to refresh
      const newToken = await refreshAccessToken();
      return newToken;
    } catch (error) {
      return false;
    }
  }
  
  return token;
};

// Verify token has required permissions
export const verifyTokenPermissions = async (token) => {
  if (USE_MOCK_API) {
    return verifyMockPermissions(token);
  }
  
  return verifyRealPermissions(token);
};

const verifyRealPermissions = async (token) => {
  try {
    // Call TikTok API to verify token and permissions
    const response = await axios.get(
      `${process.env.REACT_APP_TIKTOK_API_BASE}/user/info`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    // Check if we have ads permissions
    const requiredScope = process.env.REACT_APP_TIKTOK_SCOPE;
    const tokenScopes = response.data.scope || '';
    
    if (!tokenScopes.includes(requiredScope)) {
      throw new Error('INSUFFICIENT_PERMISSIONS');
    }
    
    return true;
    
  } catch (error) {
    console.error('Permission verification error:', error);
    
    if (error.response?.status === 401) {
      throw new Error('TOKEN_EXPIRED');
    } else if (error.response?.status === 403) {
      throw new Error('INSUFFICIENT_PERMISSIONS');
    } else if (error.response?.status === 429) {
      throw new Error('rate_limit');
    }
    
    throw error;
  }
};

const verifyMockPermissions = async (token) => {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Simulate different permission scenarios
  if (token === 'no_permission_token') {
    throw new Error('INSUFFICIENT_PERMISSIONS');
  } else if (token === 'expired_token') {
    throw new Error('TOKEN_EXPIRED');
  } else if (token === 'geo_blocked_token') {
    throw new Error('geo_restricted');
  }
  
  return true;
};

// Handle OAuth callback - now integrated into OAuthCallback component
export const handleOAuthCallback = async (code, state) => {
  const storedState = getStoredOAuthState();
  
  // Validate state to prevent CSRF
  if (state !== storedState) {
    throw new Error('Invalid state parameter');
  }
  
  clearOAuthState();
  
  return exchangeCodeForToken(code);
};

// Get user's ad accounts
export const getAdAccounts = async (token) => {
  if (USE_MOCK_API) {
    return getMockAdAccounts(token);
  }
  
  return getRealAdAccounts(token);
};

const getRealAdAccounts = async (token) => {
  try {
    const response = await axios.get(
      `${process.env.REACT_APP_TIKTOK_API_BASE}/advertiser/info`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        params: {
          fields: '["advertiser_id", "advertiser_name", "status"]'
        }
      }
    );
    
    return response.data.data || [];
    
  } catch (error) {
    console.error('Get ad accounts error:', error);
    throw error;
  }
};

const getMockAdAccounts = async (token) => {
  await new Promise(resolve => setTimeout(resolve, 700));
  
  return [
    {
      advertiser_id: '1234567890',
      advertiser_name: 'Mock Ad Account 1',
      status: 'STATUS_ENABLE'
    },
    {
      advertiser_id: '0987654321',
      advertiser_name: 'Mock Ad Account 2',
      status: 'STATUS_ENABLE'
    }
  ];
};

// Check if user is authenticated
export const isAuthenticated = () => {
  const token = localStorage.getItem('tiktok_access_token');
  const expiresAt = localStorage.getItem('tiktok_token_expires');
  
  if (!token || !expiresAt) return false;
  
  // Check if token is expired
  return Date.now() < parseInt(expiresAt);
};

// Logout function
export const logout = () => {
  localStorage.removeItem('tiktok_access_token');
  localStorage.removeItem('tiktok_refresh_token');
  localStorage.removeItem('tiktok_token_expires');
  localStorage.removeItem('selected_ad_account');
  
  // If using real OAuth, might want to call TikTok's logout endpoint
  // For now, just clear local storage
  window.location.href = '/';
};