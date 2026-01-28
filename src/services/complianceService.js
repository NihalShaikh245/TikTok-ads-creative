import apiClient, { handleApiError } from './apiInterceptor';

// Mock data generator for development
const generateMockComplianceData = () => {
  const checks = [
    {
      id: 'check_1',
      name: 'Data Retention Policy',
      description: 'Verify data retention period is set appropriately',
      category: 'PRIVACY',
      severity: 'HIGH',
      passed: true,
      lastRun: new Date().toISOString(),
      remediation: 'Ensure data retention is set to 90 days or less'
    },
    {
      id: 'check_2',
      name: 'User Consent Management',
      description: 'Check if user consent is properly recorded and managed',
      category: 'GDPR',
      severity: 'HIGH',
      passed: true,
      lastRun: new Date().toISOString(),
      remediation: 'Implement consent management system'
    },
    {
      id: 'check_3',
      name: 'Data Encryption',
      description: 'Verify all sensitive data is encrypted at rest and in transit',
      category: 'SECURITY',
      severity: 'HIGH',
      passed: true,
      lastRun: new Date().toISOString(),
      remediation: 'Enable encryption for all data storage'
    },
    {
      id: 'check_4',
      name: 'Access Control',
      description: 'Check role-based access control implementation',
      category: 'SECURITY',
      severity: 'MEDIUM',
      passed: true,
      lastRun: new Date().toISOString(),
      remediation: 'Review and update access permissions'
    },
    {
      id: 'check_5',
      name: 'Audit Logging',
      description: 'Verify comprehensive audit logging is enabled',
      category: 'COMPLIANCE',
      severity: 'MEDIUM',
      passed: false,
      lastRun: new Date().toISOString(),
      remediation: 'Enable audit logging for all user actions'
    },
    {
      id: 'check_6',
      name: 'Data Export Capability',
      description: 'Check if users can export their data',
      category: 'GDPR',
      severity: 'MEDIUM',
      passed: true,
      lastRun: new Date().toISOString(),
      remediation: 'Implement data export feature'
    },
    {
      id: 'check_7',
      name: 'Cookie Consent',
      description: 'Verify cookie consent banner implementation',
      category: 'PRIVACY',
      severity: 'LOW',
      passed: true,
      lastRun: new Date().toISOString(),
      remediation: 'Add cookie consent banner'
    },
    {
      id: 'check_8',
      name: 'Privacy Policy',
      description: 'Check if privacy policy is up to date and accessible',
      category: 'LEGAL',
      severity: 'HIGH',
      passed: true,
      lastRun: new Date().toISOString(),
      remediation: 'Update privacy policy'
    }
  ];

  const upcomingEvents = [
    {
      id: 'event_1',
      title: 'GDPR Compliance Review',
      description: 'Quarterly review of GDPR compliance measures',
      type: 'AUDIT',
      date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      actionRequired: true
    },
    {
      id: 'event_2',
      title: 'Data Retention Cleanup',
      description: 'Automatic cleanup of data older than retention period',
      type: 'MAINTENANCE',
      date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      actionRequired: false
    },
    {
      id: 'event_3',
      title: 'Security Audit',
      description: 'Annual security audit and penetration testing',
      type: 'SECURITY',
      date: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
      deadline: new Date(Date.now() + 95 * 24 * 60 * 60 * 1000).toISOString(),
      actionRequired: true
    }
  ];

  const passedChecks = checks.filter(check => check.passed).length;
  const totalChecks = checks.length;

  let overallStatus = 'COMPLIANT';
  if (passedChecks / totalChecks < 0.8) {
    overallStatus = 'NON_COMPLIANT';
  } else if (passedChecks / totalChecks < 0.95) {
    overallStatus = 'WARNING';
  }

  return {
    overallStatus,
    checksPassed: passedChecks,
    totalChecks,
    lastChecked: new Date().toISOString(),
    nextCheckDue: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    checks,
    upcomingEvents,
    privacySettings: {
      dataRetentionDays: 90,
      autoDataDeletion: true,
      anonymizeData: true,
      allowDataExport: true,
      requireConsent: true,
      gdprCompliant: true,
      ccpaCompliant: true,
      recordUserConsent: true
    }
  };
};

// Get compliance status
export const getComplianceStatus = async (accessToken, advertiserId) => {
  try {
    // Real API call
    const response = await apiClient.get('/compliance/status', {
      headers: {
        'Access-Token': accessToken
      },
      params: { advertiser_id: advertiserId }
    });
    
    return response.data.data || response.data;
  } catch (error) {
    console.error('Get compliance status error:', error);
    
    // Mock response for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      await new Promise(resolve => setTimeout(resolve, 800));
      return generateMockComplianceData();
    }
    
    throw handleApiError(error);
  }
};

