// LocalStorage utility for caching data

const STORAGE_KEYS = {
  USER: 'opstop_user',
  USER_PROFILE: 'opstop_user_profile',
  POSTS_CACHE: 'opstop_posts_cache',
  REACTIONS_CACHE: 'opstop_reactions_cache',
  USER_PREFERENCES: 'opstop_preferences',
  LAST_SYNC: 'opstop_last_sync'
};

const CACHE_DURATION = {
  POSTS: 5 * 60 * 1000, // 5 minutes
  REACTIONS: 2 * 60 * 1000, // 2 minutes
  // Keep-alive sessions: don't drop cached profile while JWT is still stored
  USER: 180 * 24 * 60 * 60 * 1000, // ~180 days
  USER_PROFILE: 180 * 24 * 60 * 60 * 1000,
};

export const storage = {
  // User data
  setUser: (user) => {
    try {
      if (user) {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify({
          data: user,
          timestamp: Date.now()
        }));
      } else {
        localStorage.removeItem(STORAGE_KEYS.USER);
      }
    } catch (error) {
      console.error('Error saving user to localStorage:', error);
    }
  },

  getUser: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER);
      if (!stored) return null;
      
      const { data, timestamp } = JSON.parse(stored);
      const age = Date.now() - timestamp;
      
      // Return cached data if less than cache duration old
      if (age < CACHE_DURATION.USER) {
        return data;
      }
      
      // Cache expired, remove it
      localStorage.removeItem(STORAGE_KEYS.USER);
      return null;
    } catch (error) {
      console.error('Error reading user from localStorage:', error);
      return null;
    }
  },

  setUserProfile: (profile) => {
    try {
      if (profile) {
        localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify({
          data: profile,
          timestamp: Date.now()
        }));
      } else {
        localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
      }
    } catch (error) {
      console.error('Error saving user profile to localStorage:', error);
    }
  },

  getUserProfile: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER_PROFILE);
      if (!stored) return null;
      
      const { data, timestamp } = JSON.parse(stored);
      const age = Date.now() - timestamp;
      
      if (age < CACHE_DURATION.USER_PROFILE) {
        return data;
      }
      
      localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
      return null;
    } catch (error) {
      console.error('Error reading user profile from localStorage:', error);
      return null;
    }
  },

  // Posts cache
  setPostsCache: (key, posts) => {
    try {
      if (posts && posts.length > 0) {
        localStorage.setItem(`${STORAGE_KEYS.POSTS_CACHE}_${key}`, JSON.stringify({
          data: posts,
          timestamp: Date.now()
        }));
      }
    } catch (error) {
      console.error('Error saving posts cache:', error);
    }
  },

  getPostsCache: (key) => {
    try {
      const stored = localStorage.getItem(`${STORAGE_KEYS.POSTS_CACHE}_${key}`);
      if (!stored) return null;
      
      const { data, timestamp } = JSON.parse(stored);
      const age = Date.now() - timestamp;
      
      if (age < CACHE_DURATION.POSTS) {
        return data;
      }
      
      localStorage.removeItem(`${STORAGE_KEYS.POSTS_CACHE}_${key}`);
      return null;
    } catch (error) {
      console.error('Error reading posts cache:', error);
      return null;
    }
  },

  // Reactions cache
  setReactionsCache: (reactions) => {
    try {
      if (reactions) {
        localStorage.setItem(STORAGE_KEYS.REACTIONS_CACHE, JSON.stringify({
          data: reactions,
          timestamp: Date.now()
        }));
      }
    } catch (error) {
      console.error('Error saving reactions cache:', error);
    }
  },

  getReactionsCache: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.REACTIONS_CACHE);
      if (!stored) return null;
      
      const { data, timestamp } = JSON.parse(stored);
      const age = Date.now() - timestamp;
      
      if (age < CACHE_DURATION.REACTIONS) {
        return data;
      }
      
      localStorage.removeItem(STORAGE_KEYS.REACTIONS_CACHE);
      return null;
    } catch (error) {
      console.error('Error reading reactions cache:', error);
      return null;
    }
  },


  // User preferences
  setPreferences: (prefs) => {
    try {
      localStorage.setItem(STORAGE_KEYS.USER_PREFERENCES, JSON.stringify(prefs));
    } catch (error) {
      console.error('Error saving preferences:', error);
    }
  },

  getPreferences: () => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.USER_PREFERENCES);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.error('Error reading preferences:', error);
      return null;
    }
  },

  // Clear all cache
  clearAll: () => {
    try {
      Object.values(STORAGE_KEYS).forEach(key => {
        // Clear all posts cache keys
        if (key === STORAGE_KEYS.POSTS_CACHE) {
          Object.keys(localStorage).forEach(k => {
            if (k.startsWith(`${STORAGE_KEYS.POSTS_CACHE}_`)) {
              localStorage.removeItem(k);
            }
          });
        } else {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  },

  // Clear user data only
  clearUserData: () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.USER);
      localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
    } catch (error) {
      console.error('Error clearing user data:', error);
    }
  }
};
