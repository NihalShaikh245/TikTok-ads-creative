import React, { useState, useEffect } from 'react';
import MediaUpload from './MediaUpload';
import LoadingSpinner from './LoadingSpinner';

const MediaLibrary = ({ accessToken, advertiserId, onError }) => {
  const [mediaItems, setMediaItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState('images'); // images, videos, all
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItems, setSelectedItems] = useState([]);
  const [uploadingType, setUploadingType] = useState(null); // null, 'image', 'video'

  useEffect(() => {
    fetchMediaLibrary();
  }, [advertiserId]);

  const fetchMediaLibrary = async () => {
    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Generate mock media items
      const mockMedia = generateMockMedia();
      setMediaItems(mockMedia);
    } catch (error) {
      console.error('Fetch media library error:', error);
      onError({
        title: 'Media Library Error',
        message: 'Failed to load media library. Please try again.',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const generateMockMedia = () => {
    const types = ['image', 'video'];
    const statuses = ['APPROVED', 'PENDING', 'REJECTED'];
    const categories = ['Product', 'Lifestyle', 'UGC', 'Tutorial', 'Entertainment'];
    
    return Array.from({ length: 12 }, (_, i) => ({
      id: `MEDIA_${Date.now()}_${i}`,
      type: types[i % 2],
      url: `https://p16-ads.tiktok.com/obj/preview_${Date.now() + i}.jpg`,
      fileName: `creative_${i + 1}.${i % 2 === 0 ? 'jpg' : 'mp4'}`,
      fileSize: i % 2 === 0 ? (Math.random() * 2000 + 500) : (Math.random() * 10000 + 1000),
      dimensions: i % 2 === 0 ? '1080x1920' : '1080x1920',
      duration: i % 2 === 0 ? null : Math.floor(Math.random() * 60) + 15,
      status: statuses[i % 3],
      category: categories[i % 5],
      uploadDate: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      usedInCampaigns: Math.floor(Math.random() * 5),
      performanceScore: Math.floor(Math.random() * 100)
    }));
  };

  const handleUploadComplete = (mediaData) => {
    const newItem = {
      id: mediaData.mediaId,
      type: mediaData.fileType.startsWith('image') ? 'image' : 'video',
      url: mediaData.url,
      fileName: mediaData.fileName,
      fileSize: mediaData.fileSize,
      dimensions: mediaData.dimensions,
      duration: mediaData.duration,
      status: 'PENDING',
      category: 'Uncategorized',
      uploadDate: new Date(),
      usedInCampaigns: 0,
      performanceScore: null
    };
    
    setMediaItems(prev => [newItem, ...prev]);
    setUploadingType(null);
    
    onError({
      title: 'Media Added',
      message: 'Media has been added to your library and is pending review.',
      type: 'success'
    });
  };

  const handleSelectItem = (itemId) => {
    setSelectedItems(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const handleSelectAll = () => {
    const filteredItems = filterMediaItems();
    if (selectedItems.length === filteredItems.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(filteredItems.map(item => item.id));
    }
  };

  const handleDeleteSelected = () => {
    if (selectedItems.length === 0) return;
    
    if (window.confirm(`Delete ${selectedItems.length} selected item(s)?`)) {
      setMediaItems(prev => prev.filter(item => !selectedItems.includes(item.id)));
      setSelectedItems([]);
      
      onError({
        title: 'Media Deleted',
        message: `${selectedItems.length} item(s) have been removed from your library.`,
        type: 'success'
      });
    }
  };

  const filterMediaItems = () => {
    let filtered = mediaItems;
    
    // Filter by type
    if (selectedTab !== 'all') {
      filtered = filtered.filter(item => item.type === selectedTab);
    }
    
    // Filter by search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.fileName.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.status.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'APPROVED': return '#28a745';
      case 'PENDING': return '#ffc107';
      case 'REJECTED': return '#dc3545';
      default: return '#6c757d';
    }
  };

  const filteredItems = filterMediaItems();

  return (
    <div className="media-library">
      <div className="library-header">
        <h2>Media Library</h2>
        <div className="header-actions">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search media..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <span className="search-icon">🔍</span>
          </div>
          
          <div className="upload-buttons">
            <button
              className="upload-btn image"
              onClick={() => setUploadingType('image')}
            >
              + Upload Image
            </button>
            <button
              className="upload-btn video"
              onClick={() => setUploadingType('video')}
            >
              + Upload Video
            </button>
          </div>
        </div>
      </div>

      {/* Upload Area */}
      {uploadingType && (
        <div className="upload-section">
          <div className="upload-header">
            <h3>Upload {uploadingType === 'image' ? 'Image' : 'Video'}</h3>
            <button
              className="close-upload"
              onClick={() => setUploadingType(null)}
            >
              ✕
            </button>
          </div>
          <MediaUpload
            type={uploadingType}
            onUploadComplete={handleUploadComplete}
            onError={onError}
          />
        </div>
      )}

      {/* Bulk Actions */}
      {selectedItems.length > 0 && (
        <div className="bulk-actions-bar">
          <div className="bulk-info">
            <span>{selectedItems.length} item(s) selected</span>
          </div>
          <div className="bulk-buttons">
            <button className="bulk-btn delete" onClick={handleDeleteSelected}>
              🗑️ Delete Selected
            </button>
            <button className="bulk-btn tag">
              🏷️ Add Tags
            </button>
            <button className="bulk-btn move">
              📁 Move to Folder
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="media-tabs">
        <button
          className={`tab ${selectedTab === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedTab('all')}
        >
          All Media ({mediaItems.length})
        </button>
        <button
          className={`tab ${selectedTab === 'images' ? 'active' : ''}`}
          onClick={() => setSelectedTab('images')}
        >
          Images ({mediaItems.filter(m => m.type === 'image').length})
        </button>
        <button
          className={`tab ${selectedTab === 'videos' ? 'active' : ''}`}
          onClick={() => setSelectedTab('videos')}
        >
          Videos ({mediaItems.filter(m => m.type === 'video').length})
        </button>
        <button
          className="tab refresh"
          onClick={fetchMediaLibrary}
        >
          🔄 Refresh
        </button>
      </div>

      {/* Media Grid */}
      {isLoading ? (
        <div className="library-loading">
          <LoadingSpinner size="large" />
          <p>Loading media library...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="empty-library">
          <div className="empty-icon">🖼️</div>
          <h3>No media found</h3>
          <p>{searchQuery ? 'Try a different search term' : 'Upload your first creative to get started'}</p>
          <button
            className="upload-cta"
            onClick={() => setUploadingType('image')}
          >
            + Upload Media
          </button>
        </div>
      ) : (
        <div className="media-grid">
          <div className="grid-header">
            <label className="select-all">
              <input
                type="checkbox"
                checked={selectedItems.length === filteredItems.length && filteredItems.length > 0}
                onChange={handleSelectAll}
              />
              Select All
            </label>
            <span className="items-count">
              Showing {filteredItems.length} of {mediaItems.length} items
            </span>
          </div>
          
          <div className="grid-content">
            {filteredItems.map(item => (
              <div
                key={item.id}
                className={`media-card ${selectedItems.includes(item.id) ? 'selected' : ''}`}
                onClick={() => handleSelectItem(item.id)}
              >
                <div className="card-selector">
                  <input
                    type="checkbox"
                    checked={selectedItems.includes(item.id)}
                    onChange={() => handleSelectItem(item.id)}
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
                
                <div className="card-preview">
                  {item.type === 'image' ? (
                    <img src={item.url} alt={item.fileName} />
                  ) : (
                    <div className="video-preview">
                      <div className="video-icon">🎬</div>
                      <div className="video-duration">{item.duration}s</div>
                    </div>
                  )}
                  
                  <div className="card-overlay">
                    <button className="overlay-btn quick-view">
                      👁️ Quick View
                    </button>
                    <button className="overlay-btn use-in-ad">
                      ➕ Use in Ad
                    </button>
                  </div>
                </div>
                
                <div className="card-details">
                  <div className="card-header">
                    <h4 className="file-name" title={item.fileName}>
                      {item.fileName.length > 20
                        ? item.fileName.substring(0, 20) + '...'
                        : item.fileName}
                    </h4>
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(item.status) }}
                    >
                      {item.status}
                    </span>
                  </div>
                  
                  <div className="card-meta">
                    <div className="meta-item">
                      <span className="meta-label">Type:</span>
                      <span className="meta-value">{item.type.toUpperCase()}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Size:</span>
                      <span className="meta-value">{formatFileSize(item.fileSize)}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Dimensions:</span>
                      <span className="meta-value">{item.dimensions}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Uploaded:</span>
                      <span className="meta-value">{formatDate(item.uploadDate)}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Category:</span>
                      <span className="meta-value">{item.category}</span>
                    </div>
                    <div className="meta-item">
                      <span className="meta-label">Used in:</span>
                      <span className="meta-value">{item.usedInCampaigns} campaigns</span>
                    </div>
                  </div>
                  
                  {item.performanceScore !== null && (
                    <div className="performance-meter">
                      <div className="meter-label">Performance Score</div>
                      <div className="meter-bar">
                        <div
                          className="meter-fill"
                          style={{ width: `${item.performanceScore}%` }}
                        />
                      </div>
                      <div className="meter-score">{item.performanceScore}/100</div>
                    </div>
                  )}
                </div>
                
                <div className="card-actions">
                  <button className="action-btn edit" title="Edit">
                    ✏️
                  </button>
                  <button className="action-btn download" title="Download">
                    ⬇️
                  </button>
                  <button className="action-btn delete" title="Delete">
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Library Stats */}
      {!isLoading && mediaItems.length > 0 && (
        <div className="library-stats">
          <div className="stat-card">
            <div className="stat-value">{mediaItems.length}</div>
            <div className="stat-label">Total Media</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">
              {mediaItems.filter(m => m.type === 'image').length}
            </div>
            <div className="stat-label">Images</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">
              {mediaItems.filter(m => m.type === 'video').length}
            </div>
            <div className="stat-label">Videos</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">
              {mediaItems.filter(m => m.status === 'APPROVED').length}
            </div>
            <div className="stat-label">Approved</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">
              {mediaItems.filter(m => m.usedInCampaigns > 0).length}
            </div>
            <div className="stat-label">In Use</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">
              {formatFileSize(mediaItems.reduce((sum, item) => sum + item.fileSize, 0))}
            </div>
            <div className="stat-label">Total Size</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MediaLibrary;