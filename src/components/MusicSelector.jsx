import React, { useState, useEffect } from 'react';
import { validateMusicId, uploadCustomMusic, checkMusicUploadStatus } from '../services/tiktokApi';
import LoadingSpinner from './LoadingSpinner';

const MusicSelector = ({ 
  formData, 
  onChange, 
  errors, 
  setErrors, 
  accessToken, 
  advertiserId, 
  onError,
  disabled 
}) => {
  const [isValidating, setIsValidating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Check if "No Music" is allowed based on objective
  const isNoMusicAllowed = formData.objective !== 'CONVERSIONS';

  useEffect(() => {
    // Clear validation when music option changes
    setValidationResult(null);
    setUploadStatus(null);
    setUploadProgress(0);
  }, [formData.musicOption]);

  const handleMusicOptionChange = (option) => {
    onChange({ target: { name: 'musicOption', value: option } });
    
    // Clear music ID when switching options
    if (option !== 'existing') {
      onChange({ target: { name: 'musicId', value: '' } });
      onChange({ target: { name: 'uploadedMusicId', value: '' } });
    }
    
    // Clear music-related errors
    if (errors.musicId || errors.musicOption) {
      setErrors(prev => ({
        ...prev,
        musicId: '',
        musicOption: ''
      }));
    }
    
    setValidationResult(null);
    setUploadStatus(null);
  };

  const validateExistingMusic = async () => {
    if (!formData.musicId || !advertiserId) return;
    
    setIsValidating(true);
    setValidationResult(null);
    
    try {
      const response = await validateMusicId(formData.musicId, accessToken, advertiserId);
      
      if (response.code === 0 && response.data.validation_status === 'VALID') {
        setValidationResult({
          valid: true,
          message: '✓ Music validated successfully',
          details: response.data
        });
        setErrors(prev => ({ ...prev, musicId: '' }));
      } else {
        throw new Error('MUSIC_ID_INVALID');
      }
    } catch (error) {
      console.error('Music validation error:', error);
      
      setValidationResult({
        valid: false,
        message: '❌ Invalid music ID',
        details: null
      });
      
      setErrors(prev => ({ 
        ...prev, 
        musicId: 'Please enter a valid TikTok Music ID' 
      }));
      
      onError({
        title: 'Music Validation Failed',
        message: 'The music ID is invalid or not available for ads.',
        type: 'error'
      });
    } finally {
      setIsValidating(false);
    }
  };

  const simulateUpload = () => {
    setIsUploading(true);
    setUploadProgress(0);
    setUploadStatus({ status: 'UPLOADING', message: 'Starting upload...' });
    
    // Simulate upload progress
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        const newProgress = prev + Math.random() * 20;
        if (newProgress >= 100) {
          clearInterval(interval);
          completeUpload();
          return 100;
        }
        return newProgress;
      });
    }, 300);
    
    const completeUpload = async () => {
      try {
        const mockFile = {
          name: 'custom_music.mp3',
          size: 1024 * 1024 * 3, // 3MB
          type: 'audio/mpeg'
        };
        
        const response = await uploadCustomMusic(mockFile, accessToken, advertiserId);
        
        if (response.code === 0) {
          setUploadStatus({
            status: 'PROCESSING',
            message: 'Music is being processed...',
            uploadId: response.data.upload_id
          });
          
          // Store the music ID from response
          onChange({ target: { name: 'uploadedMusicId', value: response.data.music_id } });
          
          // Start checking status
          checkUploadStatus(response.data.upload_id);
        } else {
          throw new Error('Upload failed');
        }
      } catch (error) {
        console.error('Upload error:', error);
        setUploadStatus({
          status: 'FAILED',
          message: 'Upload failed. Please try again.'
        });
        onError({
          title: 'Upload Failed',
          message: 'Failed to upload music. Please try again.',
          type: 'error'
        });
      } finally {
        setIsUploading(false);
      }
    };
  };

  const checkUploadStatus = async (uploadId) => {
    try {
      const response = await checkMusicUploadStatus(uploadId, accessToken);
      
      if (response.code === 0) {
        if (response.data.status === 'SUCCESS') {
          setUploadStatus({
            status: 'SUCCESS',
            message: 'Music uploaded successfully!',
            musicId: response.data.music_id
          });
          onChange({ target: { name: 'uploadedMusicId', value: response.data.music_id } });
        } else if (response.data.status === 'FAILED') {
          setUploadStatus({
            status: 'FAILED',
            message: response.data.error_message || 'Processing failed'
          });
        } else {
          // Still processing, check again in 2 seconds
          setTimeout(() => checkUploadStatus(uploadId), 2000);
        }
      }
    } catch (error) {
      console.error('Status check error:', error);
    }
  };

  const handleBlur = (fieldName) => {
    if (fieldName === 'musicId' && formData.musicId.trim().length > 0 && formData.musicOption === 'existing') {
      validateExistingMusic();
    }
  };

  return (
    <div className="music-selector">
      {/* Option A: Existing Music ID */}
      <div className="music-option">
        <label className={disabled ? 'disabled' : ''}>
          <input
            type="radio"
            name="musicOption"
            value="existing"
            checked={formData.musicOption === 'existing'}
            onChange={(e) => handleMusicOptionChange(e.target.value)}
            disabled={disabled}
          />
          Use Existing Music ID
        </label>
        
        {formData.musicOption === 'existing' && (
          <div className="option-details">
            <div className="input-with-button">
              <input
                type="text"
                name="musicId"
                value={formData.musicId}
                onChange={onChange}
                onBlur={() => handleBlur('musicId')}
                placeholder="Enter Music ID (e.g., 123456789)"
                className={errors.musicId ? 'error' : ''}
                disabled={disabled || isValidating}
              />
              <button
                type="button"
                onClick={validateExistingMusic}
                disabled={!formData.musicId || isValidating || disabled}
                className="validate-btn"
              >
                {isValidating ? (
                  <LoadingSpinner size="small" />
                ) : (
                  'Validate'
                )}
              </button>
            </div>
            
            {validationResult && (
              <div className={`validation-result ${validationResult.valid ? 'valid' : 'invalid'}`}>
                {validationResult.message}
                {validationResult.details && (
                  <div className="music-details">
                    <div className="music-info">
                      <strong>{validationResult.details.title}</strong>
                      <span>by {validationResult.details.artist}</span>
                      <span>{Math.floor(validationResult.details.duration / 60)}:{String(validationResult.details.duration % 60).padStart(2, '0')}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {errors.musicId && (
              <div className="error-message">{errors.musicId}</div>
            )}
            
            <div className="option-help">
              <p>Enter a valid TikTok Music ID. We'll validate it before submission.</p>
              <p className="help-note">
                <small>Example format: 1234567890123456789</small>
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Option B: Upload/Custom Music */}
      <div className="music-option">
        <label className={disabled ? 'disabled' : ''}>
          <input
            type="radio"
            name="musicOption"
            value="upload"
            checked={formData.musicOption === 'upload'}
            onChange={(e) => handleMusicOptionChange(e.target.value)}
            disabled={disabled}
          />
          Upload Custom Music
        </label>
        
        {formData.musicOption === 'upload' && (
          <div className="option-details">
            {!uploadStatus || uploadStatus.status === 'IDLE' ? (
              <div className="upload-simulation">
                <p>Upload your own audio file (simulated for demo)</p>
                <button 
                  type="button"
                  className="upload-btn"
                  onClick={simulateUpload}
                  disabled={isUploading || disabled}
                >
                  {isUploading ? 'Uploading...' : 'Simulate Upload'}
                </button>
                <p className="upload-note">
                  <small>Note: This simulates the upload process. No actual file is uploaded.</small>
                </p>
              </div>
            ) : (
              <div className="upload-status">
                <div className="status-header">
                  <span className={`status-indicator ${uploadStatus.status.toLowerCase()}`}>
                    {uploadStatus.status === 'UPLOADING' ? '📤' :
                     uploadStatus.status === 'PROCESSING' ? '⏳' :
                     uploadStatus.status === 'SUCCESS' ? '✅' : '❌'}
                  </span>
                  <span className="status-message">{uploadStatus.message}</span>
                </div>
                
                {uploadStatus.status === 'UPLOADING' && (
                  <div className="upload-progress">
                    <div 
                      className="progress-bar"
                      style={{ width: `${uploadProgress}%` }}
                    />
                    <span className="progress-text">{Math.round(uploadProgress)}%</span>
                  </div>
                )}
                
                {uploadStatus.status === 'SUCCESS' && uploadStatus.musicId && (
                  <div className="success-details">
                    <div className="music-id-display">
                      <strong>Music ID:</strong> {uploadStatus.musicId}
                    </div>
                    <p className="success-note">
                      Your music is ready to use in the ad.
                    </p>
                  </div>
                )}
                
                {uploadStatus.status === 'FAILED' && (
                  <button
                    type="button"
                    onClick={simulateUpload}
                    className="retry-btn"
                    disabled={disabled}
                  >
                    Try Again
                  </button>
                )}
              </div>
            )}
            
            {formData.uploadedMusicId && (
              <input
                type="hidden"
                name="uploadedMusicId"
                value={formData.uploadedMusicId}
              />
            )}
          </div>
        )}
      </div>

      {/* Option C: No Music */}
      <div className="music-option">
        <label className={disabled || !isNoMusicAllowed ? 'disabled' : ''}>
          <input
            type="radio"
            name="musicOption"
            value="none"
            checked={formData.musicOption === 'none'}
            onChange={(e) => handleMusicOptionChange(e.target.value)}
            disabled={disabled || !isNoMusicAllowed}
          />
          No Music
          {!isNoMusicAllowed && (
            <span className="restriction-note">
              (Only available for Traffic objective)
            </span>
          )}
        </label>
        
        {formData.musicOption === 'none' && !isNoMusicAllowed && (
          <div className="error-message">
            ❌ "No Music" is not allowed for Conversions objective. 
            Please select a music option.
          </div>
        )}
        
        {formData.musicOption === 'none' && isNoMusicAllowed && (
          <div className="option-help">
            <p>The ad will be created without background music.</p>
          </div>
        )}
      </div>

      {/* Validation Rules Display */}
      <div className="music-rules">
        <h4>Music Selection Rules:</h4>
        <ul>
          <li className={isNoMusicAllowed ? 'rule-valid' : 'rule-invalid'}>
            {isNoMusicAllowed ? '✅' : '❌'} "No Music" allowed for {formData.objective} objective
          </li>
          <li className={formData.objective === 'CONVERSIONS' ? 'rule-valid' : 'rule-invalid'}>
            {formData.objective === 'CONVERSIONS' ? '⚠️' : '✅'} Music {formData.objective === 'CONVERSIONS' ? 'required' : 'optional'} for {formData.objective} objective
          </li>
          <li>✅ Music ID must be validated before submission</li>
          <li>✅ Custom music uploads take 2-5 minutes to process</li>
        </ul>
      </div>
    </div>
  );
};

export default MusicSelector;