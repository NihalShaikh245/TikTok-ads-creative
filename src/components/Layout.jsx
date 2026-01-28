import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ErrorBanner from './ErrorBanner';

const Layout = ({ children, accessToken, onLogout, globalError, onCloseError }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Create Ad', icon: '➕' },
    { path: '/analytics', label: 'Analytics', icon: '📊' },
    { path: '/ab-testing', label: 'A/B Testing', icon: '🧪' },
    { path: '/media-library', label: 'Media Library', icon: '🖼️' },
    { path: '/campaigns', label: 'Campaigns', icon: '📋' }
  ];

  const isActive = (path) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="app-layout">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <div className="header-left">
            <button 
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? '✕' : '☰'}
            </button>
            <h1 className="app-logo">
              <span className="logo-icon">🎵</span>
              TikTok Ads Manager
            </h1>
          </div>
          
          <div className="header-right">
            {accessToken && (
              <>
                <div className="user-info">
                  <span className="user-icon">👤</span>
                  <span className="user-email">demo@tiktokads.com</span>
                </div>
                <button onClick={onLogout} className="logout-btn">
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="mobile-menu-overlay">
          <div className="mobile-menu">
            {navItems.map(item => (
              <Link
                key={item.path}
                to={item.path}
                className={`mobile-nav-item ${isActive(item.path) ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="app-container">
        {/* Sidebar */}
        <aside className="app-sidebar">
          <nav className="sidebar-nav">
            {navItems.map(item => (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
              >
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </Link>
            ))}
          </nav>
          
          <div className="sidebar-footer">
            <div className="app-status">
              <span className="status-indicator connected"></span>
              <span>Connected to TikTok</span>
            </div>
            <div className="app-mode">
              <span className="mode-badge">
                {process.env.REACT_APP_USE_MOCK_API === 'true' ? 'Demo Mode' : 'Live Mode'}
              </span>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="app-main">
          {globalError && (
            <ErrorBanner 
              error={globalError} 
              onClose={onCloseError}
            />
          )}
          
          <div className="main-content">
            {children}
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="app-footer">
        <div className="footer-content">
          <div className="footer-left">
            <p>© {new Date().getFullYear()} TikTok Ads Creative Flow Demo</p>
            <p className="footer-note">
              This is a demonstration application for educational purposes.
            </p>
          </div>
          <div className="footer-right">
            <a href="#" className="footer-link">Privacy Policy</a>
            <a href="#" className="footer-link">Terms of Service</a>
            <a href="#" className="footer-link">Help Center</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;