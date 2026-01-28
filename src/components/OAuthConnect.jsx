import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { initiateOAuth } from '../services/tiktokAuth';
import LoadingSpinner from './LoadingSpinner';
import ErrorBanner from './ErrorBanner';

const OAuthConnect = ({ onAuthSuccess, onAuthError }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [localError, setLocalError] = useState(null);
  const [oauthStep, setOauthStep] = useState(null);
  const navigate = useNavigate();

  const handleConnect = async () => {
    setIsLoading(true);
    setLocalError(null);
    setOauthStep('initiating');
    
    try {
      await initiateOAuth();
      setOauthStep('redirecting');
      
      // If using mock OAuth, it will handle redirect internally
      // For real OAuth, user will be redirected to TikTok
    } catch (error) {
      console.error('OAuth initiation error:', error);
      
      const userFriendlyError = getHumanReadableError(error.message);
      setLocalError(userFriendlyError);
      onAuthError(userFriendlyError);
      setOauthStep(null);
    } finally {
      setIsLoading(false);
    }
  };

  const getHumanReadableError = (errorMessage) => {
    const errorMap = {
      'invalid_client': {
        title: 'App Configuration Error',
        message: 'Invalid TikTok App configuration. Please check your Client ID and Secret in the .env file.',
        type: 'error',
        fixHint: 'Update REACT_APP_TIKTOK_CLIENT_ID and REACT_APP_TIKTOK_CLIENT_SECRET in your .env file'
      },
      'access_denied': {
        title: 'Access Denied',
        message: 'You denied the required permissions. Please authorize all permissions to continue.',
        type: 'warning',
        fixHint: 'Click "Connect" again and make sure to check all permission boxes'
      },
      'geo_restricted': {
        title: 'Geo Restriction',
        message: 'TikTok Ads API is not available in your region.',
        type: 'error',
        fixHint: 'Use a VPN or check TikTok Ads availability in your region'
      }
    };

    for (const [key, error] of Object.entries(errorMap)) {
      if (errorMessage.toLowerCase().includes(key)) {
        return error;
      }
    }

    return {
      title: 'Connection Failed',
      message: 'Failed to connect to TikTok Ads. Please try again.',
      type: 'error',
      fixHint: 'Check your internet connection and try again'
    };
  };

  const handleUseMockAccount = () => {
    setIsLoading(true);
    setOauthStep('mock_auth');
    
    // Simulate OAuth with mock data
    setTimeout(() => {
      const mockToken = 'mock_access_token_' + Date.now();
      localStorage.setItem('tiktok_access_token', mockToken);
      localStorage.setItem('tiktok_refresh_token', 'mock_refresh_token_' + Date.now());
      localStorage.setItem('tiktok_token_expires', Date.now() + 3600000);
      
      onAuthSuccess(mockToken);
      navigate('/');
    }, 1000);
  };

  return (
    <div className="oauth-connect">
      <div className="oauth-card">
        <h2>Connect TikTok Ads Account</h2>
        
        {oauthStep === 'redirecting' && (
          <div className="oauth-redirecting">
            <LoadingSpinner size="large" />
            <h3>Redirecting to TikTok...</h3>
            <p>You will be redirected to TikTok to authorize this application.</p>
            <p className="redirect-note">
              If you are not redirected automatically,{' '}
              <a href="#" onClick={(e) => { e.preventDefault(); handleConnect(); }}>
                click here
              </a>.
            </p>
          </div>
        )}

        {oauthStep === 'mock_auth' && (
          <div className="oauth-redirecting">
            <LoadingSpinner size="large" />
            <h3>Setting up Mock Account...</h3>
            <p>Creating a demo TikTok Ads account with sample data.</p>
          </div>
        )}

        {!oauthStep && (
          <>
            <p className="oauth-description">
              Connect your TikTok Ads account to create and manage campaigns. 
              You'll be redirected to TikTok to authorize this application.
            </p>
            
            <div className="oauth-scopes">
              <h3>Required Permissions:</h3>
              <ul>
                <li>✅ ads.management - Create and manage ads</li>
                <li>✅ ads.music - Access and upload music</li>
                <li>✅ ads.creative - Upload creative assets</li>
                <li>✅ ads.reporting - View campaign performance</li>
              </ul>
              
              <div className="scope-note">
                <p>
                  <strong>Note:</strong> These permissions are required for full functionality.
                  You can revoke access at any time from your TikTok account settings.
                </p>
              </div>
            </div>

            {localError && (
              <ErrorBanner 
                error={localError} 
                onClose={() => setLocalError(null)} 
              />
            )}

            <div className="oauth-buttons">
              <button 
                onClick={handleConnect}
                disabled={isLoading}
                className="connect-btn primary"
              >
                {isLoading ? (
                  <>
                    <LoadingSpinner size="small" />
                    Connecting...
                  </>
                ) : (
                  'Connect TikTok Ads Account'
                )}
              </button>

              {process.env.REACT_APP_USE_MOCK_API === 'true' && (
                <button
                  onClick={handleUseMockAccount}
                  disabled={isLoading}
                  className="connect-btn secondary"
                >
                  Use Mock Account (Demo)
                </button>
              )}
            </div>

            <div className="oauth-notes">
              <div className="oauth-note warning">
                <h4>⚠️ Important Notes:</h4>
                <ul>
                  <li>Some TikTok Ads APIs are geo-restricted</li>
                  <li>Make sure your TikTok account has Ads Manager access</li>
                  <li>You need a TikTok for Business account</li>
                </ul>
              </div>
              
              <div className="oauth-note info">
                <h4>ℹ️ Development Setup:</h4>
                <p>
                  For development, update your .env file with TikTok Developer credentials
                  or use the mock account option above.
                </p>
                <code className="env-example">
                  REACT_APP_TIKTOK_CLIENT_ID=your_client_id<br />
                  REACT_APP_TIKTOK_CLIENT_SECRET=your_client_secret
                </code>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default OAuthConnect;