import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { handleOAuthCallback, exchangeCodeForToken } from '../services/tiktokAuth';
import LoadingSpinner from './LoadingSpinner';
import ErrorBanner from './ErrorBanner';

const OAuthCallback = ({ onAuthSuccess, onAuthError }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const processCallback = async () => {
      try {
        const searchParams = new URLSearchParams(location.search);
        const code = searchParams.get('code');
        const errorParam = searchParams.get('error');
        const errorDescription = searchParams.get('error_description');

        // Check for OAuth errors from TikTok
        if (errorParam) {
          throw new Error(`OAuth Error: ${errorDescription || errorParam}`);
        }

        if (!code) {
          throw new Error('No authorization code received');
        }

        // Exchange code for access token
        const tokenData = await exchangeCodeForToken(code);
        
        // Store token and notify parent
        localStorage.setItem('tiktok_access_token', tokenData.access_token);
        localStorage.setItem('tiktok_refresh_token', tokenData.refresh_token);
        localStorage.setItem('tiktok_token_expires', 
          Date.now() + (tokenData.expires_in * 1000)
        );
        
        onAuthSuccess(tokenData.access_token);
        
        // Redirect to main app
        navigate('/', { replace: true });
        
      } catch (err) {
        console.error('OAuth callback error:', err);
        
        const userFriendlyError = getHumanReadableError(err.message);
        setError(userFriendlyError);
        onAuthError(userFriendlyError);
        
        // Redirect to main page after showing error
        setTimeout(() => {
          navigate('/', { replace: true });
        }, 5000);
      } finally {
        setIsLoading(false);
      }
    };

    processCallback();
  }, [location, navigate, onAuthSuccess, onAuthError]);

  const getHumanReadableError = (errorMessage) => {
    const errorMap = {
      'invalid_client': 'Invalid TikTok App configuration. Please check your Client ID and Secret.',
      'invalid_grant': 'Authorization code is invalid or has expired. Please try again.',
      'unauthorized_client': 'This app is not authorized to request access.',
      'access_denied': 'Access was denied. Please authorize all required permissions.',
      'unsupported_response_type': 'Unsupported response type.',
      'invalid_scope': 'Invalid permission scope requested.',
      'server_error': 'TikTok server error. Please try again later.',
      'temporarily_unavailable': 'TikTok service is temporarily unavailable.',
      'geo_restricted': 'This feature is not available in your region.',
      'permission_denied': 'Required ads permissions were not granted.'
    };

    for (const [key, message] of Object.entries(errorMap)) {
      if (errorMessage.toLowerCase().includes(key)) {
        return {
          title: 'Authorization Failed',
          message,
          type: 'error'
        };
      }
    }

    return {
      title: 'Authorization Failed',
      message: 'Failed to connect to TikTok Ads. Please try again.',
      type: 'error'
    };
  };

  if (isLoading) {
    return (
      <div className="oauth-callback">
        <div className="callback-card">
          <LoadingSpinner size="large" />
          <h2>Connecting to TikTok Ads...</h2>
          <p>Please wait while we complete the authorization process.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="oauth-callback">
        <div className="callback-card">
          <ErrorBanner error={error} onClose={() => {}} />
          <p>Redirecting you back to the app...</p>
        </div>
      </div>
    );
  }

  return null;
};

export default OAuthCallback;