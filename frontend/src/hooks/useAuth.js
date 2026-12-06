import { useState, useEffect, useCallback, useRef } from 'react';
import api from '@/config/api';
import { storage } from '@/utils/storage';

export function useAuth() {
  // Load from localStorage first for instant display
  const [user, setUser] = useState(() => storage.getUser());
  const [userProfile, setUserProfile] = useState(() => storage.getUserProfile());
  const [loading, setLoading] = useState(true);
  const checkingRef = useRef(false); // Prevent concurrent checks

  const checkAuth = useCallback(async () => {
    // Prevent concurrent calls
    if (checkingRef.current) {
      return;
    }
    
    checkingRef.current = true;
    try {
      const response = await api.get('/auth/check');
      
      // Check if authenticated
      if (!response.data.success || !response.data.authenticated) {
        setUser(null);
        setUserProfile(null);
        storage.clearUserData();
        setLoading(false);
        return;
      }

      const userData = response.data.user;

      // Keep session alive: persist refreshed long-lived token when API returns one
      if (response.data.token) {
        localStorage.setItem('auth_token', response.data.token);
        try {
          api.defaults.headers.common.Authorization = `Bearer ${response.data.token}`;
        } catch (_) { /* ignore */ }
      }
      
      // Save to localStorage
      storage.setUser(userData);
      storage.setUserProfile(userData);
      setUser(userData);
      setUserProfile(userData);
      
    } catch (error) {
      // 401 errors are expected for guests (users not authenticated)
      // Don't log or show these errors as they're normal behavior
      const isUnauthorized = error.response?.status === 401;
      
      if (!isUnauthorized) {
        console.error('Auth check error:', error);
      }
      
      setUser(null);
      setUserProfile(null);
      // Don't clear localStorage on unauthorized - it's expected for guests
      // Only clear if there was cached data that's now invalid
      const cachedUser = storage.getUser();
      if (cachedUser) {
        storage.clearUserData();
      }
    } finally {
      setLoading(false);
      checkingRef.current = false;
    }
  }, []);

  useEffect(() => {
    // Load from cache first for instant display
    const cachedUser = storage.getUser();
    const cachedProfile = storage.getUserProfile();
    
    if (cachedUser) {
      setUser(cachedUser);
    }
    if (cachedProfile) {
      setUserProfile(cachedProfile);
    }
    
    // Set loading to false initially if no cache (for guests)
    if (!cachedUser && !cachedProfile) {
      setLoading(false);
    }
    
    // Then check with server (silently handles 401 for guests)
    checkAuth();
    
    // Listen for auth changes (only if authenticated to avoid unnecessary calls)
    let interval = null;
    if (cachedUser) {
      interval = setInterval(() => {
        checkAuth();
      }, 60000); // Check every minute if user is cached
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [checkAuth]);

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Error logging out:', error);
    } finally {
      // Always clear localStorage and state
      storage.clearUserData();
      localStorage.removeItem('auth_token');
      setUser(null);
      setUserProfile(null);
      // Redirect to home
      window.location.href = '/';
    }
  };

  return { user, userProfile, loading, checkAuth, logout };
}
