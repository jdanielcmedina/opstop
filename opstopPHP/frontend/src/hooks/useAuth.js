import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../config/api';
import { storage } from '../utils/storage';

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
    
    // Apenas valida com o servidor uma vez no arranque, se existir token.
    // Depois disso confiamos no interceptor de 401 para fazer logout automático.
    const hasToken = !!localStorage.getItem('auth_token');
    if (hasToken) {
      checkAuth();
    }
  }, [checkAuth]);

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      
      if (response.data.success) {
        localStorage.setItem('auth_token', response.data.token);
        storage.setUser(response.data.user);
        storage.setUserProfile(response.data.user);
        setUser(response.data.user);
        setUserProfile(response.data.user);
        await checkAuth();
        return { success: true };
      }
      
      return { success: false, error: response.data.error || 'Erro ao fazer login' };
    } catch (error) {
      const errorMsg = error.response?.data?.error || error.message || 'Erro ao fazer login';
      return { success: false, error: errorMsg };
    }
  };

  const register = async (email, password, username, name) => {
    try {
      const response = await api.post('/auth/register', { 
        email, 
        password, 
        username,
        name: name || username
      });
      
      if (response.data.success) {
        localStorage.setItem('auth_token', response.data.token);
        storage.setUser(response.data.user);
        storage.setUserProfile(response.data.user);
        setUser(response.data.user);
        setUserProfile(response.data.user);
        await checkAuth();
        return { success: true };
      }
      
      return { success: false, error: response.data.error || 'Erro ao criar conta' };
    } catch (error) {
      const errorMsg = error.response?.data?.error || error.message || 'Erro ao criar conta';
      return { success: false, error: errorMsg };
    }
  };

  const loginWithGoogle = async () => {
    try {
      const response = await api.get('/auth/google');
      
      if (response.data.success && response.data.authUrl) {
        window.location.href = response.data.authUrl;
        return { success: true };
      }
      
      return { success: false, error: 'Erro ao iniciar autenticação Google' };
    } catch (error) {
      const errorMsg = error.response?.data?.error || error.message || 'Erro ao iniciar autenticação Google';
      return { success: false, error: errorMsg };
    }
  };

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

  return { user, userProfile, loading, checkAuth, logout, login, register, loginWithGoogle };
}
