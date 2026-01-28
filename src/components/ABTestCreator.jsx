import React, { useState } from 'react';
import LoadingSpinner from './LoadingSpinner';

const ABTestCreator = ({ 
  baseAdData, 
  accessToken, 
  advertiserId, 
  onTestCreated,
  onError 
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [testConfig, setTestConfig] = useState({
    testName: '',
    testDuration: 7, // days
    testBudget: 100,
    testType: 'CREATIVE', // CREATIVE, AUDIENCE, or BID
    variations: [
      {
        id: 'variation_a',
        name: 'Variation A',
        isControl: true,
        changes: {}
      },
      {
        id: 'variation_b',
        name: 'Variation B',
        isControl: false,
        changes: {}
      }
    ]
  });

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setTestConfig(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) : value
    }));
  };

  const handleVariationChange = (variationId, field, value) => {
    setTestConfig(prev => ({
      ...prev,
      variations: prev.variations.map(variation => 
        variation.id === variationId 
          ? { ...variation, [field]: value }
          : variation
      )
    }));
  };

  const handleTestTypeChange = (type) => {
    setTestConfig(prev => ({
      ...prev,
      testType: type,
      variations: prev.variations.map(variation => ({
        ...variation,
        changes: getDefaultChangesForType(type)
      }))
    }));
  };

  const getDefaultChangesForType = (type) => {
    switch (type) {
      case 'CREATIVE':
        return {
          adText: baseAdData.adText,
          cta: baseAdData.cta,
          media: null
        };
      case 'AUDIENCE':
        return {
          ageRange: ['18-65+'],
          genders: ['MALE', 'FEMALE'],
          locations: [],
          interests: []
        };
      case 'BID':
        return {
          bidStrategy: 'LOWEST_COST',
          bidAmount: 10
        };
      default:
        return {};
    }
  };

  const addVariation = () => {
    const newId = `variation_${String.fromCharCode(97 + testConfig.variations.length)}`;
    setTestConfig(prev => ({
      ...prev,
      variations: [
        ...prev.variations,
        {
          id: newId,
          name: `Variation ${String.fromCharCode(65 + prev.variations.length)}`,
          isControl: false,
          changes: getDefaultChangesForType(prev.testType)
        }
      ]
    }));
  };

  const removeVariation = (variationId) => {
    if (testConfig.variations.length <= 2) {
      onError({
        title: 'Cannot Remove',
        message: 'You must have at least 2 variations for an A/B test',
        type: 'warning'
      });
      return;
    }

    setTestConfig(prev => ({
      ...prev,
      variations: prev.variations.filter(v => v.id !== variationId)
    }));
  };

  const createABTest = async () => {
    if (!testConfig.testName.trim()) {
      onError({
        title: 'Test Name Required',
        message: 'Please enter a name for your A/B test',
        type: 'error'
      });
      return;
    }

    if (testConfig.variations.length < 2) {
      onError({
        title: 'Variations Required',
        message: 'You need at least 2 variations for an A/B test',
        type: 'error'
      });
      return;
    }

    setIsCreating(true);

    try {
      // In a real implementation, this would call TikTok's A/B test API
      // For now, we'll simulate the API call
      await new Promise(resolve => setTimeout(resolve, 1500));

      const mockTestId = `AB_TEST_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
      
      const testData = {
        testId: mockTestId,
        testName: testConfig.testName,
        advertiserId,
        baseAdId: baseAdData.adId,
        variations: testConfig.variations.map(v => ({
          id: v.id,
          name: v.name,
          isControl: v.isControl,
          changes: v.changes
        })),
        duration: testConfig.testDuration,
        budget: testConfig.testBudget,
        status: 'PENDING_APPROVAL',
        estimatedStartDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        estimatedResultsDate: new Date(Date.now() + (testConfig.testDuration + 1) * 24 * 60 * 60 * 1000).toISOString()
      };

      onTestCreated(testData);

      onError({
        title: 'A/B Test Created',
        message: `Test "${testConfig.testName}" has been created successfully!`,
        type: 'success'
      });

    } catch (error) {
      console.error('Create A/B test error:', error);
      onError({
        title: 'Failed to Create Test',
        message: 'Please try again or contact support if the issue persists',
        type: 'error'
      });
    } finally {
      setIsCreating(false);
    }
  };

  const renderVariationEditor = (variation) => {
    switch (testConfig.testType) {
      case 'CREATIVE':
        return (
          <div className="variation-editor creative">
            <div className="editor-field">
              <label>Ad Text</label>
              <textarea
                value={variation.changes.adText || baseAdData.adText}
                onChange={(e) => handleVariationChange(variation.id, 'changes', {
                  ...variation.changes,
                  adText: e.target.value
                })}
                maxLength={100}
                rows={2}
              />
            </div>
            <div className="editor-field">
              <label>Call to Action</label>
              <select
                value={variation.changes.cta || baseAdData.cta}
                onChange={(e) => handleVariationChange(variation.id, 'changes', {
                  ...variation.changes,
                  cta: e.target.value
                })}
              >
                <option value="LEARN_MORE">Learn More</option>
                <option value="SHOP_NOW">Shop Now</option>
                <option value="SIGN_UP">Sign Up</option>
                <option value="DOWNLOAD">Download</option>
                <option value="WATCH_MORE">Watch More</option>
              </select>
            </div>
          </div>
        );

      case 'AUDIENCE':
        return (
          <div className="variation-editor audience">
            <div className="editor-field">
              <label>Age Range</label>
              <select
                multiple
                value={variation.changes.ageRange || ['18-65+']}
                onChange={(e) => {
                  const selected = Array.from(e.target.selectedOptions, option => option.value);
                  handleVariationChange(variation.id, 'changes', {
                    ...variation.changes,
                    ageRange: selected
                  });
                }}
              >
                <option value="13-17">13-17</option>
                <option value="18-24">18-24</option>
                <option value="25-34">25-34</option>
                <option value="35-44">35-44</option>
                <option value="45-54">45-54</option>
                <option value="55-64">55-64</option>
                <option value="65+">65+</option>
              </select>
              <small>Hold Ctrl/Cmd to select multiple</small>
            </div>
            <div className="editor-field">
              <label>Gender</label>
              <div className="checkbox-group">
                <label>
                  <input
                    type="checkbox"
                    checked={(variation.changes.genders || []).includes('MALE')}
                    onChange={(e) => {
                      const current = variation.changes.genders || [];
                      const updated = e.target.checked
                        ? [...current, 'MALE']
                        : current.filter(g => g !== 'MALE');
                      handleVariationChange(variation.id, 'changes', {
                        ...variation.changes,
                        genders: updated
                      });
                    }}
                  />
                  Male
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={(variation.changes.genders || []).includes('FEMALE')}
                    onChange={(e) => {
                      const current = variation.changes.genders || [];
                      const updated = e.target.checked
                        ? [...current, 'FEMALE']
                        : current.filter(g => g !== 'FEMALE');
                      handleVariationChange(variation.id, 'changes', {
                        ...variation.changes,
                        genders: updated
                      });
                    }}
                  />
                  Female
                </label>
              </div>
            </div>
          </div>
        );

      case 'BID':
        return (
          <div className="variation-editor bid">
            <div className="editor-field">
              <label>Bid Strategy</label>
              <select
                value={variation.changes.bidStrategy || 'LOWEST_COST'}
                onChange={(e) => handleVariationChange(variation.id, 'changes', {
                  ...variation.changes,
                  bidStrategy: e.target.value
                })}
              >
                <option value="LOWEST_COST">Lowest Cost</option>
                <option value="COST_CAP">Cost Cap</option>
                <option value="BID_CAP">Bid Cap</option>
              </select>
            </div>
            <div className="editor-field">
              <label>Bid Amount ($)</label>
              <input
                type="number"
                min="1"
                max="1000"
                step="0.01"
                value={variation.changes.bidAmount || 10}
                onChange={(e) => handleVariationChange(variation.id, 'changes', {
                  ...variation.changes,
                  bidAmount: parseFloat(e.target.value)
                })}
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="ab-test-creator">
      <h2>Create A/B Test</h2>
      
      <div className="test-configuration">
        {/* Basic Test Settings */}
        <div className="config-section">
          <h3>Test Settings</h3>
          
          <div className="form-group">
            <label htmlFor="testName">Test Name *</label>
            <input
              type="text"
              id="testName"
              name="testName"
              value={testConfig.testName}
              onChange={handleChange}
              placeholder="e.g., 'CTA Variation Test'"
              maxLength={50}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="testDuration">Test Duration (days) *</label>
            <input
              type="number"
              id="testDuration"
              name="testDuration"
              value={testConfig.testDuration}
              onChange={handleChange}
              min="1"
              max="30"
            />
            <small>Recommended: 7-14 days for statistically significant results</small>
          </div>
          
          <div className="form-group">
            <label htmlFor="testBudget">Test Budget ($) *</label>
            <input
              type="number"
              id="testBudget"
              name="testBudget"
              value={testConfig.testBudget}
              onChange={handleChange}
              min="50"
              max="10000"
              step="1"
            />
            <small>Budget will be split evenly between variations</small>
          </div>
          
          <div className="form-group">
            <label>Test Type *</label>
            <div className="test-type-selector">
              <button
                type="button"
                className={`type-btn ${testConfig.testType === 'CREATIVE' ? 'active' : ''}`}
                onClick={() => handleTestTypeChange('CREATIVE')}
              >
                Creative
              </button>
              <button
                type="button"
                className={`type-btn ${testConfig.testType === 'AUDIENCE' ? 'active' : ''}`}
                onClick={() => handleTestTypeChange('AUDIENCE')}
              >
                Audience
              </button>
              <button
                type="button"
                className={`type-btn ${testConfig.testType === 'BID' ? 'active' : ''}`}
                onClick={() => handleTestTypeChange('BID')}
              >
                Bid Strategy
              </button>
            </div>
          </div>
        </div>

        {/* Variations */}
        <div className="config-section">
          <div className="section-header">
            <h3>Variations</h3>
            <button
              type="button"
              onClick={addVariation}
              className="add-variation-btn"
              disabled={testConfig.variations.length >= 5}
            >
              + Add Variation
            </button>
          </div>
          
          <div className="variations-list">
            {testConfig.variations.map((variation, index) => (
              <div key={variation.id} className="variation-card">
                <div className="variation-header">
                  <div className="variation-info">
                    <h4>{variation.name}</h4>
                    {variation.isControl && (
                      <span className="control-badge">Control</span>
                    )}
                  </div>
                  <div className="variation-actions">
                    {!variation.isControl && testConfig.variations.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeVariation(variation.id)}
                        className="remove-btn"
                      >
                        Remove
                      </button>
                    )}
                    <label className="control-toggle">
                      <input
                        type="radio"
                        name="controlVariation"
                        checked={variation.isControl}
                        onChange={() => {
                          setTestConfig(prev => ({
                            ...prev,
                            variations: prev.variations.map(v => ({
                              ...v,
                              isControl: v.id === variation.id
                            }))
                          }));
                        }}
                      />
                      Set as Control
                    </label>
                  </div>
                </div>
                
                <div className="variation-body">
                  <div className="form-group">
                    <label>Variation Name</label>
                    <input
                      type="text"
                      value={variation.name}
                      onChange={(e) => handleVariationChange(variation.id, 'name', e.target.value)}
                      maxLength={30}
                    />
                  </div>
                  
                  {renderVariationEditor(variation)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Test Summary */}
        <div className="config-section summary">
          <h3>Test Summary</h3>
          <div className="summary-grid">
            <div className="summary-item">
              <span className="summary-label">Test Type:</span>
              <span className="summary-value">{testConfig.testType}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Duration:</span>
              <span className="summary-value">{testConfig.testDuration} days</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Total Budget:</span>
              <span className="summary-value">${testConfig.testBudget}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Variations:</span>
              <span className="summary-value">{testConfig.variations.length}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Budget per Variation:</span>
              <span className="summary-value">
                ${(testConfig.testBudget / testConfig.variations.length).toFixed(2)}
              </span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Daily Budget:</span>
              <span className="summary-value">
                ${(testConfig.testBudget / testConfig.testDuration).toFixed(2)}/day
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="action-buttons">
        <button
          type="button"
          onClick={createABTest}
          disabled={isCreating || !testConfig.testName.trim()}
          className="create-test-btn"
        >
          {isCreating ? (
            <>
              <LoadingSpinner size="small" />
              Creating Test...
            </>
          ) : (
            'Create A/B Test'
          )}
        </button>
        
        <button
          type="button"
          onClick={() => onTestCreated(null)}
          className="cancel-btn"
          disabled={isCreating}
        >
          Cancel
        </button>
      </div>

      {/* Help Text */}
      <div className="help-text">
        <h4>About A/B Testing</h4>
        <ul>
          <li>
            <strong>Creative Tests:</strong> Compare different ad creatives (text, images, CTAs)
          </li>
          <li>
            <strong>Audience Tests:</strong> Test different target audiences
          </li>
          <li>
            <strong>Bid Strategy Tests:</strong> Compare different bidding strategies
          </li>
          <li>
            <strong>Control Group:</strong> One variation should be your current setup for comparison
          </li>
          <li>
            <strong>Duration:</strong> Run tests for at least 7 days for reliable results
          </li>
        </ul>
      </div>
    </div>
  );
};

export default ABTestCreator;