import axios from 'axios';
import apiClient, { handleApiError } from './apiInterceptor';
import { getErrorDescription } from './mockApi';

const USE_MOCK_API = process.env.REACT_APP_USE_MOCK_API === 'true';
const MOCK_DELAY = parseInt(process.env.REACT_APP_MOCK_API_DELAY) || 500;

// Helper function to simulate delay for mock API
const simulateDelay = () => {
  if (USE_MOCK_API) {
    return new Promise(resolve => 
      setTimeout(resolve, Math.random() * MOCK_DELAY + MOCK_DELAY)
    );
  }
  return Promise.resolve();
};

// ========== AD ACCOUNTS ==========
export const getAdAccounts = async (accessToken) => {
  if (USE_MOCK_API) {
    await simulateDelay();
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
  }

  try {
    const response = await apiClient.get('/advertiser/info', {
      headers: {
        'Access-Token': accessToken
      },
      params: {
        fields: JSON.stringify(['advertiser_id', 'advertiser_name', 'status', 'currency', 'timezone'])
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('Get ad accounts error:', error);
    throw handleApiError(error);
  }
};

// ========== MUSIC VALIDATION ==========
export const validateMusicId = async (musicId, accessToken, advertiserId) => {
  if (USE_MOCK_API) {
    await simulateDelay();
    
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
    
    // Success response
    return {
      code: 0,
      message: 'OK',
      data: {
        music_id: musicId,
        title: `Mock Song ${Math.floor(Math.random() * 1000)}`,
        artist: 'Mock Artist',
        duration: Math.floor(Math.random() * 60) + 15,
        cover_url: 'https://p16-va.tiktokcdn.com/img/musically-maliva-obj/example.jpg',
        is_available_for_ads: true,
        validation_status: 'VALID'
      }
    };
  }

  try {
    // TikTok API endpoint for music validation
    const response = await apiClient.post('/creative/tools/music/check', {
      advertiser_id: advertiserId,
      music_ids: [musicId]
    }, {
      headers: {
        'Access-Token': accessToken
      }
    });
    
    const result = response.data.data.list[0];
    
    if (result.status !== 'VALID') {
      throw new Error('MUSIC_ID_INVALID');
    }
    
    return response.data;
  } catch (error) {
    console.error('Validate music error:', error);
    
    // Check for specific TikTok error codes
    if (error.response?.data?.code === 40002) {
      throw new Error('MUSIC_ID_INVALID');
    } else if (error.response?.data?.code === 40003) {
      throw new Error('GEO_RESTRICTED');
    } else if (error.response?.data?.code === 40100) {
      throw new Error('TOKEN_EXPIRED');
    }
    
    throw handleApiError(error);
  }
};

// ========== MUSIC UPLOAD ==========
export const uploadCustomMusic = async (fileData, accessToken, advertiserId) => {
  if (USE_MOCK_API) {
    await simulateDelay();
    
    // Simulate upload with 20% failure rate
    if (Math.random() < 0.2) {
      throw new Error('MUSIC_UPLOAD_FAILED');
    }
    
    // Generate mock music ID
    const mockId = 'UPLOAD_' + Date.now().toString(36) + Math.random().toString(36).substr(2, 5).toUpperCase();
    
    return {
      code: 0,
      message: 'OK',
      data: {
        music_id: mockId,
        upload_id: 'UPLOAD_' + Date.now(),
        status: 'PROCESSING',
        estimated_processing_time: '2-5 minutes'
      }
    };
  }

  try {
    // Note: Real TikTok music upload requires file upload to their storage first
    // This is a simplified version
    const response = await apiClient.post('/creative/tools/music/upload', {
      advertiser_id: advertiserId,
      file_name: fileData.name,
      file_size: fileData.size,
      file_type: fileData.type
    }, {
      headers: {
        'Access-Token': accessToken
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('Upload music error:', error);
    
    if (error.response?.data?.code === 40005) {
      throw new Error('MUSIC_UPLOAD_FAILED');
    } else if (error.response?.data?.code === 40003) {
      throw new Error('GEO_RESTRICTED');
    }
    
    throw handleApiError(error);
  }
};

// ========== CHECK UPLOAD STATUS ==========
export const checkMusicUploadStatus = async (uploadId, accessToken) => {
  if (USE_MOCK_API) {
    await simulateDelay();
    
    const statuses = ['PROCESSING', 'SUCCESS', 'FAILED'];
    const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
    
    return {
      code: 0,
      message: 'OK',
      data: {
        upload_id: uploadId,
        status: randomStatus,
        progress: randomStatus === 'PROCESSING' ? Math.floor(Math.random() * 100) : 100,
        music_id: randomStatus === 'SUCCESS' ? 'MUSIC_' + Date.now().toString(36) : null,
        error_message: randomStatus === 'FAILED' ? 'Audio processing failed. Please try again.' : null
      }
    };
  }

  try {
    const response = await apiClient.get(`/creative/tools/music/upload/status/${uploadId}`, {
      headers: {
        'Access-Token': accessToken
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('Check upload status error:', error);
    throw handleApiError(error);
  }
};

// ========== CREATE AD CREATIVE ==========
export const createAdCreative = async (adData, accessToken) => {
  if (USE_MOCK_API) {
    await simulateDelay(1500);
    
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
    if (Math.random() < 0.05) {
      throw new Error('RATE_LIMITED');
    }
    
    // Simulate service unavailable
    if (Math.random() < 0.03) {
      throw new Error('SERVICE_UNAVAILABLE');
    }
    
    // Success response
    return {
      code: 0,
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
  }

  try {
    // Map our form data to TikTok API structure
    const tiktokAdData = {
      advertiser_id: adData.advertiserId,
      campaign_name: adData.campaignName,
      objective_type: adData.objective === 'Traffic' ? 'TRAFFIC' : 'CONVERSIONS',
      ad_text: adData.adText,
      call_to_action: adData.cta.toUpperCase().replace(' ', '_'),
      status: 'AD_STATUS_DELIVERY_OK'
    };

    // Add music based on selection
    if (adData.musicOption === 'existing' && adData.musicId) {
      tiktokAdData.music_id = adData.musicId;
    } else if (adData.musicOption === 'upload' && adData.uploadedMusicId) {
      tiktokAdData.music_id = adData.uploadedMusicId;
    }
    // If musicOption is 'none', don't include music_id (only valid for TRAFFIC)

    const response = await apiClient.post('/ad/create', tiktokAdData, {
      headers: {
        'Access-Token': accessToken,
        'Content-Type': 'application/json'
      }
    });

    // Check TikTok-specific error codes
    if (response.data.code !== 0) {
      const errorCode = response.data.code;
      switch (errorCode) {
        case 40001:
          throw new Error('INVALID_OBJECTIVE');
        case 40002:
          throw new Error('MUSIC_ID_INVALID');
        case 40003:
          throw new Error('GEO_RESTRICTED');
        case 40004:
          throw new Error('AD_TEXT_VIOLATION');
        case 40005:
          throw new Error('CAMPAIGN_NAME_EXISTS');
        case 40100:
          throw new Error('TOKEN_EXPIRED');
        case 40101:
          throw new Error('INSUFFICIENT_PERMISSIONS');
        case 40301:
          throw new Error('GEO_RESTRICTED');
        case 42900:
          throw new Error('RATE_LIMITED');
        case 50000:
          throw new Error('SERVICE_UNAVAILABLE');
        default:
          throw new Error(`TIKTOK_ERROR_${errorCode}`);
      }
    }

    return response.data;
  } catch (error) {
    console.error('Create ad error:', error);
    
    // If error already has a message from our mapping, re-throw it
    if (error.message.startsWith('TIKTOK_ERROR_') || 
        ['MUSIC_ID_INVALID', 'GEO_RESTRICTED', 'TOKEN_EXPIRED'].includes(error.message)) {
      throw error;
    }
    
    throw handleApiError(error);
  }
};

// ========== GET CAMPAIGN OBJECTIVES ==========
export const getCampaignObjectives = async (accessToken, advertiserId) => {
  if (USE_MOCK_API) {
    await simulateDelay();
    return {
      code: 0,
      data: {
        list: [
          { objective: 'TRAFFIC', objective_name: 'Website Traffic' },
          { objective: 'CONVERSIONS', objective_name: 'Conversions' },
          { objective: 'AWARENESS', objective_name: 'Brand Awareness' },
          { objective: 'ENGAGEMENT', objective_name: 'Engagement' }
        ]
      }
    };
  }

  try {
    const response = await apiClient.get('/campaign/objective/list', {
      headers: {
        'Access-Token': accessToken
      },
      params: {
        advertiser_id: advertiserId
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('Get objectives error:', error);
    throw handleApiError(error);
  }
};

// ========== GET AVAILABLE CTAs ==========
export const getAvailableCTAs = async (accessToken, advertiserId, objective) => {
  if (USE_MOCK_API) {
    await simulateDelay();
    const ctas = {
      TRAFFIC: ['LEARN_MORE', 'SHOP_NOW', 'SIGN_UP', 'DOWNLOAD', 'WATCH_MORE'],
      CONVERSIONS: ['SHOP_NOW', 'SIGN_UP', 'CONTACT_US', 'BOOK_NOW', 'GET_QUOTE']
    };
    
    return {
      code: 0,
      data: {
        list: ctas[objective] || ctas.TRAFFIC
      }
    };
  }

  try {
    const response = await apiClient.get('/creative/tools/cta/list', {
      headers: {
        'Access-Token': accessToken
      },
      params: {
        advertiser_id: advertiserId,
        objective_type: objective
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('Get CTAs error:', error);
    throw handleApiError(error);
  }
};

// ========== VALIDATE AD TEXT ==========
export const validateAdText = async (adText, accessToken, advertiserId) => {
  if (USE_MOCK_API) {
    await simulateDelay();
    
    if (adText.toLowerCase().includes('violation')) {
      return {
        code: 40004,
        message: 'Ad text violates TikTok policies'
      };
    }
    
    return {
      code: 0,
      message: 'OK',
      data: {
        is_valid: true,
        violations: []
      }
    };
  }

  try {
    const response = await apiClient.post('/creative/tools/text/check', {
      advertiser_id: advertiserId,
      text: adText
    }, {
      headers: {
        'Access-Token': accessToken
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('Validate ad text error:', error);
    throw handleApiError(error);
  }
};

// ========== GET AD PREVIEW ==========
export const getAdPreview = async (creativeId, accessToken, advertiserId) => {
  if (USE_MOCK_API) {
    await simulateDelay();
    return {
      code: 0,
      data: {
        preview_url: `https://ads.tiktok.com/creative_preview/${creativeId}`,
        thumbnail_url: `https://p16-ads.tiktok.com/obj/preview_${Date.now()}.jpg`,
        status: 'READY'
      }
    };
  }

  try {
    const response = await apiClient.get(`/creative/preview/${creativeId}`, {
      headers: {
        'Access-Token': accessToken
      },
      params: {
        advertiser_id: advertiserId
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('Get ad preview error:', error);
    throw handleApiError(error);
  }
};

// ========== ERROR HANDLER ==========
export const handleTikTokError = (error) => {
  const errorMessage = error.message || error.toString();
  
  // If it's already a mapped error, return it
  if (getErrorDescription(errorMessage)) {
    return {
      title: 'Error',
      message: getErrorDescription(errorMessage),
      type: 'error'
    };
  }
  
  // Handle axios errors
  if (error.response) {
    const status = error.response.status;
    const tiktokErrorCode = error.response.data?.code;
    
    switch (status) {
      case 400:
        if (tiktokErrorCode === 40003) {
          return {
            title: 'Geo Restriction',
            message: 'This action is not available in your region.',
            type: 'error'
          };
        }
        return {
          title: 'Bad Request',
          message: 'Please check your input and try again.',
          type: 'error'
        };
      
      case 401:
        return {
          title: 'Session Expired',
          message: 'Your session has expired. Please reconnect your account.',
          type: 'error'
        };
      
      case 403:
        return {
          title: 'Access Denied',
          message: 'You don\'t have permission to perform this action.',
          type: 'error'
        };
      
      case 429:
        return {
          title: 'Too Many Requests',
          message: 'Please wait a moment before trying again.',
          type: 'warning'
        };
      
      default:
        return {
          title: 'API Error',
          message: error.response.data?.message || 'An unexpected error occurred.',
          type: 'error'
        };
    }
  }
  
  // Network errors
  if (error.request) {
    return {
      title: 'Network Error',
      message: 'Unable to connect to TikTok. Please check your internet connection.',
      type: 'error'
    };
  }
  
  // Unknown errors
  return {
    title: 'Error',
    message: errorMessage,
    type: 'error'
  };
};