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

// Create axios instance — withCredentials so HttpOnly session cookie is sent same-origin
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json'
  }
});

const AUTH_FLOW_PATHS = [
  '/auth/magic-link',
  '/auth/handoff',
  '/auth/check',
  '/auth/logout',
];

function isAuthFlowRequest(url = '') {
  return AUTH_FLOW_PATHS.some((p) => String(url).includes(p));
}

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
    if (error.response?.status === 401) {
      const errorCode = error.response?.data?.error?.code;
      const url = error.config?.url || '';

      // Never hard-redirect during magic-link / handoff / check — pages handle UX
      if (
        isAuthFlowRequest(url) ||
        errorCode === 'INVALID_CREDENTIALS' ||
        errorCode === 'GOOGLE_ACCOUNT_ONLY' ||
        errorCode === 'INVALID_TOKEN' ||
        errorCode === 'INVALID_HANDOFF' ||
        errorCode === 'USER_ERROR' ||
        errorCode === 'USER_NOT_FOUND' ||
        errorCode === 'EMAIL_EXISTS' ||
        errorCode === 'VALIDATION_ERROR' ||
        errorCode === 'PASSWORD_AUTH_DISABLED'
      ) {
        return Promise.reject(error);
      }

      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      localStorage.removeItem('userProfile');
      try {
        localStorage.removeItem('opstop_user');
        localStorage.removeItem('opstop_user_profile');
      } catch (_) {
        /* ignore */
      }
      if (!window.location.pathname.startsWith('/auth/')) {
        window.location.href = '/';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
export { API_BASE_URL };
