import React, { useEffect } from 'react';

const ErrorBanner = ({ error, onClose }) => {
  useEffect(() => {
    if (error.type !== 'success') {
      const timer = setTimeout(() => {
        onClose();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error, onClose]);

  const getIcon = () => {
    switch (error.type) {
      case 'success': return '✅';
      case 'warning': return '⚠️';
      case 'error': return '❌';
      case 'info': return 'ℹ️';
      default: return '⚠️';
    }
  };

  const getClassName = () => {
    switch (error.type) {
      case 'success': return 'success';
      case 'warning': return 'warning';
      case 'error': return 'error';
      case 'info': return 'info';
      default: return 'error';
    }
  };

  return (
    <div className={`error-banner ${getClassName()}`}>
      <div className="error-content">
        <span className="error-icon">{getIcon()}</span>
        <div className="error-text">
          <strong>{error.title}</strong>
          <p>{error.message}</p>
        </div>
      </div>
      <button onClick={onClose} className="close-btn">
        ×
      </button>
    </div>
  );
};

export default ErrorBanner;