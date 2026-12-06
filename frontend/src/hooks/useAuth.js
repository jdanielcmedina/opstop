import { useState, useEffect, useCallback, useRef } from 'react';
import api from '@/config/api';
import { storage } from '@/utils/storage';

function hasSessionHint() {
  try {
    return Boolean(localStorage.getItem('auth_token') || storage.getUser());
  } catch {
    return false;
  }
}

export function useAuth() {
  // Load from localStorage first for instant display
  const [user, setUser] = useState(() => storage.getUser());
  const [userProfile, setUserProfile] = useState(() => storage.getUserProfile());
  const [loading, setLoading] = useState(true);
  const checkingRef = useRef(false);
  const queuedForceRef = useRef(false);

  const checkAuth = useCallback(async (opts = {}) => {
    const force = Boolean(opts.force);
    if (checkingRef.current) {
      if (force) queuedForceRef.current = true;
      return;
    }

    checkingRef.current = true;
    try {
      const response = await api.get('/auth/check');

      if (!response.data.success || !response.data.authenticated) {
        setUser(null);
        setUserProfile(null);
        // Only clear persisted auth when we thought we were logged in
        if (hasSessionHint()) {
          storage.clearUserData();
          localStorage.removeItem('auth_token');
        }
        setLoading(false);
        return;
      }

      const userData = response.data.user;

      // Keep-alive: persist refreshed long-lived JWT (+ cookie set by API)
      if (response.data.token) {
        localStorage.setItem('auth_token', response.data.token);
        try {
          api.defaults.headers.common.Authorization = `Bearer ${response.data.token}`;
        } catch (_) { /* ignore */ }
      }

      storage.setUser(userData);
      storage.setUserProfile(userData);
      setUser(userData);
      setUserProfile(userData);
    } catch (error) {
      const isUnauthorized = error.response?.status === 401;

      if (!isUnauthorized) {
        console.error('Auth check error:', error);
      }

      // Network blips should not wipe a warm session
      if (isUnauthorized || !hasSessionHint()) {
        setUser(null);
        setUserProfile(null);
        if (hasSessionHint()) {
          storage.clearUserData();
          localStorage.removeItem('auth_token');
        }
      }
    } finally {
      setLoading(false);
      checkingRef.current = false;
      if (queuedForceRef.current) {
        queuedForceRef.current = false;
        // Re-run after login just completed
        setTimeout(() => {
          checkAuth({ force: true });
        }, 0);
      }
    }
  }, []);

  useEffect(() => {
    const cachedUser = storage.getUser();
    const cachedProfile = storage.getUserProfile();

    if (cachedUser) setUser(cachedUser);
    if (cachedProfile) setUserProfile(cachedProfile);

    if (!cachedUser && !cachedProfile && !localStorage.getItem('auth_token')) {
      setLoading(false);
    }

    checkAuth();

    // Keep-alive while a session token exists (not only warm user cache)
    const interval = setInterval(() => {
      if (localStorage.getItem('auth_token')) {
        checkAuth();
      }
    }, 5 * 60 * 1000);

    const onFocus = () => {
      if (localStorage.getItem('auth_token')) {
        checkAuth();
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') onFocus();
    });

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [checkAuth]);

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Error logging out:', error);
    } finally {
      storage.clearUserData();
      localStorage.removeItem('auth_token');
      setUser(null);
      setUserProfile(null);
      window.location.href = '/';
    }
  };

  return { user, userProfile, loading, checkAuth, logout };
}
