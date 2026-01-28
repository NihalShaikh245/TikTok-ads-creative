import React, { useState, useEffect } from 'react';
import { getAuditLogs, exportAuditLogs } from '../services/auditService';
import LoadingSpinner from './LoadingSpinner';

const AuditLog = ({ accessToken, advertiserId, onError }) => {
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    actionType: '',
    userId: '',
    searchQuery: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    totalPages: 1
  });

  useEffect(() => {
    fetchAuditLogs();
  }, [advertiserId, pagination.page]);

  const fetchAuditLogs = async () => {
    setIsLoading(true);
    try {
      const response = await getAuditLogs(accessToken, advertiserId, {
        ...filters,
        page: pagination.page,
        limit: pagination.limit
      });
      
      setLogs(response.data);
      setPagination(prev => ({
        ...prev,
        total: response.total,
        totalPages: Math.ceil(response.total / pagination.limit)
      }));
    } catch (error) {
      console.error('Fetch audit logs error:', error);
      onError({
        title: 'Audit Log Error',
        message: 'Failed to load audit logs. Please try again.',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const applyFilters = () => {
    setPagination(prev => ({ ...prev, page: 1 }));
    fetchAuditLogs();
  };

  const resetFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      actionType: '',
      userId: '',
      searchQuery: ''
    });
    setPagination(prev => ({ ...prev, page: 1 }));
    fetchAuditLogs();
  };

  const handleExport = async (format) => {
    try {
      const blob = await exportAuditLogs(accessToken, advertiserId, {
        ...filters,
        format
      });
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      onError({
        title: 'Export Successful',
        message: `Audit logs exported as ${format.toUpperCase()}`,
        type: 'success'
      });
    } catch (error) {
      console.error('Export audit logs error:', error);
      onError({
        title: 'Export Failed',
        message: 'Failed to export audit logs. Please try again.',
        type: 'error'
      });
    }
  };

  const getActionIcon = (action) => {
    switch (action) {
      case 'CREATE': return '➕';
      case 'UPDATE': return '✏️';
      case 'DELETE': return '🗑️';
      case 'LOGIN': return '🔐';
      case 'LOGOUT': return '🚪';
      case 'EXPORT': return '📥';
      case 'IMPORT': return '📤';
      case 'APPROVE': return '✅';
      case 'REJECT': return '❌';
      default: return '📝';
    }
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'CREATE': return '#28a745';
      case 'UPDATE': return '#ffc107';
      case 'DELETE': return '#dc3545';
      case 'LOGIN': return '#007bff';
      case 'LOGOUT': return '#6c757d';
      default: return '#6c757d';
    }
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatDuration = (ms) => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
    return `${(ms / 60000).toFixed(2)}m`;
  };

  if (isLoading && logs.length === 0) {
    return (
      <div className="audit-log loading">
        <LoadingSpinner size="large" />
        <p>Loading audit logs...</p>
      </div>
    );
  }

  return (
    <div className="audit-log">
      <div className="audit-header">
        <h2>Audit Log</h2>
        <div className="export-buttons">
          <button
            className="export-btn csv"
            onClick={() => handleExport('csv')}
          >
            📊 Export CSV
          </button>
          <button
            className="export-btn pdf"
            onClick={() => handleExport('pdf')}
          >
            📄 Export PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="audit-filters">
        <div className="filter-row">
          <div className="filter-group">
            <label>Start Date</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label>End Date</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
            />
          </div>
          <div className="filter-group">
            <label>Action Type</label>
            <select
              value={filters.actionType}
              onChange={(e) => handleFilterChange('actionType', e.target.value)}
            >
              <option value="">All Actions</option>
              <option value="CREATE">Create</option>
              <option value="UPDATE">Update</option>
              <option value="DELETE">Delete</option>
              <option value="LOGIN">Login</option>
              <option value="LOGOUT">Logout</option>
              <option value="EXPORT">Export</option>
              <option value="IMPORT">Import</option>
            </select>
          </div>
        </div>
        <div className="filter-row">
          <div className="filter-group">
            <label>User ID</label>
            <input
              type="text"
              value={filters.userId}
              onChange={(e) => handleFilterChange('userId', e.target.value)}
              placeholder="Enter user ID"
            />
          </div>
          <div className="filter-group">
            <label>Search</label>
            <input
              type="text"
              value={filters.searchQuery}
              onChange={(e) => handleFilterChange('searchQuery', e.target.value)}
              placeholder="Search in logs..."
            />
          </div>
          <div className="filter-actions">
            <button className="apply-btn" onClick={applyFilters}>
              Apply Filters
            </button>
            <button className="reset-btn" onClick={resetFilters}>
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="audit-table-container">
        <table className="audit-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Action</th>
              <th>User</th>
              <th>Resource</th>
              <th>Details</th>
              <th>IP Address</th>
              <th>Duration</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className={`log-row ${log.action.toLowerCase()}`}>
                <td>
                  <div className="timestamp">
                    {formatDateTime(log.timestamp)}
                  </div>
                </td>
                <td>
                  <div className="action-cell">
                    <span
                      className="action-icon"
                      style={{ color: getActionColor(log.action) }}
                    >
                      {getActionIcon(log.action)}
                    </span>
                    <span className="action-text">{log.action}</span>
                  </div>
                </td>
                <td>
                  <div className="user-info">
                    <div className="user-name">{log.userName}</div>
                    <div className="user-id">{log.userId}</div>
                  </div>
                </td>
                <td>
                  <div className="resource-info">
                    <div className="resource-type">{log.resourceType}</div>
                    <div className="resource-id">{log.resourceId}</div>
                  </div>
                </td>
                <td>
                  <div className="details-cell">
                    {log.details ? (
                      <details>
                        <summary>View Details</summary>
                        <pre>{JSON.stringify(log.details, null, 2)}</pre>
                      </details>
                    ) : (
                      <span className="no-details">No details</span>
                    )}
                  </div>
                </td>
                <td>
                  <span className="ip-address">{log.ipAddress}</span>
                </td>
                <td>
                  <span className="duration">{formatDuration(log.duration)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="audit-pagination">
          <button
            className="pagination-btn"
            onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
            disabled={pagination.page === 1}
          >
            ← Previous
          </button>
          <span className="page-info">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            className="pagination-btn"
            onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
            disabled={pagination.page === pagination.totalPages}
          >
            Next →
          </button>
          <span className="total-records">
            {pagination.total.toLocaleString()} total records
          </span>
        </div>
      )}

      {/* Statistics */}
      <div className="audit-stats">
        <div className="stat-card">
          <div className="stat-value">
            {logs.filter(log => log.action === 'CREATE').length}
          </div>
          <div className="stat-label">Creates</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {logs.filter(log => log.action === 'UPDATE').length}
          </div>
          <div className="stat-label">Updates</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {logs.filter(log => log.action === 'DELETE').length}
          </div>
          <div className="stat-label">Deletes</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {logs.filter(log => log.action === 'LOGIN').length}
          </div>
          <div className="stat-label">Logins</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {logs.reduce((sum, log) => sum + log.duration, 0) / logs.length || 0}
          </div>
          <div className="stat-label">Avg Duration (ms)</div>
        </div>
      </div>
    </div>
  );
};

export default AuditLog;