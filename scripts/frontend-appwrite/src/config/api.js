import axios from 'axios';

// API Configuration
// Auto-detect: production uses same origin, development uses localhost:3001
const getApiUrl = () => {
  // If explicit env var is set, use it
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  
  // In production (opstop.org), use same origin with /api prefix
  if (window.location.hostname === 'opstop.org' || window.location.hostname === 'www.opstop.org') {
    return `${window.location.origin}/api`;
  }
  
  // In development, use localhost:3001/api
  return 'http://localhost:3001/api';
};

const API_BASE_URL = getApiUrl();

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor - Add auth token if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Handle 401 - Unauthorized
    // Only redirect if it's a token expiration issue, not login errors
    if (error.response?.status === 401) {
      const errorCode = error.response?.data?.error?.code;
      
      // Don't redirect on login errors - let the component handle them
      if (errorCode === 'INVALID_CREDENTIALS' || errorCode === 'GOOGLE_ACCOUNT_ONLY') {
        return Promise.reject(error);
      }
      
      // Only redirect for token expiration/auth issues
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      localStorage.removeItem('userProfile');
      // Redirect to home (landing page will show login modal)
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

export default api;
export { API_BASE_URL };
