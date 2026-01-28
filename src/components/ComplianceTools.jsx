import React, { useState, useEffect } from 'react';
import { 
  getComplianceStatus, 
  runComplianceCheck, 
  exportComplianceReport, 
  updatePrivacySettings 
} from '../services/complianceService';
import LoadingSpinner from './LoadingSpinner';

const ComplianceTools = ({ accessToken, advertiserId, onError }) => {
  const [complianceData, setComplianceData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [privacySettings, setPrivacySettings] = useState({
    dataRetentionDays: 90,
    autoDataDeletion: true,
    anonymizeData: true,
    allowDataExport: true,
    requireConsent: true,
    gdprCompliant: true,
    ccpaCompliant: true,
    recordUserConsent: true
  });

  useEffect(() => {
    fetchComplianceData();
  }, [advertiserId]);

  const fetchComplianceData = async () => {
    setIsLoading(true);
    try {
      const data = await getComplianceStatus(accessToken, advertiserId);
      setComplianceData(data);
      
      if (data.privacySettings) {
        setPrivacySettings(data.privacySettings);
      }
    } catch (error) {
      console.error('Fetch compliance data error:', error);
      onError({
        title: 'Compliance Error',
        message: 'Failed to load compliance data. Please try again.',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunCheck = async () => {
    setIsChecking(true);
    try {
      const result = await runComplianceCheck(accessToken, advertiserId);
      setComplianceData(result);
      
      onError({
        title: 'Compliance Check Complete',
        message: 'All compliance checks have been completed successfully.',
        type: 'success'
      });
    } catch (error) {
      console.error('Run compliance check error:', error);
      onError({
        title: 'Compliance Check Failed',
        message: 'Failed to run compliance checks. Please try again.',
        type: 'error'
      });
    } finally {
      setIsChecking(false);
    }
  };

  const handleExportReport = async (format) => {
    try {
      const blob = await exportComplianceReport(accessToken, advertiserId, format);
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `compliance-report-${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      onError({
        title: 'Report Exported',
        message: `Compliance report exported as ${format.toUpperCase()}`,
        type: 'success'
      });
    } catch (error) {
      console.error('Export compliance report error:', error);
      onError({
        title: 'Export Failed',
        message: 'Failed to export compliance report. Please try again.',
        type: 'error'
      });
    }
  };

  const handlePrivacySettingChange = async (key, value) => {
    const newSettings = { ...privacySettings, [key]: value };
    setPrivacySettings(newSettings);
    
    try {
      await updatePrivacySettings(accessToken, advertiserId, newSettings);
      
      onError({
        title: 'Settings Updated',
        message: 'Privacy settings have been updated successfully.',
        type: 'success'
      });
    } catch (error) {
      console.error('Update privacy settings error:', error);
      onError({
        title: 'Update Failed',
        message: 'Failed to update privacy settings. Please try again.',
        type: 'error'
      });
    }
  };

  const getComplianceStatusColor = (status) => {
    switch (status) {
      case 'COMPLIANT': return '#28a745';
      case 'WARNING': return '#ffc107';
      case 'NON_COMPLIANT': return '#dc3545';
      case 'UNKNOWN': return '#6c757d';
      default: return '#6c757d';
    }
  };

  const getCheckStatusIcon = (passed) => {
    return passed ? '✅' : '❌';
  };

  if (isLoading) {
    return (
      <div className="compliance-tools loading">
        <LoadingSpinner size="large" />
        <p>Loading compliance data...</p>
      </div>
    );
  }

  return (
    <div className="compliance-tools">
      <div className="compliance-header">
        <h2>Compliance Tools</h2>
        <div className="header-actions">
          <button
            className="run-check-btn"
            onClick={handleRunCheck}
            disabled={isChecking}
          >
            {isChecking ? (
              <>
                <LoadingSpinner size="small" />
                Running Checks...
              </>
            ) : (
              '▶️ Run Compliance Check'
            )}
          </button>
          <div className="export-dropdown">
            <button className="export-btn">📥 Export Report</button>
            <div className="export-menu">
              <button onClick={() => handleExportReport('pdf')}>PDF</button>
              <button onClick={() => handleExportReport('csv')}>CSV</button>
              <button onClick={() => handleExportReport('json')}>JSON</button>
            </div>
          </div>
        </div>
      </div>

      {/* Overall Status */}
      {complianceData && (
        <div className="overall-status">
          <div className="status-card">
            <div className="status-header">
              <h3>Overall Compliance Status</h3>
              <span
                className="status-badge"
                style={{ backgroundColor: getComplianceStatusColor(complianceData.overallStatus) }}
              >
                {complianceData.overallStatus}
              </span>
            </div>
            <div className="status-metrics">
              <div className="metric">
                <div className="metric-value">
                  {complianceData.checksPassed} / {complianceData.totalChecks}
                </div>
                <div className="metric-label">Checks Passed</div>
              </div>
              <div className="metric">
                <div className="metric-value">
                  {complianceData.lastChecked ? 
                    new Date(complianceData.lastChecked).toLocaleDateString() : 
                    'Never'
                  }
                </div>
                <div className="metric-label">Last Checked</div>
              </div>
              <div className="metric">
                <div className="metric-value">
                  {complianceData.nextCheckDue ? 
                    new Date(complianceData.nextCheckDue).toLocaleDateString() : 
                    'N/A'
                  }
                </div>
                <div className="metric-label">Next Check Due</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compliance Checks */}
      <div className="compliance-checks">
        <h3>Compliance Checks</h3>
        <div className="checks-grid">
          {complianceData?.checks?.map((check, index) => (
            <div key={index} className="check-card">
              <div className="check-header">
                <h4>{check.name}</h4>
                <span className="check-status">
                  {getCheckStatusIcon(check.passed)}
                </span>
              </div>
              <p className="check-description">{check.description}</p>
              <div className="check-details">
                <div className="detail-item">
                  <span className="detail-label">Category:</span>
                  <span className="detail-value">{check.category}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Severity:</span>
                  <span className={`severity-badge ${check.severity.toLowerCase()}`}>
                    {check.severity}
                  </span>
                </div>
                {check.lastRun && (
                  <div className="detail-item">
                    <span className="detail-label">Last Run:</span>
                    <span className="detail-value">
                      {new Date(check.lastRun).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
              {check.remediation && (
                <div className="check-remediation">
                  <strong>Remediation:</strong> {check.remediation}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Privacy Settings */}
      <div className="privacy-settings">
        <h3>Privacy Settings</h3>
        <div className="settings-grid">
          <div className="setting-item">
            <div className="setting-info">
              <h4>Data Retention Period</h4>
              <p>Automatically delete user data after specified days</p>
            </div>
            <div className="setting-control">
              <input
                type="number"
                min="1"
                max="730"
                value={privacySettings.dataRetentionDays}
                onChange={(e) => handlePrivacySettingChange('dataRetentionDays', parseInt(e.target.value))}
              />
              <span className="unit">days</span>
            </div>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <h4>Automatic Data Deletion</h4>
              <p>Automatically delete data when retention period expires</p>
            </div>
            <div className="setting-control">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={privacySettings.autoDataDeletion}
                  onChange={(e) => handlePrivacySettingChange('autoDataDeletion', e.target.checked)}
                />
                <span className="slider"></span>
              </label>
            </div>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <h4>Data Anonymization</h4>
              <p>Anonymize user data for analytics and reporting</p>
            </div>
            <div className="setting-control">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={privacySettings.anonymizeData}
                  onChange={(e) => handlePrivacySettingChange('anonymizeData', e.target.checked)}
                />
                <span className="slider"></span>
              </label>
            </div>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <h4>Data Export</h4>
              <p>Allow users to export their personal data</p>
            </div>
            <div className="setting-control">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={privacySettings.allowDataExport}
                  onChange={(e) => handlePrivacySettingChange('allowDataExport', e.target.checked)}
                />
                <span className="slider"></span>
              </label>
            </div>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <h4>GDPR Compliance</h4>
              <p>Enable GDPR-compliant data handling</p>
            </div>
            <div className="setting-control">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={privacySettings.gdprCompliant}
                  onChange={(e) => handlePrivacySettingChange('gdprCompliant', e.target.checked)}
                />
                <span className="slider"></span>
              </label>
            </div>
          </div>

          <div className="setting-item">
            <div className="setting-info">
              <h4>CCPA Compliance</h4>
              <p>Enable CCPA-compliant data handling</p>
            </div>
            <div className="setting-control">
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={privacySettings.ccpaCompliant}
                  onChange={(e) => handlePrivacySettingChange('ccpaCompliant', e.target.checked)}
                />
                <span className="slider"></span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Data Processing Agreements */}
      <div className="data-agreements">
        <h3>Data Processing Agreements</h3>
        <div className="agreements-list">
          <div className="agreement-card">
            <div className="agreement-header">
              <h4>TikTok Data Processing Addendum</h4>
              <span className="agreement-status signed">Signed</span>
            </div>
            <p className="agreement-description">
              Agreement for processing personal data through TikTok Ads Platform
            </p>
            <div className="agreement-details">
              <div className="detail-item">
                <span className="detail-label">Effective Date:</span>
                <span className="detail-value">2024-01-15</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Expiry Date:</span>
                <span className="detail-value">2025-01-14</span>
              </div>
            </div>
            <button className="view-agreement-btn">
              📄 View Agreement
            </button>
          </div>

          <div className="agreement-card">
            <div className="agreement-header">
              <h4>Privacy Policy</h4>
              <span className="agreement-status active">Active</span>
            </div>
            <p className="agreement-description">
              Your organization's privacy policy for data collection and usage
            </p>
            <div className="agreement-details">
              <div className="detail-item">
                <span className="detail-label">Version:</span>
                <span className="detail-value">2.1.0</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Last Updated:</span>
                <span className="detail-value">2024-03-01</span>
              </div>
            </div>
            <button className="view-agreement-btn">
              🔧 Edit Policy
            </button>
          </div>
        </div>
      </div>

      {/* Compliance Calendar */}
      <div className="compliance-calendar">
        <h3>Compliance Calendar</h3>
        <div className="calendar-events">
          {complianceData?.upcomingEvents?.map((event, index) => (
            <div key={index} className="calendar-event">
              <div className="event-date">
                <div className="event-day">
                  {new Date(event.date).getDate()}
                </div>
                <div className="event-month">
                  {new Date(event.date).toLocaleString('default', { month: 'short' })}
                </div>
              </div>
              <div className="event-details">
                <h4>{event.title}</h4>
                <p>{event.description}</p>
                <div className="event-meta">
                  <span className={`event-type ${event.type.toLowerCase()}`}>
                    {event.type}
                  </span>
                  <span className="event-deadline">
                    Due: {new Date(event.deadline).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <button className="event-action">
                {event.actionRequired ? 'Take Action' : 'View Details'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ComplianceTools;