// Run compliance check
export const runComplianceCheck = async (accessToken, advertiserId) => {
  try {
    const response = await apiClient.post('/compliance/check', {
      advertiser_id: advertiserId
    }, {
      headers: {
        'Access-Token': accessToken
      }
    });
    
    return response.data.data || response.data;
  } catch (error) {
    console.error('Run compliance check error:', error);
    
    // Mock response for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const mockData = generateMockComplianceData();
      // Simulate some random failures
      mockData.checks.forEach(check => {
        if (Math.random() < 0.2) { // 20% chance of failure
          check.passed = false;
        }
      });
      
      const passedChecks = mockData.checks.filter(check => check.passed).length;
      const totalChecks = mockData.checks.length;
      
      if (passedChecks / totalChecks < 0.8) {
        mockData.overallStatus = 'NON_COMPLIANT';
      } else if (passedChecks / totalChecks < 0.95) {
        mockData.overallStatus = 'WARNING';
      } else {
        mockData.overallStatus = 'COMPLIANT';
      }
      
      mockData.checksPassed = passedChecks;
      mockData.lastChecked = new Date().toISOString();
      mockData.nextCheckDue = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      
      return mockData;
    }
    
    throw handleApiError(error);
  }
};

// Export compliance report
export const exportComplianceReport = async (accessToken, advertiserId, format = 'pdf') => {
  try {
    const response = await apiClient.get('/compliance/export', {
      headers: {
        'Access-Token': accessToken
      },
      params: {
        advertiser_id: advertiserId,
        format
      },
      responseType: 'blob'
    });
    
    return response.data;
  } catch (error) {
    console.error('Export compliance report error:', error);
    
    // Mock response for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockData = generateMockComplianceData();
      let content, mimeType;
      
      switch (format) {
        case 'csv':
          content = convertComplianceToCSV(mockData);
          mimeType = 'text/csv';
          break;
        case 'pdf':
          content = generateMockPDF(mockData);
          mimeType = 'application/pdf';
          break;
        case 'json':
        default:
          content = JSON.stringify(mockData, null, 2);
          mimeType = 'application/json';
          break;
      }
      
      return new Blob([content], { type: mimeType });
    }
    
    throw handleApiError(error);
  }
};

// Update privacy settings
export const updatePrivacySettings = async (accessToken, advertiserId, settings) => {
  try {
    const response = await apiClient.put('/compliance/privacy/settings', {
      advertiser_id: advertiserId,
      settings
    }, {
      headers: {
        'Access-Token': accessToken
      }
    });
    
    return response.data.data || response.data;
  } catch (error) {
    console.error('Update privacy settings error:', error);
    
    // Mock response for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      await new Promise(resolve => setTimeout(resolve, 800));
      return {
        success: true,
        message: 'Privacy settings updated successfully',
        settings,
        updatedAt: new Date().toISOString()
      };
    }
    
    throw handleApiError(error);
  }
};

// Check compliance for specific requirement
export const checkCompliance = async (accessToken, advertiserId, requirement) => {
  try {
    const response = await apiClient.post('/compliance/check/requirement', {
      advertiser_id: advertiserId,
      requirement
    }, {
      headers: {
        'Access-Token': accessToken
      }
    });
    
    return response.data.data || response.data;
  } catch (error) {
    console.error('Check compliance error:', error);
    
    // Mock response for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const requirements = {
        gdpr: {
          passed: true,
          score: 95,
          issues: ['Cookie consent banner missing on some pages'],
          recommendations: ['Add cookie consent banner to all pages']
        },
        ccpa: {
          passed: true,
          score: 90,
          issues: ['Data deletion request process not automated'],
          recommendations: ['Automate data deletion request processing']
        },
        hipaa: {
          passed: false,
          score: 45,
          issues: ['No BAA signed', 'Data encryption not enabled'],
          recommendations: ['Sign BAA with TikTok', 'Enable data encryption']
        }
      };
      
      return requirements[requirement] || {
        passed: Math.random() > 0.5,
        score: Math.floor(Math.random() * 100),
        issues: ['No specific issues found'],
        recommendations: ['Continue current practices']
      };
    }
    
    throw handleApiError(error);
  }
};

// Get compliance reports
export const getComplianceReports = async (accessToken, advertiserId, filters = {}) => {
  try {
    const response = await apiClient.get('/compliance/reports', {
      headers: {
        'Access-Token': accessToken
      },
      params: {
        advertiser_id: advertiserId,
        ...filters
      }
    });
    
    return response.data.data || response.data;
  } catch (error) {
    console.error('Get compliance reports error:', error);
    
    // Mock response for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const reports = Array.from({ length: 5 }, (_, i) => ({
        id: `report_${i + 1}`,
        name: `Compliance Report ${i + 1}`,
        type: ['GDPR', 'CCPA', 'Security', 'Privacy', 'Legal'][i % 5],
        status: ['PASSED', 'FAILED', 'PENDING'][i % 3],
        generatedAt: new Date(Date.now() - i * 7 * 24 * 60 * 60 * 1000).toISOString(),
        downloadUrl: `https://api.example.com/reports/report_${i + 1}.pdf`,
        summary: `Summary of compliance report ${i + 1}`,
        score: Math.floor(Math.random() * 40) + 60
      }));
      
      return {
        reports,
        total: reports.length,
        page: filters.page || 1,
        limit: filters.limit || 10,
        totalPages: Math.ceil(reports.length / (filters.limit || 10))
      };
    }
    
    throw handleApiError(error);
  }
};

