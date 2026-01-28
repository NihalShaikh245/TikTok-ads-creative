import React, { useState, useEffect } from 'react';
import { getAdAnalytics } from '../services/tiktokApi';
import LoadingSpinner from './LoadingSpinner';

const AnalyticsDashboard = ({ accessToken, advertiserId, adId, onError }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d'); // 7d, 30d, 90d, custom
  const [metrics, setMetrics] = useState(null);
  const [trendData, setTrendData] = useState([]);
  const [breakdown, setBreakdown] = useState({ byDay: [], byPlatform: [] });

  useEffect(() => {
    if (advertiserId && adId) {
      fetchAnalytics();
    }
  }, [advertiserId, adId, timeRange]);

  const fetchAnalytics = async () => {
    setIsLoading(true);
    try {
      // In a real implementation, this would call TikTok's analytics API
      // For now, we'll generate mock analytics data
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Generate mock metrics based on time range
      const baseMetrics = generateMockMetrics(timeRange);
      setMetrics(baseMetrics);
      setTrendData(generateTrendData(timeRange));
      setBreakdown(generateBreakdownData(timeRange));

    } catch (error) {
      console.error('Fetch analytics error:', error);
      onError({
        title: 'Analytics Error',
        message: 'Failed to load analytics data. Please try again.',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const generateMockMetrics = (range) => {
    const baseValues = {
      impressions: 10000,
      reach: 8000,
      clicks: 500,
      conversions: 50,
      spend: 250,
      cpm: 25,
      cpc: 0.5,
      ctr: 0.05,
      conversionRate: 0.1,
      roas: 2.0
    };

    // Scale based on time range
    const scaleFactor = {
      '7d': 1,
      '30d': 4,
      '90d': 12,
      'custom': 1
    }[range];

    return Object.entries(baseValues).reduce((acc, [key, value]) => {
      const scaledValue = value * scaleFactor;
      const change = (Math.random() * 0.3 - 0.15) * scaledValue; // -15% to +15% change
      
      acc[key] = {
        value: Math.round(scaledValue),
        change: Math.round(change),
        changePercent: Math.round((change / scaledValue) * 100),
        trend: change > 0 ? 'up' : change < 0 ? 'down' : 'stable'
      };
      return acc;
    }, {});
  };

  const generateTrendData = (range) => {
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
    return Array.from({ length: days }, (_, i) => ({
      date: new Date(Date.now() - (days - i - 1) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      impressions: Math.floor(Math.random() * 2000) + 1000,
      clicks: Math.floor(Math.random() * 100) + 50,
      spend: Math.floor(Math.random() * 50) + 25,
      conversions: Math.floor(Math.random() * 10) + 5
    }));
  };

  const generateBreakdownData = (range) => {
    return {
      byDay: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => ({
        day,
        impressions: Math.floor(Math.random() * 3000) + 1500,
        clicks: Math.floor(Math.random() * 150) + 75
      })),
      byPlatform: [
        { platform: 'TikTok', percentage: 85, color: '#FF0050' },
        { platform: 'TikTok Lite', percentage: 10, color: '#00F2EA' },
        { platform: 'Other', percentage: 5, color: '#6c757d' }
      ],
      byAge: [
        { age: '13-17', percentage: 15 },
        { age: '18-24', percentage: 35 },
        { age: '25-34', percentage: 25 },
        { age: '35-44', percentage: 15 },
        { age: '45+', percentage: 10 }
      ],
      byGender: [
        { gender: 'Female', percentage: 60, color: '#FF69B4' },
        { gender: 'Male', percentage: 40, color: '#4169E1' }
      ]
    };
  };

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatPercentage = (value) => {
    return `${value.toFixed(1)}%`;
  };

  if (isLoading) {
    return (
      <div className="analytics-dashboard loading">
        <LoadingSpinner size="large" />
        <p>Loading analytics data...</p>
      </div>
    );
  }

  return (
    <div className="analytics-dashboard">
      <div className="dashboard-header">
        <h2>Ad Performance Analytics</h2>
        <div className="time-range-selector">
          <button
            className={timeRange === '7d' ? 'active' : ''}
            onClick={() => setTimeRange('7d')}
          >
            7D
          </button>
          <button
            className={timeRange === '30d' ? 'active' : ''}
            onClick={() => setTimeRange('30d')}
          >
            30D
          </button>
          <button
            className={timeRange === '90d' ? 'active' : ''}
            onClick={() => setTimeRange('90d')}
          >
            90D
          </button>
          <button
            className={timeRange === 'custom' ? 'active' : ''}
            onClick={() => setTimeRange('custom')}
          >
            Custom
          </button>
        </div>
      </div>

      {/* Key Metrics Grid */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-header">
            <h3>Impressions</h3>
            <span className={`trend-indicator ${metrics.impressions.trend}`}>
              {metrics.impressions.trend === 'up' ? '↗' : 
               metrics.impressions.trend === 'down' ? '↘' : '→'}
              {Math.abs(metrics.impressions.changePercent)}%
            </span>
          </div>
          <div className="metric-value">
            {formatNumber(metrics.impressions.value)}
          </div>
          <div className="metric-change">
            {metrics.impressions.change > 0 ? '+' : ''}
            {formatNumber(metrics.impressions.change)} vs previous period
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <h3>Click-Through Rate</h3>
            <span className={`trend-indicator ${metrics.ctr.trend}`}>
              {metrics.ctr.trend === 'up' ? '↗' : '↘'}
              {Math.abs(metrics.ctr.changePercent)}%
            </span>
          </div>
          <div className="metric-value">
            {formatPercentage(metrics.ctr.value)}
          </div>
          <div className="metric-change">
            Industry avg: 1.5%
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <h3>Cost per Click</h3>
            <span className={`trend-indicator ${metrics.cpc.trend}`}>
              {metrics.cpc.trend === 'up' ? '↗' : '↘'}
              {Math.abs(metrics.cpc.changePercent)}%
            </span>
          </div>
          <div className="metric-value">
            {formatCurrency(metrics.cpc.value)}
          </div>
          <div className="metric-change">
            {metrics.cpc.change > 0 ? '+' : ''}
            {formatCurrency(metrics.cpc.change)} vs previous period
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <h3>Total Spend</h3>
            <span className={`trend-indicator ${metrics.spend.trend}`}>
              {metrics.spend.trend === 'up' ? '↗' : '↘'}
              {Math.abs(metrics.spend.changePercent)}%
            </span>
          </div>
          <div className="metric-value">
            {formatCurrency(metrics.spend.value)}
          </div>
          <div className="metric-change">
            Budget used: {Math.round((metrics.spend.value / 1000) * 100)}%
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <h3>Conversions</h3>
            <span className={`trend-indicator ${metrics.conversions.trend}`}>
              {metrics.conversions.trend === 'up' ? '↗' : '↘'}
              {Math.abs(metrics.conversions.changePercent)}%
            </span>
          </div>
          <div className="metric-value">
            {formatNumber(metrics.conversions.value)}
          </div>
          <div className="metric-change">
            Conversion rate: {formatPercentage(metrics.conversionRate.value)}
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-header">
            <h3>Return on Ad Spend</h3>
            <span className={`trend-indicator ${metrics.roas.trend}`}>
              {metrics.roas.trend === 'up' ? '↗' : '↘'}
              {Math.abs(metrics.roas.changePercent)}%
            </span>
          </div>
          <div className="metric-value">
            {metrics.roas.value.toFixed(1)}x
          </div>
          <div className="metric-change">
            For every $1 spent, ${metrics.roas.value.toFixed(2)} earned
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="charts-section">
        <div className="chart-card">
          <h3>Performance Trend</h3>
          <div className="chart-placeholder">
            <div className="chart-legend">
              <span className="legend-item impressions">Impressions</span>
              <span className="legend-item clicks">Clicks</span>
              <span className="legend-item conversions">Conversions</span>
            </div>
            <div className="chart-bars">
              {trendData.slice(-7).map((day, i) => (
                <div key={i} className="chart-bar-group">
                  <div 
                    className="chart-bar impressions"
                    style={{ height: `${(day.impressions / 3000) * 100}%` }}
                    title={`Impressions: ${day.impressions}`}
                  />
                  <div 
                    className="chart-bar clicks"
                    style={{ height: `${(day.clicks / 150) * 100}%` }}
                    title={`Clicks: ${day.clicks}`}
                  />
                  <div 
                    className="chart-bar conversions"
                    style={{ height: `${(day.conversions / 20) * 100}%` }}
                    title={`Conversions: ${day.conversions}`}
                  />
                  <div className="chart-label">{day.date.split('-')[2]}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="chart-card">
          <h3>Platform Distribution</h3>
          <div className="pie-chart-placeholder">
            <div className="pie-chart">
              {breakdown.byPlatform.map((platform, i) => {
                const rotation = breakdown.byPlatform
                  .slice(0, i)
                  .reduce((sum, p) => sum + (p.percentage / 100) * 360, 0);
                
                return (
                  <div
                    key={platform.platform}
                    className="pie-segment"
                    style={{
                      backgroundColor: platform.color,
                      transform: `rotate(${rotation}deg)`,
                      clipPath: `inset(0 0 0 50%) polygon(0 50%, 50% 0, 50% 100%)`,
                      width: `${platform.percentage}%`
                    }}
                    title={`${platform.platform}: ${platform.percentage}%`}
                  />
                );
              })}
            </div>
            <div className="pie-legend">
              {breakdown.byPlatform.map(platform => (
                <div key={platform.platform} className="legend-item">
                  <span 
                    className="color-dot" 
                    style={{ backgroundColor: platform.color }}
                  />
                  <span className="label">{platform.platform}</span>
                  <span className="percentage">{platform.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Breakdown Tables */}
      <div className="breakdown-section">
        <div className="breakdown-card">
          <h3>Performance by Day of Week</h3>
          <table className="breakdown-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Impressions</th>
                <th>Clicks</th>
                <th>CTR</th>
                <th>Avg. CPC</th>
              </tr>
            </thead>
            <tbody>
              {breakdown.byDay.map(day => (
                <tr key={day.day}>
                  <td>{day.day}</td>
                  <td>{formatNumber(day.impressions)}</td>
                  <td>{formatNumber(day.clicks)}</td>
                  <td>{((day.clicks / day.impressions) * 100).toFixed(2)}%</td>
                  <td>{formatCurrency(day.clicks > 0 ? 250 / day.clicks : 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="breakdown-card">
          <h3>Audience Demographics</h3>
          <div className="demographics-grid">
            <div className="demographic-section">
              <h4>Age Distribution</h4>
              <div className="age-bars">
                {breakdown.byAge.map(age => (
                  <div key={age.age} className="age-bar">
                    <div className="bar-label">{age.age}</div>
                    <div className="bar-container">
                      <div 
                        className="bar-fill"
                        style={{ width: `${age.percentage}%` }}
                      />
                    </div>
                    <div className="bar-percentage">{age.percentage}%</div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="demographic-section">
              <h4>Gender Distribution</h4>
              <div className="gender-bars">
                {breakdown.byGender.map(gender => (
                  <div key={gender.gender} className="gender-bar">
                    <div className="bar-label">{gender.gender}</div>
                    <div className="bar-container">
                      <div 
                        className="bar-fill"
                        style={{ 
                          width: `${gender.percentage}%`,
                          backgroundColor: gender.color
                        }}
                      />
                    </div>
                    <div className="bar-percentage">{gender.percentage}%</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="recommendations-section">
        <h3>Performance Recommendations</h3>
        <div className="recommendations-grid">
          <div className="recommendation-card high">
            <div className="rec-icon">🚀</div>
            <h4>High Performing</h4>
            <p>CTR is 3x industry average. Consider increasing budget to scale successful ads.</p>
            <button className="rec-action">Scale Campaign</button>
          </div>
          
          <div className="recommendation-card medium">
            <div className="rec-icon">🎯</div>
            <h4>Audience Optimization</h4>
            <p>18-24 age group engages 40% more. Adjust targeting to focus on this demographic.</p>
            <button className="rec-action">Optimize Audience</button>
          </div>
          
          <div className="recommendation-card low">
            <div className="rec-icon">💡</div>
            <h4>Creative Refresh</h4>
            <p>Performance declining after 14 days. Test new creatives to maintain engagement.</p>
            <button className="rec-action">Create A/B Test</button>
          </div>
        </div>
      </div>

      {/* Export Options */}
      <div className="export-section">
        <button className="export-btn">
          📥 Export Report (CSV)
        </button>
        <button className="export-btn">
          📊 Export Report (PDF)
        </button>
        <button className="export-btn" onClick={fetchAnalytics}>
          🔄 Refresh Data
        </button>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;