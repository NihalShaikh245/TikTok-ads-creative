// Enhanced mock API service with OAuth integration

// Error code to human-readable message mapping
export const getErrorDescription = (errorCode) => {
  const errorMap = {
    // OAuth Errors
    'TOKEN_EXPIRED': 'Your session has expired. Please reconnect your TikTok Ads account.',
    'INVALID_TOKEN': 'Invalid authentication token. Please reconnect your account.',
    'INSUFFICIENT_PERMISSIONS': 'You don\'t have permission to create ads. Please check your TikTok Ads account permissions.',
    'GEO_RESTRICTED': 'This action is not available in your region. Please check your TikTok Ads account settings.',
    
    // Music Errors
    'MUSIC_ID_REQUIRED': 'Music ID is required when using existing music.',
    'MUSIC_ID_INVALID': 'The provided Music ID is invalid or not found. Please check and try again.',
    'MUSIC_ID_BLOCKED': 'This music is not available for commercial use.',
    'MUSIC_UPLOAD_FAILED': 'Failed to upload music. Please try again or use a different audio file.',
    
    // Ad Creation Errors
    'NO_MUSIC_FOR_CONVERSIONS': '"No Music" option is not allowed for Conversions objective. Please select a music option.',
    'INVALID_OBJECTIVE': 'Invalid objective selected.',
    'CAMPAIGN_NAME_EXISTS': 'A campaign with this name already exists.',
    'AD_TEXT_VIOLATION': 'Ad text violates TikTok\'s advertising policies.',
    
    // System Errors
    'RATE_LIMITED': 'Too many requests. Please wait a moment before trying again.',
    'SERVICE_UNAVAILABLE': 'TikTok Ads service is temporarily unavailable.',
    'INTERNAL_ERROR': 'An internal error occurred. Please try again.',
    
    // Default
    'UNKNOWN_ERROR': 'An unexpected error occurred. Please try again.'
  };
  
  return errorMap[errorCode] || errorMap['UNKNOWN_ERROR'];
};

// Mock API responses with realistic errors
export const validateMusicId = async (musicId, accessToken) => {
  // Simulate API call delay
  await simulateNetworkDelay();
  
  // Check token first
  if (!accessToken || accessToken === 'expired_token') {
    throw new Error('TOKEN_EXPIRED');
  }
  
  if (accessToken === 'no_permission_token') {
    throw new Error('INSUFFICIENT_PERMISSIONS');
  }
  
  if (accessToken === 'geo_blocked_token') {
    throw new Error('GEO_RESTRICTED');
  }
  
  // Mock validation logic
  if (!musicId || musicId.trim() === '') {
    throw new Error('MUSIC_ID_REQUIRED');
  }
  
  if (musicId === 'INVALID_MUSIC_123') {
    throw new Error('MUSIC_ID_INVALID');
  }
  
  if (musicId === 'BLOCKED_MUSIC_456') {
    throw new Error('MUSIC_ID_BLOCKED');
  }
  
  if (musicId === 'GEO_RESTRICTED_MUSIC') {
    throw new Error('GEO_RESTRICTED');
  }
  
  // Simulate random failures (10% chance)
  if (Math.random() < 0.1) {
    throw new Error('SERVICE_UNAVAILABLE');
  }
  
  // Success response
  return {
    valid: true,
    music_id: musicId,
    title: `Mock Song ${Math.floor(Math.random() * 1000)}`,
    artist: 'Mock Artist',
    duration: Math.floor(Math.random() * 60) + 15,
    cover_url: 'https://p16-va.tiktokcdn.com/img/musically-maliva-obj/example.jpg',
    is_available_for_ads: true
  };
};

export const uploadCustomMusic = async (fileData, accessToken) => {
  await simulateNetworkDelay();
  
  // Check token
  if (!accessToken || accessToken === 'expired_token') {
    throw new Error('TOKEN_EXPIRED');
  }
  
  // Simulate upload with 20% failure rate
  if (Math.random() < 0.2) {
    throw new Error('MUSIC_UPLOAD_FAILED');
  }
  
  // Generate mock music ID
  const mockId = 'UPLOAD_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5).toUpperCase();
  
  return {
    success: true,
    music_id: mockId,
    upload_id: 'UPLOAD_' + Date.now(),
    status: 'PROCESSING',
    estimated_processing_time: '2-5 minutes',
    message: 'Your audio is being processed. You can submit the ad once processing is complete.'
  };
};

