import apiClient, { handleApiError } from './apiInterceptor';

export const getAuditLogs = async (accessToken, advertiserId, filters = {}) => {
  try {
    const response = await apiClient.get('/audit/logs', {
      headers: {
        'Access-Token': accessToken
      },
      params: {
        advertiser_id: advertiserId,
        ...filters
      }
    });
    
    return response.data.data || { data: [], total: 0 };
  } catch (error) {
    console.error('Get audit logs error:', error);
    
    // Mock data for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      const mockLogs = generateMockAuditLogs(50);
      const filteredLogs = applyFilters(mockLogs, filters);
      const paginatedLogs = paginateResults(filteredLogs, filters.page || 1, filters.limit || 50);
      
      return {
        data: paginatedLogs,
        total: filteredLogs.length
      };
    }
    
    throw handleApiError(error);
  }
};

export const exportAuditLogs = async (accessToken, advertiserId, options) => {
  try {
    const response = await apiClient.get('/audit/export', {
      headers: {
        'Access-Token': accessToken
      },
      params: {
        advertiser_id: advertiserId,
        ...options
      },
      responseType: 'blob'
    });
    
    return response.data;
  } catch (error) {
    console.error('Export audit logs error:', error);
    
    // Mock export for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      const mockLogs = generateMockAuditLogs(100);
      let content, mimeType;
      
      if (options.format === 'csv') {
        content = convertToCSV(mockLogs);
        mimeType = 'text/csv';
      } else if (options.format === 'pdf') {
        content = generateMockPDF(mockLogs);
        mimeType = 'application/pdf';
      } else {
        content = JSON.stringify(mockLogs, null, 2);
        mimeType = 'application/json';
      }
      
      return new Blob([content], { type: mimeType });
    }
    
    throw handleApiError(error);
  }
};

// Helper functions for mock data
const generateMockAuditLogs = (count) => {
  const actions = ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'EXPORT', 'IMPORT'];
  const resources = ['CAMPAIGN', 'AD', 'CREATIVE', 'USER', 'TEAM', 'BILLING'];
  const users = [
    { id: 'user_1', name: 'John Doe' },
    { id: 'user_2', name: 'Jane Smith' },
    { id: 'user_3', name: 'Bob Johnson' }
  ];
  
  return Array.from({ length: count }, (_, i) => {
    const user = users[Math.floor(Math.random() * users.length)];
    const action = actions[Math.floor(Math.random() * actions.length)];
    const resource = resources[Math.floor(Math.random() * resources.length)];
    
    return {
      id: `log_${Date.now()}_${i}`,
      timestamp: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
      action,
      userId: user.id,
      userName: user.name,
      resourceType: resource,
      resourceId: `${resource}_${Math.floor(Math.random() * 1000)}`,
      details: Math.random() > 0.3 ? {
        changes: Math.random() > 0.5 ? { field: 'status', old: 'ACTIVE', new: 'PAUSED' } : null,
        metadata: { browser: 'Chrome', ip: '192.168.1.' + Math.floor(Math.random() * 255) }
      } : null,
      ipAddress: `203.0.113.${Math.floor(Math.random() * 255)}`,
      duration: Math.floor(Math.random() * 5000),
      status: Math.random() > 0.1 ? 'SUCCESS' : 'FAILED'
    };
  });
};

const applyFilters = (logs, filters) => {
  let filtered = [...logs];
  
  if (filters.startDate) {
    const start = new Date(filters.startDate);
    filtered = filtered.filter(log => new Date(log.timestamp) >= start);
  }
  
  if (filters.endDate) {
    const end = new Date(filters.endDate);
    filtered = filtered.filter(log => new Date(log.timestamp) <= end);
  }
  
  if (filters.actionType) {
    filtered = filtered.filter(log => log.action === filters.actionType);
  }
  
  if (filters.userId) {
    filtered = filtered.filter(log => 
      log.userId.includes(filters.userId) || 
      log.userName.toLowerCase().includes(filters.userId.toLowerCase())
    );
  }
  
  if (filters.searchQuery) {
    const query = filters.searchQuery.toLowerCase();
    filtered = filtered.filter(log => 
      log.action.toLowerCase().includes(query) ||
      log.resourceType.toLowerCase().includes(query) ||
      log.userName.toLowerCase().includes(query) ||
      (log.details && JSON.stringify(log.details).toLowerCase().includes(query))
    );
  }
  
  return filtered;
};

const paginateResults = (data, page, limit) => {
  const start = (page - 1) * limit;
  const end = start + limit;
  return data.slice(start, end);
};

const convertToCSV = (logs) => {
  const headers = ['Timestamp', 'Action', 'User', 'Resource', 'IP Address', 'Duration', 'Status'];
  const rows = logs.map(log => [
    log.timestamp,
    log.action,
    log.userName,
    `${log.resourceType} (${log.resourceId})`,
    log.ipAddress,
    log.duration,
    log.status
  ]);
  
  return [headers, ...rows].map(row => row.join(',')).join('\n');
};

const generateMockPDF = () => {
  // In a real implementation, this would generate a PDF
  return 'Mock PDF content';
};