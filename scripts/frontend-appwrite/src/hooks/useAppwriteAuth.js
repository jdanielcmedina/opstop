import { useState, useEffect, useCallback, useRef } from 'react';
import { account, databases, COLLECTIONS, DATABASE_ID, Query, setSession, clearSession } from '@/config/appwrite';
import { storage } from '@/utils/storage';
import { ID } from 'appwrite';
import { getCached, invalidateCache } from '@/utils/appwriteCache';

// Global auth state to share between all hook instances
let globalAuthState = {
  user: null,
  userProfile: null,
  loading: true,
  checking: false,
  lastCheck: 0,
  isAuthenticating: false // Flag to prevent logout during login/register
};

// Global check function to prevent duplicate calls
let globalCheckPromise = null;

export function useAppwriteAuth() {
  // Load from localStorage first for instant display
  const [user, setUser] = useState(() => storage.getUser() || globalAuthState.user);
  const [userProfile, setUserProfile] = useState(() => storage.getUserProfile() || globalAuthState.userProfile);
  const [loading, setLoading] = useState(globalAuthState.loading);
  const checkingRef = useRef(false); // Prevent concurrent checks

  const checkAuth = useCallback(async () => {
    // Prevent concurrent calls
    if (checkingRef.current || globalAuthState.checking) {
      // If there's a global check in progress, wait for it
      if (globalCheckPromise) {
        await globalCheckPromise;
        setUser(globalAuthState.user);
        setUserProfile(globalAuthState.userProfile);
        setLoading(globalAuthState.loading);
        return;
      }
      return;
    }
    
    checkingRef.current = true;
    globalAuthState.checking = true;
    
    // Create global promise for other instances to wait
    globalCheckPromise = (async () => {
      try {
        // Check localStorage first - if empty, user likely cleared browser
        const cachedUser = storage.getUser();
        const cachedProfile = storage.getUserProfile();
        
        // If localStorage is empty, user is not authenticated - don't call Appwrite
        // Only verify with Appwrite if we have cached data or are authenticating
        if (!cachedUser && !cachedProfile && !globalAuthState.isAuthenticating) {
          // No cached data and not authenticating - user is a guest
          // Don't make any Appwrite calls - just set state to guest
          globalAuthState.user = null;
          globalAuthState.userProfile = null;
          globalAuthState.loading = false;
          setUser(null);
          setUserProfile(null);
          storage.clearUserData();
          setLoading(false);
          checkingRef.current = false;
          globalAuthState.checking = false;
          globalCheckPromise = null;
          // Clear any pending account.get() cache to prevent it from being reused
          invalidateCache('account.get');
          return;
        }
        
        // Double-check: if we still don't have cache and we're not authenticating, don't proceed
        // This prevents race conditions where cache might be cleared between checks
        const recheckCache = storage.getUser() || storage.getUserProfile();
        if (!recheckCache && !globalAuthState.isAuthenticating) {
          globalAuthState.user = null;
          globalAuthState.userProfile = null;
          globalAuthState.loading = false;
          setUser(null);
          setUserProfile(null);
          setLoading(false);
          checkingRef.current = false;
          globalAuthState.checking = false;
          globalCheckPromise = null;
          invalidateCache('account.get');
          return;
        }
        
        // If we have cached data, verify it's still valid with Appwrite
        // Use cached account.get() to prevent duplicate calls
        // Wrap in try-catch to handle 401 errors gracefully
        let appwriteUser = null;
        try {
          appwriteUser = await getCached(
            'account.get',
            () => account.get(),
            10000 // Cache for 10 seconds
          );
        } catch (error) {
          // If account.get() fails with 401, user is not authenticated
          // Clear cache and state
          if (error.code === 401 || error.type === 'general_unauthorized_scope') {
            invalidateCache('account.get');
            globalAuthState.user = null;
            globalAuthState.userProfile = null;
            globalAuthState.loading = false;
            setUser(null);
            setUserProfile(null);
            storage.clearUserData();
            setLoading(false);
            checkingRef.current = false;
            globalAuthState.checking = false;
            globalCheckPromise = null;
            return;
          }
          // Re-throw other errors
          throw error;
        }
      
      // If no user, clear state and return
      if (!appwriteUser || !appwriteUser.$id) {
        setUser(null);
        setUserProfile(null);
        storage.clearUserData();
        setLoading(false);
        checkingRef.current = false;
        return;
      }
      
      // Verify that cached user matches Appwrite user (if cache exists)
      if (cachedUser && cachedUser.id !== appwriteUser.$id) {
        // User mismatch - clear cache and continue with fresh data
        // User ID mismatch - clear cache silently
        storage.clearUserData();
      }
      
      // Get user document from database - use listDocuments to avoid 404 errors
      let userDoc;
      try {
        // First try to get by ID using listDocuments (doesn't throw 404)
        const userDocs = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.USERS,
          [Query.equal('$id', appwriteUser.$id)]
        );
        
        if (userDocs.documents.length > 0) {
          userDoc = userDocs.documents[0];
        } else {
          // Document doesn't exist - try to create it ONCE
          // Check if another process is creating it by trying to get by email first
          const emailDocs = await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.USERS,
            [Query.equal('email', appwriteUser.email)]
          );
          
          if (emailDocs.documents.length > 0) {
            // Document exists with same email but different ID - use it
            userDoc = emailDocs.documents[0];
          } else {
            // Document truly doesn't exist - create it
            try {
              userDoc = await databases.createDocument(
                DATABASE_ID,
                COLLECTIONS.USERS,
                appwriteUser.$id,
                {
                  email: appwriteUser.email,
                  username: appwriteUser.name || appwriteUser.email.split('@')[0],
                  points: 0,
                  level: 'Novato',
                  role: 'user',
                  subscriptionPlan: 'free',
                  isAuthorityAgent: false
                  // Don't include favoriteDistricts or other optional attributes that may not exist
                }
              );
            } catch (createError) {
              // If document already exists (409), another process created it - fetch it
              if (createError.code === 409 || createError.message?.includes('already exists')) {
                // Wait a short time for document to be available
                await new Promise(resolve => setTimeout(resolve, 300));
                
                // Try to find document by ID first
                try {
                  const retryDocs = await databases.listDocuments(
                    DATABASE_ID,
                    COLLECTIONS.USERS,
                    [Query.equal('$id', appwriteUser.$id)]
                  );
                  if (retryDocs.documents.length > 0) {
                    userDoc = retryDocs.documents[0];
                  } else {
                    // Try by email
                    const emailRetryDocs = await databases.listDocuments(
                      DATABASE_ID,
                      COLLECTIONS.USERS,
                      [Query.equal('email', appwriteUser.email)]
                    );
                    if (emailRetryDocs.documents.length > 0) {
                      userDoc = emailRetryDocs.documents[0];
                    } else {
                      // Last attempt: try to get by ID using getDocument (might work now)
                      try {
                        userDoc = await databases.getDocument(
                          DATABASE_ID,
                          COLLECTIONS.USERS,
                          appwriteUser.$id
                        );
                      } catch (getError) {
                        // Use fallback
                        console.warn('User document not found after create conflict, using fallback.');
                        userDoc = {
                          $id: appwriteUser.$id,
                          email: appwriteUser.email,
                          username: appwriteUser.name || appwriteUser.email.split('@')[0],
                          points: 0,
                          level: 'Novato',
                          role: 'user',
                          subscriptionPlan: 'free',
                          isAuthorityAgent: false
                        };
                      }
                    }
                  }
                } catch (fetchError) {
                  // Use fallback
                  console.warn('Error fetching user document after create conflict, using fallback.');
                  userDoc = {
                    $id: appwriteUser.$id,
                    email: appwriteUser.email,
                    username: appwriteUser.name || appwriteUser.email.split('@')[0],
                    points: 0,
                    level: 'Novato',
                    role: 'user',
                    subscriptionPlan: 'free',
                    isAuthorityAgent: false
                  };
                }
              } else {
                // Other error creating document - use fallback
                console.warn('Error creating user document, using fallback:', createError.message);
                userDoc = {
                  $id: appwriteUser.$id,
                  email: appwriteUser.email,
                  username: appwriteUser.name || appwriteUser.email.split('@')[0],
                  points: 0,
                  level: 'Novato',
                  role: 'user',
                  subscriptionPlan: 'free',
                  isAuthorityAgent: false
                };
              }
            }
          }
        }
      } catch (error) {
        // Other error - use fallback
        console.warn('Error getting user document, using fallback:', error.message);
        userDoc = {
          $id: appwriteUser.$id,
          email: appwriteUser.email,
          username: appwriteUser.name || appwriteUser.email.split('@')[0],
          points: 0,
          level: 'Novato',
          role: 'user',
          subscriptionPlan: 'free',
          isAuthorityAgent: false
        };
      }

      // Check moderator status from Appwrite labels
      // Labels format: "moderator" or "moderator:Porto" or "moderator:Lisboa,Porto"
      const moderatorLabels = appwriteUser.labels?.filter(label => 
        label.startsWith('moderator')
      ) || [];
      
      const isModerator = moderatorLabels.length > 0;
      // Extract districts from labels (format: "moderator:Porto,Lisboa")
      let moderatorDistricts = [];
      if (isModerator) {
        moderatorLabels.forEach(label => {
          if (label.includes(':')) {
            const districts = label.split(':')[1].split(',').map(d => d.trim());
            moderatorDistricts.push(...districts);
          }
        });
        // Remove duplicates
        moderatorDistricts = [...new Set(moderatorDistricts)];
      }

      // Check if user is admin based on Appwrite labels or user document role
      const isAdmin = (appwriteUser.labels && appwriteUser.labels.includes('admin')) || 
                      (userDoc.role === 'admin') ||
                      (appwriteUser.email && ['daniel@bluestage.net', 'jdanielcmedina@gmail.com'].includes(appwriteUser.email.toLowerCase()));

      const userData = {
        id: userDoc.$id || appwriteUser.$id,
        email: userDoc.email || appwriteUser.email,
        username: userDoc.username,
        name: userDoc.username || appwriteUser.name || appwriteUser.email.split('@')[0], // Use username as name
        avatarUrl: userDoc.avatarUrl || null,
        isAuthorityAgent: Boolean(userDoc.isAuthorityAgent),
        role: isAdmin ? 'admin' : (userDoc.role || 'user'),
        isAdmin: isAdmin,
        isModerator: isModerator || isAdmin, // Admins are also moderators
        moderatorDistricts: moderatorDistricts,
        createdAt: userDoc.$createdAt || appwriteUser.$createdAt,
        updatedAt: userDoc.$updatedAt,
        hasGoogleAccount: Boolean(appwriteUser.prefs?.googleId)
      };
      
      // Save to localStorage
      storage.setUser(userData);
      storage.setUserProfile(userData);
      
      // Update global state
      globalAuthState.user = userData;
      globalAuthState.userProfile = userData;
      globalAuthState.loading = false;
      globalAuthState.lastCheck = Date.now();
      globalAuthState.isAuthenticating = false; // Clear flag after successful auth
      
      // Update local state
      setUser(userData);
      setUserProfile(userData);
      setLoading(false);
      
    } catch (error) {
      // User not authenticated (expected for guests)
      globalAuthState.user = null;
      globalAuthState.userProfile = null;
      globalAuthState.loading = false;
      
      setUser(null);
      setUserProfile(null);
      storage.clearUserData();
      setLoading(false);
    } finally {
      checkingRef.current = false;
      globalAuthState.checking = false;
      globalCheckPromise = null;
    }
    })();
    
    await globalCheckPromise;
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
      // Don't call checkAuth if no cache - user is a guest
      // checkAuth will be called automatically when user logs in
      return () => {}; // Return empty cleanup function
    }
    
    // Only check with Appwrite if we have cached data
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
  
  // Listen for storage events (when localStorage is cleared in another tab/window)
  useEffect(() => {
    const handleStorageChange = (e) => {
      // If user data was removed from localStorage, clear state
      if (e.key === 'opstop_user' || e.key === 'opstop_user_profile') {
        if (!e.newValue) {
          // Storage was cleared - logout from Appwrite to sync
          // Try to delete session (may not exist - ignore 401 errors)
          account.deleteSession('current').catch((error) => {
            // Ignore 401 errors (no session exists)
            if (error.code !== 401 && error.type !== 'general_unauthorized_scope') {
              // Only log unexpected errors
            }
          });
          clearSession();
          setUser(null);
          setUserProfile(null);
          globalAuthState.user = null;
          globalAuthState.userProfile = null;
        }
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const login = async (email, password) => {
    try {
      // Set flag to prevent logout during login
      globalAuthState.isAuthenticating = true;
      
      // Always try to delete current session first to avoid "session is active" error
      try {
        await account.deleteSession('current');
      } catch (deleteError) {
        // No session to delete (401) or other error - that's fine, continue
        // Don't log 401 errors as they're expected when no session exists
        if (deleteError.code !== 401 && deleteError.type !== 'general_unauthorized_scope') {
          // Only log unexpected errors
        }
      }
      
      // Wait a bit to ensure session deletion is processed
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Create email session
      const session = await account.createEmailPasswordSession(email, password);
      
      // Set session in client
      setSession(session.$id);
      
      // Check auth to get user data
      await checkAuth();
      
      // Clear flag after successful login
      globalAuthState.isAuthenticating = false;
      
      return { success: true, session };
    } catch (error) {
      // Clear flag on error
      globalAuthState.isAuthenticating = false;
      console.error('Login error:', error);
      
      // Handle specific error: session already exists
      if (error.message && error.message.includes('session is active')) {
        // Try to delete current session and retry
        try {
          await account.deleteSession('current');
          // Retry login
          const session = await account.createEmailPasswordSession(email, password);
          setSession(session.$id);
          await checkAuth();
          globalAuthState.isAuthenticating = false;
          return { success: true, session };
        } catch (retryError) {
          return { 
            success: false, 
            error: 'Erro ao fazer login. Tenta fazer logout primeiro.' 
          };
        }
      }
      
      return { 
        success: false, 
        error: error.message || 'Erro ao fazer login' 
      };
    }
  };

  const register = async (email, password, username, name) => {
    try {
      // Set flag to prevent logout during register
      globalAuthState.isAuthenticating = true;
      
      const finalUsername = username || email.split('@')[0];
      const finalName = name || finalUsername;
      
      // Create user in Appwrite
      const appwriteUser = await account.create(
        ID.unique(),
        email,
        undefined, // phone
        password,
        finalName
      );

      // Always try to delete current session first to avoid "session is active" error
      try {
        await account.deleteSession('current');
        console.log('Deleted existing session before registration');
      } catch (deleteError) {
        // No session to delete or error - that's fine, continue
        console.log('No existing session to delete or error:', deleteError.message);
      }
      
      // Wait a bit to ensure session deletion is processed
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Create session
      const session = await account.createEmailPasswordSession(email, password);
      setSession(session.$id);

      // Create user document in database
      try {
        await databases.createDocument(
          DATABASE_ID,
          COLLECTIONS.USERS,
          appwriteUser.$id,
          {
            email: appwriteUser.email,
            username: finalUsername,
            points: 0,
            level: 'Novato',
            role: 'user',
            subscriptionPlan: 'free',
            isAuthorityAgent: false
          }
        );
      } catch (error) {
        console.error('Error creating user document:', error);
      }

      // Check auth to get user data
      await checkAuth();
      
      // Clear flag after successful registration
      globalAuthState.isAuthenticating = false;
      
      return { success: true, user: appwriteUser, session };
    } catch (error) {
      // Clear flag on error
      globalAuthState.isAuthenticating = false;
      console.error('Registration error:', error);
      return { 
        success: false, 
        error: error.message || 'Erro ao criar conta' 
      };
    }
  };

  const logout = async () => {
    try {
      // Try to delete session from Appwrite (may not exist if already logged out)
      try {
        await account.deleteSession('current');
      } catch (deleteError) {
        // 401 means no session exists - that's fine, continue with logout
        if (deleteError.code !== 401 && deleteError.type !== 'general_unauthorized_scope') {
          // Only log unexpected errors
          console.error('Error deleting session:', deleteError);
        }
      }
      clearSession();
    } catch (error) {
      // Log unexpected errors but continue with logout anyway
      if (error.code !== 401 && error.type !== 'general_unauthorized_scope') {
        console.error('Error logging out:', error);
      }
    } finally {
      // Always clear localStorage and state
      storage.clearUserData();
      setUser(null);
      setUserProfile(null);
      // Redirect to home
      window.location.href = '/';
    }
  };

  const loginWithGoogle = async () => {
    try {
      // Set flag to prevent logout during OAuth
      globalAuthState.isAuthenticating = true;
      
      // Create OAuth session
      const session = await account.createOAuth2Session(
        'google',
        `${window.location.origin}/auth/callback`,
        `${window.location.origin}/login`
      );
      
      // Session will be set automatically after OAuth redirect
      // Flag will be cleared in AuthCallback after successful auth
      return { success: true };
    } catch (error) {
      // Clear flag on error
      globalAuthState.isAuthenticating = false;
      console.error('Google login error:', error);
      return { 
        success: false, 
        error: error.message || 'Erro ao fazer login com Google' 
      };
    }
  };

  return { 
    user, 
    userProfile, 
    loading, 
    checkAuth, 
    login, 
    register, 
    logout, 
    loginWithGoogle 
  };
}
