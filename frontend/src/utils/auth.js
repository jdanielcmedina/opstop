import { STORAGE_KEYS } from '../config.js';
import { authAPI } from './api.js';
import { account } from '../config/appwrite.js';

let currentUser = null;

// Load user from storage
export const loadUser = () => {
  const stored = localStorage.getItem(STORAGE_KEYS.USER);
  if (stored) {
    try {
      currentUser = JSON.parse(stored);
      return currentUser;
    } catch (e) {
      return null;
    }
  }
  return null;
};

// Get current user
export const getUser = () => {
  if (!currentUser) {
    currentUser = loadUser();
  }
  return currentUser;
};

// Set user
export const setUser = (user) => {
  currentUser = user;
  if (user) {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    // Dispatch event to update UI
    window.dispatchEvent(new CustomEvent('user:updated', { detail: { user } }));
  } else {
    localStorage.removeItem(STORAGE_KEYS.USER);
    window.dispatchEvent(new CustomEvent('user:updated', { detail: { user: null } }));
  }
};

// Get token (Appwrite session)
export const getToken = async () => {
  try {
    const session = await account.getSession('current');
    return session.secret || session.$id;
  } catch (error) {
    return null;
  }
};

// Set token (not needed with Appwrite, but kept for compatibility)
export const setToken = (token) => {
  // Appwrite handles sessions automatically
  // This is kept for compatibility but doesn't do anything
};

// Check if authenticated
export const isAuthenticated = async () => {
  try {
    await account.get();
    return true;
  } catch (error) {
    return false;
  }
};

// Login
export const login = async (email, password) => {
  const response = await authAPI.login({ email, password });
  setUser(response.user);
  return response;
};

// Register
export const register = async (username, email, password) => {
  const response = await authAPI.register({ username, email, password });
  setUser(response.user);
  return response;
};

// Logout
export const logout = async () => {
  try {
    await account.deleteSession('current');
  } catch (error) {
    // Ignore errors if session doesn't exist
  }
  setToken(null);
  setUser(null);
  window.dispatchEvent(new Event('auth:logout'));
};

// Refresh user data
export const refreshUser = async () => {
  try {
    const user = await authAPI.getMe();
    setUser(user);
    return user;
  } catch (error) {
    await logout();
    throw error;
  }
};