// Helper functions for mock data
const convertComplianceToCSV = (data) => {
  const headers = ['Check Name', 'Category', 'Severity', 'Status', 'Last Run', 'Remediation'];
  const rows = data.checks.map(check => [
    check.name,
    check.category,
    check.severity,
    check.passed ? 'PASSED' : 'FAILED',
    new Date(check.lastRun).toLocaleDateString(),
    check.remediation || 'N/A'
  ]);
  
  return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
};

const generateMockPDF = () => {
  // In a real implementation, this would generate a PDF
  // For now, return a simple text representation
  return 'Mock PDF content - Compliance Report';
};

// Get compliance violations
export const getComplianceViolations = async (accessToken, advertiserId) => {
  try {
    const response = await apiClient.get('/compliance/violations', {
      headers: {
        'Access-Token': accessToken
      },
      params: { advertiser_id: advertiserId }
    });
    
    return response.data.data || response.data;
  } catch (error) {
    console.error('Get compliance violations error:', error);
    
    // Mock response for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      await new Promise(resolve => setTimeout(resolve, 800));
      
      return {
        violations: [
          {
            id: 'violation_1',
            type: 'DATA_RETENTION',
            severity: 'HIGH',
            description: 'User data retained beyond retention period',
            detectedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'OPEN',
            actionRequired: true,
            remediation: 'Delete data older than retention period'
          },
          {
            id: 'violation_2',
            type: 'ACCESS_CONTROL',
            severity: 'MEDIUM',
            description: 'Unauthorized access detected',
            detectedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'IN_PROGRESS',
            actionRequired: true,
            remediation: 'Review access logs and update permissions'
          },
          {
            id: 'violation_3',
            type: 'CONSENT_MANAGEMENT',
            severity: 'LOW',
            description: 'Missing cookie consent banner on landing page',
            detectedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'RESOLVED',
            actionRequired: false,
            remediation: 'Add cookie consent banner'
          }
        ],
        total: 3,
        open: 1,
        inProgress: 1,
        resolved: 1
      };
    }
    
    throw handleApiError(error);
  }
};

// Submit compliance evidence
export const submitComplianceEvidence = async (accessToken, advertiserId, evidence) => {
  try {
    const response = await apiClient.post('/compliance/evidence', {
      advertiser_id: advertiserId,
      evidence
    }, {
      headers: {
        'Access-Token': accessToken
      }
    });
    
    return response.data.data || response.data;
  } catch (error) {
    console.error('Submit compliance evidence error:', error);
    
    // Mock response for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      await new Promise(resolve => setTimeout(resolve, 1000));
      return {
        success: true,
        evidenceId: `evidence_${Date.now()}`,
        message: 'Compliance evidence submitted successfully',
        submittedAt: new Date().toISOString(),
        reviewStatus: 'PENDING'
      };
    }
    
    throw handleApiError(error);
  }
};

// Get compliance certificates
export const getComplianceCertificates = async (accessToken, advertiserId) => {
  try {
    const response = await apiClient.get('/compliance/certificates', {
      headers: {
        'Access-Token': accessToken
      },
      params: { advertiser_id: advertiserId }
    });
    
    return response.data.data || response.data;
  } catch (error) {
    console.error('Get compliance certificates error:', error);
    
    // Mock response for development
    if (process.env.REACT_APP_USE_MOCK_API === 'true') {
      await new Promise(resolve => setTimeout(resolve, 800));
      
      return {
        certificates: [
          {
            id: 'cert_1',
            type: 'GDPR',
            issuer: 'TikTok Compliance Authority',
            issuedAt: new Date('2024-01-15').toISOString(),
            expiresAt: new Date('2025-01-14').toISOString(),
            status: 'ACTIVE',
            downloadUrl: 'https://api.example.com/certificates/gdpr_2024.pdf'
          },
          {
            id: 'cert_2',
            type: 'CCPA',
            issuer: 'California Privacy Protection Agency',
            issuedAt: new Date('2024-02-01').toISOString(),
            expiresAt: new Date('2025-01-31').toISOString(),
            status: 'ACTIVE',
            downloadUrl: 'https://api.example.com/certificates/ccpa_2024.pdf'
          },
          {
            id: 'cert_3',
            type: 'ISO_27001',
            issuer: 'International Standards Organization',
            issuedAt: new Date('2023-11-01').toISOString(),
            expiresAt: new Date('2024-10-31').toISOString(),
            status: 'EXPIRING_SOON',
            downloadUrl: 'https://api.example.com/certificates/iso27001_2023.pdf'
          }
        ]
      };
    }
    
    throw handleApiError(error);
  }
};