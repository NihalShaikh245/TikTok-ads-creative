import axios from 'axios';
import { refreshAccessToken } from './tiktokAuth';

// Create axios instance with interceptors
const apiClient = axios.create({
  baseURL: process.env.REACT_APP_TIKTOK_API_BASE,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  }
});

// Request interceptor to add token
apiClient.interceptors.request.use(
  async (config) => {
    const token = localStorage.getItem('tiktok_access_token');
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token expiration
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // If error is 401 and we haven't tried to refresh yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        // Attempt to refresh token
        const newToken = await refreshAccessToken();
        
        // Update the authorization header
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        
        // Retry the original request
        return apiClient(originalRequest);
      } catch (refreshError) {
        // Refresh failed, clear tokens and redirect to login
        localStorage.removeItem('tiktok_access_token');
        localStorage.removeItem('tiktok_refresh_token');
        localStorage.removeItem('tiktok_token_expires');
        
        // Redirect to home page to trigger re-auth
        window.location.href = '/';
        return Promise.reject(refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);

// Helper function to handle API errors consistently
export const handleApiError = (error) => {
  console.error('API Error:', error);
  
  if (error.response) {
    // Server responded with error status
    const status = error.response.status;
    const data = error.response.data;
    
    switch (status) {
      case 400:
        return {
          title: 'Bad Request',
          message: data.message || 'Please check your input and try again.',
          type: 'error'
        };
      
      case 401:
        return {
          title: 'Session Expired',
          message: 'Your session has expired. Please reconnect your account.',
          type: 'error'
        };
      
      case 403:
        if (data.code === 40003) { // TikTok-specific geo-restriction code
          return {
            title: 'Geo Restriction',
            message: 'This feature is not available in your region.',
            type: 'error'
          };
        }
        return {
          title: 'Access Denied',
          message: 'You don\'t have permission to perform this action.',
          type: 'error'
        };
      
      case 404:
        return {
          title: 'Not Found',
          message: 'The requested resource was not found.',
          type: 'error'
        };
      
      case 429:
        return {
          title: 'Too Many Requests',
          message: 'Please wait a moment before trying again.',
          type: 'warning'
        };
      
      case 500:
      case 502:
      case 503:
      case 504:
        return {
          title: 'Service Unavailable',
          message: 'TikTok API is currently unavailable. Please try again later.',
          type: 'error'
        };
      
      default:
        return {
          title: 'API Error',
          message: data.message || 'An unexpected error occurred.',
          type: 'error'
        };
    }
  } else if (error.request) {
    // Request was made but no response received
    return {
      title: 'Network Error',
      message: 'Unable to connect to TikTok. Please check your internet connection.',
      type: 'error'
    };
  } else {
    // Something else happened
    return {
      title: 'Error',
      message: error.message || 'An unexpected error occurred.',
      type: 'error'
    };
  }
};

// Export configured axios instance
export default apiClient;