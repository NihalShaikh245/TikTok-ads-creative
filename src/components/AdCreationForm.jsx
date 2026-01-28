import React, { useState, useEffect } from 'react';
import AdAccountSelector from './AdAccountSelector';
import MusicSelector from './MusicSelector';
import LoadingSpinner from './LoadingSpinner';
import { 
  createAdCreative, 
  validateAdText,
  getCampaignObjectives,
  getAvailableCTAs,
  handleTikTokError 
} from '../services/tiktokApi';
import { validateForm } from '../utils/validation';

const AdCreationForm = ({ accessToken, onError }) => {
  const [formData, setFormData] = useState({
    campaignName: '',
    objective: 'TRAFFIC',
    adText: '',
    cta: 'LEARN_MORE',
    musicOption: 'existing',
    musicId: '',
    uploadedMusicId: '',
    advertiserId: ''
  });

  const [selectedAccount, setSelectedAccount] = useState(null);
  const [objectives, setObjectives] = useState([]);
  const [ctas, setCtas] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [fieldValidations, setFieldValidations] = useState({});
  const [successData, setSuccessData] = useState(null);

  // Fetch objectives and CTAs when account is selected
  useEffect(() => {
    if (selectedAccount) {
      fetchObjectivesAndCTAs();
    }
  }, [selectedAccount]);

  // Update CTAs when objective changes
  useEffect(() => {
    if (selectedAccount && formData.objective) {
      fetchCTAs();
    }
  }, [formData.objective, selectedAccount]);

  const fetchObjectivesAndCTAs = async () => {
    setIsLoading(true);
    try {
      // Fetch objectives
      const objectivesResponse = await getCampaignObjectives(accessToken, selectedAccount.advertiser_id);
      if (objectivesResponse.code === 0) {
        setObjectives(objectivesResponse.data.list);
        
        // Set default objective if available
        const defaultObjective = objectivesResponse.data.list.find(obj => 
          obj.objective === 'TRAFFIC'
        ) || objectivesResponse.data.list[0];
        
        if (defaultObjective) {
          setFormData(prev => ({
            ...prev,
            objective: defaultObjective.objective,
            advertiserId: selectedAccount.advertiser_id
          }));
        }
      }

      // Fetch CTAs for the selected objective
      await fetchCTAs();
    } catch (error) {
      console.error('Error fetching objectives/CTAs:', error);
      onError(handleTikTokError(error));
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCTAs = async () => {
    try {
      const ctasResponse = await getAvailableCTAs(accessToken, selectedAccount.advertiser_id, formData.objective);
      if (ctasResponse.code === 0) {
        setCtas(ctasResponse.data.list);
        
        // Set default CTA if available
        if (ctasResponse.data.list.length > 0 && !ctasResponse.data.list.includes(formData.cta)) {
          setFormData(prev => ({
            ...prev,
            cta: ctasResponse.data.list[0]
          }));
        }
      }
    } catch (error) {
      console.error('Error fetching CTAs:', error);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleAccountSelect = (account) => {
    setSelectedAccount(account);
    setFormData(prev => ({
      ...prev,
      advertiserId: account.advertiser_id
    }));
  };

  const validateAdTextWithAPI = async () => {
    if (!formData.adText.trim() || !selectedAccount) return true;
    
    try {
      const response = await validateAdText(formData.adText, accessToken, selectedAccount.advertiser_id);
      
      if (response.code === 0) {
        setFieldValidations(prev => ({
          ...prev,
          adText: { valid: true, message: '✓ Ad text passes policy check' }
        }));
        return true;
      } else {
        setFieldValidations(prev => ({
          ...prev,
          adText: { valid: false, message: '⚠️ Ad text may violate policies' }
        }));
        return false;
      }
    } catch (error) {
      // Don't block submission on validation API failure
      console.error('Ad text validation failed:', error);
      return true;
    }
  };

  const handleBlur = async (fieldName) => {
    if (fieldName === 'adText' && formData.adText.trim().length > 0) {
      await validateAdTextWithAPI();
    }
    
    if (fieldName === 'campaignName' && formData.campaignName.trim().length > 0) {
      setFieldValidations(prev => ({
        ...prev,
        campaignName: { valid: true, message: '✓ Valid campaign name' }
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate form
    const formErrors = validateForm(formData);
    setErrors(formErrors);
    
    if (Object.keys(formErrors).length > 0) {
      onError({
        title: 'Validation Error',
        message: 'Please fix the errors in the form before submitting.',
        type: 'warning'
      });
      return;
    }

    // Validate ad account is selected
    if (!selectedAccount) {
      onError({
        title: 'Missing Account',
        message: 'Please select an ad account before submitting.',
        type: 'error'
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare final data for API
      const apiData = {
        ...formData,
        advertiserId: selectedAccount.advertiser_id,
        // Convert CTA to TikTok format if needed
        cta: formData.cta.includes('_') ? formData.cta : formData.cta.toUpperCase().replace(' ', '_')
      };

      // Call TikTok API
      const response = await createAdCreative(apiData, accessToken);

      if (response.code === 0) {
        // Success
        setSuccessData(response.data);
        
        onError({
          title: 'Success!',
          message: 'Ad creative created successfully.',
          type: 'success'
        });

        // Reset form after successful submission
        setTimeout(() => {
          setFormData({
            campaignName: '',
            objective: 'TRAFFIC',
            adText: '',
            cta: 'LEARN_MORE',
            musicOption: 'existing',
            musicId: '',
            uploadedMusicId: '',
            advertiserId: selectedAccount.advertiser_id
          });
          setSuccessData(null);
        }, 5000);
      } else {
        throw new Error(`API Error: ${response.message}`);
      }
    } catch (error) {
      console.error('Create ad error:', error);
      
      const userError = handleTikTokError(error);
      onError(userError);
      
      // Set field-specific errors if available
      if (error.message.includes('MUSIC')) {
        setErrors(prev => ({ ...prev, musicId: 'Invalid music selection' }));
      } else if (error.message.includes('CAMPAIGN_NAME')) {
        setErrors(prev => ({ ...prev, campaignName: 'Campaign name already exists' }));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="ad-creation-form loading">
        <LoadingSpinner size="large" />
        <p>Loading ad creation form...</p>
      </div>
    );
  }

  return (
    <div className="ad-creation-form">
      <h2>Create New Ad Creative</h2>
      
      {/* Ad Account Selection */}
      <div className="form-section">
        <h3>1. Select Ad Account</h3>
        <AdAccountSelector
          accessToken={accessToken}
          onAccountSelect={handleAccountSelect}
          selectedAccount={selectedAccount}
          onError={onError}
        />
      </div>

      {selectedAccount && (
        <form onSubmit={handleSubmit}>
          {/* Campaign Details */}
          <div className="form-section">
            <h3>2. Campaign Details</h3>
            
            {/* Campaign Name */}
            <div className="form-group">
              <label htmlFor="campaignName">
                Campaign Name *
                {errors.campaignName && (
                  <span className="error-text"> - {errors.campaignName}</span>
                )}
              </label>
              <input
                type="text"
                id="campaignName"
                name="campaignName"
                value={formData.campaignName}
                onChange={handleChange}
                onBlur={() => handleBlur('campaignName')}
                placeholder="Enter campaign name"
                className={errors.campaignName ? 'error' : ''}
                disabled={isSubmitting}
              />
              {fieldValidations.campaignName && (
                <div className={`validation-message ${fieldValidations.campaignName.valid ? 'valid' : 'invalid'}`}>
                  {fieldValidations.campaignName.message}
                </div>
              )}
            </div>

            {/* Objective */}
            <div className="form-group">
              <label htmlFor="objective">Objective *</label>
              <select
                id="objective"
                name="objective"
                value={formData.objective}
                onChange={handleChange}
                disabled={isSubmitting}
              >
                {objectives.map(obj => (
                  <option key={obj.objective} value={obj.objective}>
                    {obj.objective_name || obj.objective}
                  </option>
                ))}
              </select>
              <div className="field-help">
                {formData.objective === 'CONVERSIONS' ? 
                  'Music is required for Conversions objective' :
                  'Music is optional for Traffic objective'
                }
              </div>
            </div>
          </div>

          {/* Creative Details */}
          <div className="form-section">
            <h3>3. Creative Details</h3>
            
            {/* Ad Text */}
            <div className="form-group">
              <label htmlFor="adText">
                Ad Text *
                {errors.adText && (
                  <span className="error-text"> - {errors.adText}</span>
                )}
              </label>
              <textarea
                id="adText"
                name="adText"
                value={formData.adText}
                onChange={handleChange}
                onBlur={() => handleBlur('adText')}
                placeholder="Enter ad text (max 100 characters)"
                maxLength={100}
                rows={3}
                className={errors.adText ? 'error' : ''}
                disabled={isSubmitting}
              />
              <div className="field-help-group">
                <div className="char-count">
                  {formData.adText.length}/100 characters
                </div>
                {fieldValidations.adText && (
                  <div className={`validation-message ${fieldValidations.adText.valid ? 'valid' : 'invalid'}`}>
                    {fieldValidations.adText.message}
                  </div>
                )}
              </div>
            </div>

            {/* CTA */}
            <div className="form-group">
              <label htmlFor="cta">
                Call to Action *
                {errors.cta && <span className="error-text"> - {errors.cta}</span>}
              </label>
              <select
                id="cta"
                name="cta"
                value={formData.cta}
                onChange={handleChange}
                className={errors.cta ? 'error' : ''}
                disabled={isSubmitting}
              >
                {ctas.map(cta => (
                  <option key={cta} value={cta}>
                    {cta.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Music Selection */}
          <div className="form-section">
            <h3>4. Music Selection</h3>
            <MusicSelector
              formData={formData}
              onChange={handleChange}
              errors={errors}
              setErrors={setErrors}
              accessToken={accessToken}
              advertiserId={selectedAccount.advertiser_id}
              onError={onError}
              disabled={isSubmitting}
            />
          </div>

          {/* Success Preview */}
          {successData && (
            <div className="success-preview">
              <h3>✅ Ad Created Successfully!</h3>
              <div className="preview-details">
                <div className="detail-item">
                  <span className="detail-label">Ad ID:</span>
                  <span className="detail-value">{successData.ad_id}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Campaign ID:</span>
                  <span className="detail-value">{successData.campaign_id}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Status:</span>
                  <span className="status-badge pending">Pending Review</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Estimated Review:</span>
                  <span className="detail-value">{successData.estimated_review_time}</span>
                </div>
                {successData.preview_url && (
                  <div className="preview-link">
                    <a href={successData.preview_url} target="_blank" rel="noopener noreferrer">
                      View Ad Preview
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="form-actions">
            <button
              type="submit"
              disabled={isSubmitting || !selectedAccount}
              className="submit-btn"
            >
              {isSubmitting ? (
                <>
                  <LoadingSpinner size="small" />
                  Creating Ad...
                </>
              ) : (
                'Create Ad Creative'
              )}
            </button>
            
            {!selectedAccount && (
              <p className="action-help">
                Please select an ad account to continue
              </p>
            )}
          </div>
        </form>
      )}

      {!selectedAccount && !isLoading && (
        <div className="no-account-message">
          <p>Please select an ad account to start creating ads.</p>
        </div>
      )}
    </div>
  );
};

export default AdCreationForm;