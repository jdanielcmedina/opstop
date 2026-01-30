import axios from 'axios';

// API Configuration
// Always use production API: opstop.org/api
const getApiUrl = () => {
  // If explicit env var is set, use it (for testing purposes)
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  
  // Always use production API
  return 'https://opstop.org/api';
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

// Helper functions for file URLs
export function getPostFileUrl(filename) {
  if (!filename) return null;
  // If already a full URL, return as is
  if (filename.startsWith('http://') || filename.startsWith('https://')) {
    return filename;
  }
  // If starts with /media, it's already a path
  if (filename.startsWith('/media/')) {
    return `https://opstop.org${filename}`;
  }
  // Otherwise, construct URL from media base
  return `https://opstop.org/media/posts/${filename}`;
}

export function getCommentFileUrl(filename) {
  if (!filename) return null;
  // If already a full URL, return as is
  if (filename.startsWith('http://') || filename.startsWith('https://')) {
    return filename;
  }
  // If starts with /media, it's already a path
  if (filename.startsWith('/media/')) {
    return `https://opstop.org${filename}`;
  }
  // Otherwise, construct URL from media base
  return `https://opstop.org/media/comments/${filename}`;
}

export function getAvatarUrl(filename) {
  if (!filename) return null;
  // If already a full URL, return as is
  if (filename.startsWith('http://') || filename.startsWith('https://')) {
    return filename;
  }
  // If starts with /media, it's already a path
  if (filename.startsWith('/media/')) {
    return `https://opstop.org${filename}`;
  }
  // Otherwise, construct URL from media base
  return `https://opstop.org/media/avatars/${filename}`;
}

export function getSiteUrl() {
  // Always return production URL
  return 'https://opstop.org';
}

export default api;
export { API_BASE_URL };
