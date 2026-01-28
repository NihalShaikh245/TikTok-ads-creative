import React, { useState, useEffect } from 'react';
import { 
  getAutomationRules,
  createAutomationRule,
  updateAutomationRule,
  deleteAutomationRule,
  testAutomationRule 
} from '../services/automationService';
import LoadingSpinner from './LoadingSpinner';

const AutomationRules = ({ accessToken, advertiserId, onError }) => {
  const [rules, setRules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [ruleData, setRuleData] = useState({
    name: '',
    description: '',
    isActive: true,
    trigger: {
      type: 'METRIC_THRESHOLD',
      metric: 'CTR',
      operator: 'LESS_THAN',
      value: 0.01,
      timeframe: '7d'
    },
    conditions: [],
    actions: [{
      type: 'PAUSE_CAMPAIGN',
      target: 'CAMPAIGN',
      delay: 0
    }],
    schedule: {
      type: 'REALTIME',
      frequency: null,
      startTime: null,
      endTime: null
    },
    notifications: {
      email: true,
      inApp: true,
      webhook: false,
      webhookUrl: ''
    }
  });

  const triggerTypes = [
    { value: 'METRIC_THRESHOLD', label: 'Metric Threshold', icon: '📊' },
    { value: 'TIME_BASED', label: 'Time Based', icon: '⏰' },
    { value: 'BUDGET_SPENT', label: 'Budget Spent', icon: '💰' },
    { value: 'MANUAL_TRIGGER', label: 'Manual Trigger', icon: '👆' },
    { value: 'EXTERNAL_WEBHOOK', label: 'External Webhook', icon: '🔗' }
  ];

  const metrics = [
    { value: 'CTR', label: 'Click-Through Rate' },
    { value: 'CPC', label: 'Cost Per Click' },
    { value: 'CPM', label: 'Cost Per 1000 Impressions' },
    { value: 'ROAS', label: 'Return on Ad Spend' },
    { value: 'CONVERSION_RATE', label: 'Conversion Rate' },
    { value: 'IMPRESSIONS', label: 'Impressions' },
    { value: 'CLICKS', label: 'Clicks' },
    { value: 'SPEND', label: 'Spend' }
  ];

  const operators = [
    { value: 'GREATER_THAN', label: 'Greater than', symbol: '>' },
    { value: 'LESS_THAN', label: 'Less than', symbol: '<' },
    { value: 'EQUALS', label: 'Equals', symbol: '=' },
    { value: 'NOT_EQUALS', label: 'Not equals', symbol: '≠' },
    { value: 'GREATER_THAN_OR_EQUAL', label: 'Greater than or equal', symbol: '≥' },
    { value: 'LESS_THAN_OR_EQUAL', label: 'Less than or equal', symbol: '≤' }
  ];

  const actionTypes = [
    { value: 'PAUSE_CAMPAIGN', label: 'Pause Campaign', icon: '⏸️' },
    { value: 'RESUME_CAMPAIGN', label: 'Resume Campaign', icon: '▶️' },
    { value: 'INCREASE_BUDGET', label: 'Increase Budget', icon: '📈' },
    { value: 'DECREASE_BUDGET', label: 'Decrease Budget', icon: '📉' },
    { value: 'ADJUST_BID', label: 'Adjust Bid', icon: '🎯' },
    { value: 'SEND_NOTIFICATION', label: 'Send Notification', icon: '🔔' },
    { value: 'RUN_REPORT', label: 'Run Report', icon: '📊' },
    { value: 'CALL_WEBHOOK', label: 'Call Webhook', icon: '🔗' }
  ];

  const scheduleTypes = [
    { value: 'REALTIME', label: 'Real-time' },
    { value: 'DAILY', label: 'Daily' },
    { value: 'WEEKLY', label: 'Weekly' },
    { value: 'MONTHLY', label: 'Monthly' },
    { value: 'CUSTOM', label: 'Custom Schedule' }
  ];

  useEffect(() => {
    fetchRules();
  }, [advertiserId]);

  const fetchRules = async () => {
    setIsLoading(true);
    try {
      const data = await getAutomationRules(accessToken, advertiserId);
      setRules(data);
    } catch (error) {
      console.error('Fetch automation rules error:', error);
      onError({
        title: 'Automation Error',
        message: 'Failed to load automation rules. Please try again.',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateRule = async (e) => {
    e.preventDefault();
    
    if (!ruleData.name.trim()) {
      onError({
        title: 'Rule Name Required',
        message: 'Please enter a name for the automation rule.',
        type: 'error'
      });
      return;
    }

    try {
      const newRule = await createAutomationRule(accessToken, advertiserId, ruleData);
      setRules(prev => [newRule, ...prev]);
      
      onError({
        title: 'Rule Created',
        message: 'Automation rule has been created successfully.',
        type: 'success'
      });
      
      setShowCreateModal(false);
      resetRuleData();
    } catch (error) {
      console.error('Create automation rule error:', error);
      onError({
        title: 'Creation Failed',
        message: 'Failed to create automation rule. Please try again.',
        type: 'error'
      });
    }
  };

  const handleUpdateRule = async (ruleId, updates) => {
    try {
      const updatedRule = await updateAutomationRule(accessToken, advertiserId, ruleId, updates);
      setRules(prev => prev.map(rule => 
        rule.id === ruleId ? updatedRule : rule
      ));
      
      onError({
        title: 'Rule Updated',
        message: 'Automation rule has been updated successfully.',
        type: 'success'
      });
      
      setEditingRule(null);
    } catch (error) {
      console.error('Update automation rule error:', error);
      onError({
        title: 'Update Failed',
        message: 'Failed to update automation rule. Please try again.',
        type: 'error'
      });
    }
  };

  const handleDeleteRule = async (ruleId) => {
    if (!window.confirm('Are you sure you want to delete this automation rule?')) {
      return;
    }

    try {
      await deleteAutomationRule(accessToken, advertiserId, ruleId);
      setRules(prev => prev.filter(rule => rule.id !== ruleId));
      
      onError({
        title: 'Rule Deleted',
        message: 'Automation rule has been deleted successfully.',
        type: 'success'
      });
    } catch (error) {
      console.error('Delete automation rule error:', error);
      onError({
        title: 'Deletion Failed',
        message: 'Failed to delete automation rule. Please try again.',
        type: 'error'
      });
    }
  };

  const handleTestRule = async (ruleId) => {
    try {
      const result = await testAutomationRule(accessToken, advertiserId, ruleId);
      
      onError({
        title: 'Test Complete',
        message: result.message || 'Rule test completed successfully.',
        type: 'success'
      });
    } catch (error) {
      console.error('Test automation rule error:', error);
      onError({
        title: 'Test Failed',
        message: 'Failed to test automation rule. Please try again.',
        type: 'error'
      });
    }
  };

  const resetRuleData = () => {
    setRuleData({
      name: '',
      description: '',
      isActive: true,
      trigger: {
        type: 'METRIC_THRESHOLD',
        metric: 'CTR',
        operator: 'LESS_THAN',
        value: 0.01,
        timeframe: '7d'
      },
      conditions: [],
      actions: [{
        type: 'PAUSE_CAMPAIGN',
        target: 'CAMPAIGN',
        delay: 0
      }],
      schedule: {
        type: 'REALTIME',
        frequency: null,
        startTime: null,
        endTime: null
      },
      notifications: {
        email: true,
        inApp: true,
        webhook: false,
        webhookUrl: ''
      }
    });
  };

  const getRuleStatusColor = (isActive, lastRunStatus) => {
    if (!isActive) return '#6c757d';
    if (lastRunStatus === 'SUCCESS') return '#28a745';
    if (lastRunStatus === 'FAILED') return '#dc3545';
    if (lastRunStatus === 'RUNNING') return '#007bff';
    return '#ffc107';
  };

  const formatLastRun = (timestamp) => {
    if (!timestamp) return 'Never';
    
    const now = new Date();
    const lastRun = new Date(timestamp);
    const diffMs = now - lastRun;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  if (isLoading) {
    return (
      <div className="automation-rules loading">
        <LoadingSpinner size="large" />
        <p>Loading automation rules...</p>
      </div>
    );
  }

  return (
    <div className="automation-rules">
      <div className="rules-header">
        <h2>Automation Rules</h2>
        <button
          className="create-rule-btn"
          onClick={() => setShowCreateModal(true)}
        >
          + Create Rule
        </button>
      </div>

      {/* Rules Statistics */}
      <div className="rules-stats">
        <div className="stat-card">
          <div className="stat-value">{rules.length}</div>
          <div className="stat-label">Total Rules</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {rules.filter(r => r.isActive).length}
          </div>
          <div className="stat-label">Active Rules</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {rules.reduce((sum, rule) => sum + (rule.executionCount || 0), 0)}
          </div>
          <div className="stat-label">Total Executions</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {rules.filter(r => r.lastRunStatus === 'SUCCESS').length}
          </div>
          <div className="stat-label">Successful</div>
        </div>
      </div>

      {/* Rules Grid */}
      <div className="rules-grid">
        {rules.map((rule) => (
          <div key={rule.id} className="rule-card">
            <div className="rule-header">
              <div className="rule-info">
                <h3>{rule.name}</h3>
                <span
                  className="rule-status"
                  style={{ backgroundColor: getRuleStatusColor(rule.isActive, rule.lastRunStatus) }}
                >
                  {rule.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="rule-actions">
                <button
                  className="action-btn toggle"
                  onClick={() => handleUpdateRule(rule.id, { isActive: !rule.isActive })}
                >
                  {rule.isActive ? '⏸️ Pause' : '▶️ Activate'}
                </button>
                <button
                  className="action-btn test"
                  onClick={() => handleTestRule(rule.id)}
                >
                  🧪 Test
                </button>
                <button
                  className="action-btn edit"
                  onClick={() => setEditingRule(rule)}
                >
                  ✏️ Edit
                </button>
                <button
                  className="action-btn delete"
                  onClick={() => handleDeleteRule(rule.id)}
                >
                  🗑️ Delete
                </button>
              </div>
            </div>
            
            <p className="rule-description">{rule.description}</p>
            
            <div className="rule-details">
              <div className="detail-row">
                <span className="detail-label">Trigger:</span>
                <span className="detail-value">
                  {triggerTypes.find(t => t.value === rule.trigger.type)?.label}
                </span>
              </div>
              {rule.trigger.type === 'METRIC_THRESHOLD' && (
                <div className="detail-row">
                  <span className="detail-label">Condition:</span>
                  <span className="detail-value">
                    {rule.trigger.metric} {operators.find(o => o.value === rule.trigger.operator)?.symbol} {rule.trigger.value}
                  </span>
                </div>
              )}
              <div className="detail-row">
                <span className="detail-label">Actions:</span>
                <span className="detail-value">
                  {rule.actions.map(action => 
                    actionTypes.find(a => a.value === action.type)?.label
                  ).join(', ')}
                </span>
              </div>
            </div>
            
            <div className="rule-meta">
              <div className="meta-item">
                <span className="meta-label">Last Run:</span>
                <span className="meta-value">{formatLastRun(rule.lastRun)}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Executions:</span>
                <span className="meta-value">{rule.executionCount || 0}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Created:</span>
                <span className="meta-value">
                  {new Date(rule.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create/Edit Modal */}
      {(showCreateModal || editingRule) && (
        <div className="modal-overlay">
          <div className="modal-content large">
            <div className="modal-header">
              <h3>{editingRule ? 'Edit Rule' : 'Create Automation Rule'}</h3>
              <button
                className="modal-close"
                onClick={() => {
                  setShowCreateModal(false);
                  setEditingRule(null);
                  resetRuleData();
                }}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={editingRule ? 
              (e) => { e.preventDefault(); handleUpdateRule(editingRule.id, ruleData); } : 
              handleCreateRule
            }>
              <div className="form-section">
                <h4>Basic Information</h4>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="ruleName">Rule Name *</label>
                    <input
                      type="text"
                      id="ruleName"
                      value={ruleData.name}
                      onChange={(e) => setRuleData({ ...ruleData, name: e.target.value })}
                      placeholder="e.g., Low CTR Campaign Pause"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="ruleDescription">Description</label>
                    <textarea
                      id="ruleDescription"
                      value={ruleData.description}
                      onChange={(e) => setRuleData({ ...ruleData, description: e.target.value })}
                      placeholder="Describe what this rule does..."
                      rows={2}
                    />
                  </div>
                </div>
              </div>

              <div className="form-section">
                <h4>Trigger Configuration</h4>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="triggerType">Trigger Type</label>
                    <select
                      id="triggerType"
                      value={ruleData.trigger.type}
                      onChange={(e) => setRuleData({ 
                        ...ruleData, 
                        trigger: { ...ruleData.trigger, type: e.target.value }
                      })}
                    >
                      {triggerTypes.map(type => (
                        <option key={type.value} value={type.value}>
                          {type.icon} {type.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  {ruleData.trigger.type === 'METRIC_THRESHOLD' && (
                    <>
                      <div className="form-group">
                        <label htmlFor="metric">Metric</label>
                        <select
                          id="metric"
                          value={ruleData.trigger.metric}
                          onChange={(e) => setRuleData({ 
                            ...ruleData, 
                            trigger: { ...ruleData.trigger, metric: e.target.value }
                          })}
                        >
                          {metrics.map(metric => (
                            <option key={metric.value} value={metric.value}>
                              {metric.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label htmlFor="operator">Operator</label>
                        <select
                          id="operator"
                          value={ruleData.trigger.operator}
                          onChange={(e) => setRuleData({ 
                            ...ruleData, 
                            trigger: { ...ruleData.trigger, operator: e.target.value }
                          })}
                        >
                          {operators.map(op => (
                            <option key={op.value} value={op.value}>
                              {op.symbol} {op.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label htmlFor="value">Value</label>
                        <input
                          type="number"
                          id="value"
                          value={ruleData.trigger.value}
                          onChange={(e) => setRuleData({ 
                            ...ruleData, 
                            trigger: { ...ruleData.trigger, value: parseFloat(e.target.value) }
                          })}
                          step="0.001"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="form-section">
                <h4>Actions</h4>
                {ruleData.actions.map((action, index) => (
                  <div key={index} className="action-config">
                    <div className="form-row">
                      <div className="form-group">
                        <label>Action Type</label>
                        <select
                          value={action.type}
                          onChange={(e) => {
                            const newActions = [...ruleData.actions];
                            newActions[index] = { ...action, type: e.target.value };
                            setRuleData({ ...ruleData, actions: newActions });
                          }}
                        >
                          {actionTypes.map(actionType => (
                            <option key={actionType.value} value={actionType.value}>
                              {actionType.icon} {actionType.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Delay (minutes)</label>
                        <input
                          type="number"
                          min="0"
                          max="1440"
                          value={action.delay}
                          onChange={(e) => {
                            const newActions = [...ruleData.actions];
                            newActions[index] = { ...action, delay: parseInt(e.target.value) };
                            setRuleData({ ...ruleData, actions: newActions });
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="add-action-btn"
                  onClick={() => setRuleData({
                    ...ruleData,
                    actions: [...ruleData.actions, {
                      type: 'SEND_NOTIFICATION',
                      target: 'USER',
                      delay: 0
                    }]
                  })}
                >
                  + Add Action
                </button>
              </div>

              <div className="form-section">
                <h4>Notifications</h4>
                <div className="notification-settings">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={ruleData.notifications.email}
                      onChange={(e) => setRuleData({
                        ...ruleData,
                        notifications: { ...ruleData.notifications, email: e.target.checked }
                      })}
                    />
                    Email Notifications
                  </label>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={ruleData.notifications.inApp}
                      onChange={(e) => setRuleData({
                        ...ruleData,
                        notifications: { ...ruleData.notifications, inApp: e.target.checked }
                      })}
                    />
                    In-App Notifications
                  </label>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={ruleData.notifications.webhook}
                      onChange={(e) => setRuleData({
                        ...ruleData,
                        notifications: { ...ruleData.notifications, webhook: e.target.checked }
                      })}
                    />
                    Webhook Notifications
                  </label>
                  {ruleData.notifications.webhook && (
                    <div className="form-group">
                      <label htmlFor="webhookUrl">Webhook URL</label>
                      <input
                        type="url"
                        id="webhookUrl"
                        value={ruleData.notifications.webhookUrl}
                        onChange={(e) => setRuleData({
                          ...ruleData,
                          notifications: { ...ruleData.notifications, webhookUrl: e.target.value }
                        })}
                        placeholder="https://example.com/webhook"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setShowCreateModal(false);
                    setEditingRule(null);
                    resetRuleData();
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="submit-btn"
                >
                  {editingRule ? 'Update Rule' : 'Create Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AutomationRules;