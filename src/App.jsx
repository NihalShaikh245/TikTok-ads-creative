import React, { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import OAuthConnect from './components/OAuthConnect';
import OAuthCallback from './components/OAuthCallback';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorBoundary from './components/ErrorBoundary';
import { validateAccessToken, verifyTokenPermissions } from './services/tiktokAuth';
import './styles.css';

// Lazy load components for better performance
const AdCreationForm = lazy(() => import('./components/AdCreationForm'));
const AnalyticsDashboard = lazy(() => import('./components/AnalyticsDashboard'));
const ABTestCreator = lazy(() => import('./components/ABTestCreator'));
const MediaLibrary = lazy(() => import('./components/MediaLibrary'));
const TeamManagement = lazy(() => import('./components/TeamManagement'));
const AuditLog = lazy(() => import('./components/AuditLog'));
const ComplianceTools = lazy(() => import('./components/ComplianceTools'));
const AutomationRules = lazy(() => import('./components/AutomationRules'));
const CampaignsList = lazy(() => import('./components/CampaignsList'));

const AppContent = () => {
  const [accessToken, setAccessToken] = useState(null);
  const [isTokenValid, setIsTokenValid] = useState(false);
  const [isCheckingToken, setIsCheckingToken] = useState(true);
  const [globalError, setGlobalError] = useState(null);
  const [createdAdData, setCreatedAdData] = useState(null);
  const [userPermissions, setUserPermissions] = useState({});

  useEffect(() => {
    checkTokenValidity();
    registerServiceWorker();
    initializeMonitoring();
  }, []);

  const checkTokenValidity = async () => {
    setIsCheckingToken(true);
    try {
      const token = localStorage.getItem('tiktok_access_token');
      if (token) {
        const validToken = await validateAccessToken(token);
        if (validToken) {
          const permissions = await verifyTokenPermissions(validToken);
          setAccessToken(validToken);
          setIsTokenValid(true);
          setUserPermissions(permissions);
        } else {
          clearAuthData();
        }
      }
    } catch (error) {
      console.error('Token validation error:', error);
      clearAuthData();
      
      if (error.message === 'TOKEN_EXPIRED') {
        setGlobalError({
          title: 'Session Expired',
          message: 'Your TikTok Ads session has expired. Please reconnect your account.',
          type: 'warning'
        });
      } else if (error.message === 'INSUFFICIENT_PERMISSIONS') {
        setGlobalError({
          title: 'Permissions Required',
          message: 'Additional permissions are required. Please reconnect your TikTok Ads account.',
          type: 'error'
        });
      }
    } finally {
      setIsCheckingToken(false);
    }
  };

  const registerServiceWorker = () => {
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js')
          .then(registration => {
            console.log('ServiceWorker registration successful:', registration);
          })
          .catch(error => {
            console.log('ServiceWorker registration failed:', error);
          });
      });
    }
  };

  const initializeMonitoring = () => {
    // Initialize performance monitoring
    if (process.env.REACT_APP_SENTRY_DSN) {
      import('@sentry/react').then(Sentry => {
        Sentry.init({
          dsn: process.env.REACT_APP_SENTRY_DSN,
          environment: process.env.REACT_APP_APP_ENV,
          release: process.env.REACT_APP_VERSION,
          integrations: [new Sentry.BrowserTracing()],
          tracesSampleRate: 0.1,
        });
      });
    }

    // Initialize Google Analytics
    if (process.env.REACT_APP_GA_TRACKING_ID) {
      window.dataLayer = window.dataLayer || [];
      function gtag(){ window.dataLayer.push(arguments); }
      gtag('js', new Date());
      gtag('config', process.env.REACT_APP_GA_TRACKING_ID);
    }
  };

  const clearAuthData = () => {
    localStorage.removeItem('tiktok_access_token');
    localStorage.removeItem('tiktok_refresh_token');
    localStorage.removeItem('tiktok_token_expires');
    setAccessToken(null);
    setIsTokenValid(false);
    setUserPermissions({});
  };

  const handleLogout = () => {
    clearAuthData();
    setGlobalError(null);
    setCreatedAdData(null);
  };

  const handleAuthSuccess = (token) => {
    setAccessToken(token);
    setIsTokenValid(true);
    setGlobalError(null);
  };

  const handleAuthError = (error) => {
    setGlobalError(error);
  };

  const handleAdCreated = (adData) => {
    setCreatedAdData(adData);
  };

  const handleABTestCreated = (testData) => {
    if (testData) {
      setGlobalError({
        title: 'A/B Test Created',
        message: `Test "${testData.testName}" has been scheduled.`,
        type: 'success'
      });
    }
  };

  const checkPermission = (permission) => {
    return userPermissions[permission] === true;
  };

  if (isCheckingToken) {
    return (
      <div className="app-loading">
        <div className="loading-content">
          <LoadingSpinner size="large" />
          <h2>Checking authentication...</h2>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        {/* OAuth Callback Route */}
        <Route path="/oauth/callback" element={
          <OAuthCallback 
            onAuthSuccess={handleAuthSuccess}
            onAuthError={handleAuthError}
          />
        } />

        {/* Main App Routes */}
        <Route path="/*" element={
          !isTokenValid ? (
            <div className="auth-container">
              <OAuthConnect 
                onAuthSuccess={handleAuthSuccess}
                onAuthError={handleAuthError}
              />
            </div>
          ) : (
            <Layout 
              accessToken={accessToken}
              onLogout={handleLogout}
              globalError={globalError}
              onCloseError={() => setGlobalError(null)}
              userPermissions={userPermissions}
            >
              <Suspense fallback={<LoadingSpinner size="large" />}>
                <Routes>
                  {/* Core Features */}
                  <Route path="/" element={
                    <AdCreationForm 
                      key={createdAdData ? 'new' : 'existing'}
                      accessToken={accessToken}
                      onError={setGlobalError}
                      onAdCreated={handleAdCreated}
                      userPermissions={userPermissions}
                    />
                  } />
                  
                  <Route path="/analytics" element={
                    createdAdData ? (
                      <AnalyticsDashboard
                        accessToken={accessToken}
                        advertiserId={createdAdData.advertiserId}
                        adId={createdAdData.adId}
                        onError={setGlobalError}
                        userPermissions={userPermissions}
                      />
                    ) : (
                      <div className="no-analytics">
                        <h2>Analytics Dashboard</h2>
                        <p>Create your first ad to see performance analytics.</p>
                      </div>
                    )
                  } />
                  
                  <Route path="/ab-testing" element={
                    createdAdData && checkPermission('canCreateABTests') ? (
                      <ABTestCreator
                        baseAdData={createdAdData}
                        accessToken={accessToken}
                        advertiserId={createdAdData.advertiserId}
                        onTestCreated={handleABTestCreated}
                        onError={setGlobalError}
                      />
                    ) : (
                      <div className="no-ab-test">
                        <h2>A/B Testing</h2>
                        <p>{!createdAdData ? 'Create an ad first to set up A/B tests.' : 'You do not have permission to create A/B tests.'}</p>
                      </div>
                    )
                  } />
                  
                  <Route path="/media-library" element={
                    checkPermission('canManageMedia') ? (
                      <MediaLibrary
                        accessToken={accessToken}
                        advertiserId={createdAdData?.advertiserId}
                        onError={setGlobalError}
                      />
                    ) : (
                      <div className="no-permission">
                        <h2>Media Library</h2>
                        <p>You do not have permission to access the media library.</p>
                      </div>
                    )
                  } />
                  
                  <Route path="/campaigns" element={
                    checkPermission('canViewCampaigns') ? (
                      <CampaignsList
                        accessToken={accessToken}
                        onError={setGlobalError}
                      />
                    ) : (
                      <div className="no-permission">
                        <h2>Campaigns</h2>
                        <p>You do not have permission to view campaigns.</p>
                      </div>
                    )
                  } />
                  
                  {/* Enterprise Features */}
                  <Route path="/team" element={
                    checkPermission('canManageTeam') ? (
                      <TeamManagement
                        accessToken={accessToken}
                        advertiserId={createdAdData?.advertiserId}
                        onError={setGlobalError}
                      />
                    ) : (
                      <div className="no-permission">
                        <h2>Team Management</h2>
                        <p>You do not have permission to manage team members.</p>
                      </div>
                    )
                  } />
                  
                  <Route path="/audit-log" element={
                    checkPermission('canViewAuditLog') ? (
                      <AuditLog
                        accessToken={accessToken}
                        advertiserId={createdAdData?.advertiserId}
                        onError={setGlobalError}
                      />
                    ) : (
                      <div className="no-permission">
                        <h2>Audit Log</h2>
                        <p>You do not have permission to view the audit log.</p>
                      </div>
                    )
                  } />
                  
                  <Route path="/compliance" element={
                    checkPermission('canManageCompliance') ? (
                      <ComplianceTools
                        accessToken={accessToken}
                        advertiserId={createdAdData?.advertiserId}
                        onError={setGlobalError}
                      />
                    ) : (
                      <div className="no-permission">
                        <h2>Compliance Tools</h2>
                        <p>You do not have permission to access compliance tools.</p>
                      </div>
                    )
                  } />
                  
                  <Route path="/automation" element={
                    checkPermission('canManageAutomation') ? (
                      <AutomationRules
                        accessToken={accessToken}
                        advertiserId={createdAdData?.advertiserId}
                        onError={setGlobalError}
                      />
                    ) : (
                      <div className="no-permission">
                        <h2>Automation Rules</h2>
                        <p>You do not have permission to manage automation rules.</p>
                      </div>
                    )
                  } />
                  
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </Layout>
          )
        } />
      </Routes>
    </Router>
  );
};

function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

export default App;