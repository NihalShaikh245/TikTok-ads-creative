import React, { useState, useRef } from 'react';
import LoadingSpinner from './LoadingSpinner';

const MediaUpload = ({ 
  type = 'image', 
  onUploadComplete, 
  onError, 
  maxSize = 5 * 1024 * 1024, // 5MB default
  disabled = false 
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [fileInfo, setFileInfo] = useState(null);
  const fileInputRef = useRef(null);

  const supportedTypes = type === 'image' 
    ? process.env.REACT_APP_SUPPORTED_IMAGE_TYPES.split(',')
    : process.env.REACT_APP_SUPPORTED_VIDEO_TYPES.split(',');

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    if (!supportedTypes.includes(file.type)) {
      onError({
        title: 'Invalid File Type',
        message: `Please upload a ${type} file (${supportedTypes.join(', ')})`,
        type: 'error'
      });
      return;
    }

    // Validate file size
    if (file.size > maxSize) {
      const maxSizeMB = (maxSize / (1024 * 1024)).toFixed(1);
      onError({
        title: 'File Too Large',
        message: `File must be less than ${maxSizeMB}MB`,
        type: 'error'
      });
      return;
    }

    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewUrl(e.target.result);
      setFileInfo({
        name: file.name,
        size: formatFileSize(file.size),
        type: file.type,
        lastModified: new Date(file.lastModified).toLocaleDateString()
      });
    };
    reader.readAsDataURL(file);

    // Start upload
    handleUpload(file);
  };

  const handleUpload = async (file) => {
    setIsUploading(true);
    setUploadProgress(0);

    // Simulate upload progress (in real app, this would be actual upload)
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        const increment = Math.random() * 20;
        const newProgress = prev + increment;
        if (newProgress >= 100) {
          clearInterval(progressInterval);
          completeUpload(file);
          return 100;
        }
        return newProgress;
      });
    }, 200);

    // In a real implementation, you would:
    // 1. Get upload URL from TikTok API
    // 2. Upload file to that URL
    // 3. Get back media ID
    // 4. Pass media ID to parent
  };

  const completeUpload = (file) => {
    setTimeout(() => {
      // Generate mock media ID
      const mockMediaId = `${type.toUpperCase()}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      setIsUploading(false);
      
      // Call parent callback with media data
      onUploadComplete({
        mediaId: mockMediaId,
        url: previewUrl,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        dimensions: type === 'image' ? '1080x1920' : '1080x1920',
        duration: type === 'video' ? '15s' : null
      });

      onError({
        title: 'Upload Complete',
        message: `${type.charAt(0).toUpperCase() + type.slice(1)} uploaded successfully!`,
        type: 'success'
      });
    }, 500);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (disabled) return;
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const event = { target: { files } };
      handleFileSelect(event);
    }
  };

  const handleClick = () => {
    if (!disabled && !isUploading) {
      fileInputRef.current.click();
    }
  };

  const handleRetry = () => {
    if (fileInputRef.current.files[0]) {
      handleUpload(fileInputRef.current.files[0]);
    }
  };

  const handleRemove = () => {
    setPreviewUrl(null);
    setFileInfo(null);
    setUploadProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="media-upload">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept={supportedTypes.join(',')}
        style={{ display: 'none' }}
        disabled={disabled || isUploading}
      />

      {!previewUrl ? (
        <div
          className={`upload-area ${disabled ? 'disabled' : ''} ${isUploading ? 'uploading' : ''}`}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={handleClick}
        >
          {isUploading ? (
            <div className="upload-progress-container">
              <LoadingSpinner size="medium" />
              <div className="progress-text">Uploading... {Math.round(uploadProgress)}%</div>
              <div className="progress-bar">
                <div 
                  className="progress-fill"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="upload-prompt">
              <div className="upload-icon">
                {type === 'image' ? '🖼️' : '🎬'}
              </div>
              <h3>Upload {type === 'image' ? 'Image' : 'Video'}</h3>
              <p className="upload-instructions">
                Drag & drop or click to browse
              </p>
              <p className="upload-requirements">
                Max size: {(maxSize / (1024 * 1024)).toFixed(0)}MB • 
                Supported: {supportedTypes.map(t => t.split('/')[1]).join(', ')}
              </p>
              {type === 'image' && (
                <p className="dimension-note">
                  Recommended: 1080×1920 (9:16 aspect ratio)
                </p>
              )}
              {type === 'video' && (
                <p className="dimension-note">
                  Recommended: 1080×1920 • 15-60 seconds
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="media-preview">
          <div className="preview-header">
            <h3>{type === 'image' ? 'Image' : 'Video'} Preview</h3>
            {!disabled && (
              <button
                type="button"
                onClick={handleRemove}
                className="remove-btn"
                disabled={isUploading}
              >
                Remove
              </button>
            )}
          </div>
          
          <div className="preview-content">
            {type === 'image' ? (
              <img 
                src={previewUrl} 
                alt="Preview" 
                className="image-preview"
              />
            ) : (
              <video 
                src={previewUrl} 
                controls 
                className="video-preview"
              />
            )}
          </div>
          
          {fileInfo && (
            <div className="file-info">
              <div className="info-row">
                <span className="info-label">File Name:</span>
                <span className="info-value">{fileInfo.name}</span>
              </div>
              <div className="info-row">
                <span className="info-label">File Size:</span>
                <span className="info-value">{fileInfo.size}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Type:</span>
                <span className="info-value">{fileInfo.type}</span>
              </div>
              {type === 'video' && (
                <div className="info-row">
                  <span className="info-label">Duration:</span>
                  <span className="info-value">15 seconds (simulated)</span>
                </div>
              )}
            </div>
          )}
          
          {isUploading && (
            <div className="upload-status">
              <LoadingSpinner size="small" />
              <span>Processing... {Math.round(uploadProgress)}%</span>
            </div>
          )}
          
          {!isUploading && uploadProgress === 100 && (
            <div className="upload-success">
              <span className="success-icon">✅</span>
              <span>Ready to use in ad</span>
            </div>
          )}
        </div>
      )}
      
      {isUploading && uploadProgress < 100 && (
        <button
          type="button"
          onClick={handleRetry}
          className="retry-btn"
          disabled={disabled}
        >
          Retry Upload
        </button>
      )}
    </div>
  );
};

export default MediaUpload;