export const createAdCreative = async (adData, accessToken) => {
  await simulateNetworkDelay(1500);
  
  // Validate token
  if (!accessToken || accessToken === 'expired_token') {
    throw new Error('TOKEN_EXPIRED');
  }
  
  if (accessToken === 'no_permission_token') {
    throw new Error('INSUFFICIENT_PERMISSIONS');
  }
  
  if (accessToken === 'geo_blocked_token') {
    throw new Error('GEO_RESTRICTED');
  }
  
  // Validate music selection based on objective
  if (adData.objective === 'Conversions' && adData.musicOption === 'none') {
    throw new Error('NO_MUSIC_FOR_CONVERSIONS');
  }
  
  // Validate music ID if using existing music
  if (adData.musicOption === 'existing') {
    if (!adData.musicId || adData.musicId.trim() === '') {
      throw new Error('MUSIC_ID_REQUIRED');
    }
    if (adData.musicId === 'INVALID_MUSIC_123') {
      throw new Error('MUSIC_ID_INVALID');
    }
  }
  
  // Simulate policy violation check
  if (adData.adText.toLowerCase().includes('violation')) {
    throw new Error('AD_TEXT_VIOLATION');
  }
  
  // Simulate duplicate campaign name
  if (adData.campaignName.toLowerCase().includes('duplicate')) {
    throw new Error('CAMPAIGN_NAME_EXISTS');
  }
  
  // Simulate geo restriction for certain campaign names
  if (adData.campaignName.toLowerCase().includes('geo block')) {
    throw new Error('GEO_RESTRICTED');
  }
  
  // Simulate rate limiting
  if (Math.random() < 0.05) { // 5% chance
    throw new Error('RATE_LIMITED');
  }
  
  // Simulate service unavailable
  if (Math.random() < 0.03) { // 3% chance
    throw new Error('SERVICE_UNAVAILABLE');
  }
  
  // Success response
  return {
    success: true,
    code: 0, // TikTok success code
    message: 'OK',
    data: {
      ad_id: 'AD_' + Math.random().toString(36).substr(2, 9).toUpperCase(),
      campaign_id: 'CAMPAIGN_' + Math.random().toString(36).substr(2, 9).toUpperCase(),
      creative_id: 'CREATIVE_' + Math.random().toString(36).substr(2, 9).toUpperCase(),
      preview_url: 'https://ads.tiktok.com/creative_preview/' + Math.random().toString(36).substr(2, 9),
      estimated_delivery_time: '1-2 hours',
      review_status: 'PENDING',
      estimated_review_time: '24-48 hours'
    },
    request_id: 'REQ_' + Date.now().toString(36)
  };
};

export const checkMusicUploadStatus = async (uploadId, accessToken) => {
  await simulateNetworkDelay();
  
  const statuses = ['PROCESSING', 'SUCCESS', 'FAILED'];
  const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
  
  return {
    upload_id: uploadId,
    status: randomStatus,
    progress: randomStatus === 'PROCESSING' ? Math.floor(Math.random() * 100) : 100,
    music_id: randomStatus === 'SUCCESS' ? 'MUSIC_' + Date.now().toString(36) : null,
    error_message: randomStatus === 'FAILED' ? 'Audio processing failed. Please try again.' : null
  };
};

// Helper function to simulate network delay
const simulateNetworkDelay = (minDelay = 500, maxDelay = 2000) => {
  const delay = Math.random() * (maxDelay - minDelay) + minDelay;
  return new Promise(resolve => setTimeout(resolve, delay));
};

// Get ad accounts for the authenticated user
export const getAdAccounts = async (accessToken) => {
  await simulateNetworkDelay();
  
  return {
    code: 0,
    message: 'OK',
    data: {
      list: [
        {
          advertiser_id: '1234567890',
          advertiser_name: 'Demo Ad Account 1',
          status: 'STATUS_ENABLE',
          currency: 'USD',
          timezone: 'America/New_York'
        },
        {
          advertiser_id: '0987654321',
          advertiser_name: 'Demo Ad Account 2',
          status: 'STATUS_ENABLE',
          currency: 'EUR',
          timezone: 'Europe/London'
        }
      ],
      page_info: {
        page: 1,
        page_size: 10,
        total_number: 2,
        total_page: 1
      }
    }
  };
};