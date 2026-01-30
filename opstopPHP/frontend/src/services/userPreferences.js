import api from '../config/api';
import { storage } from '../utils/storage';

// Cache to prevent multiple simultaneous calls
let saveDistrictsCache = null;
let saveDistrictsTimer = null;

export async function saveFavoriteDistricts(userId, districts) {
  // Debounce: cancel previous call if still pending
  if (saveDistrictsTimer) {
    clearTimeout(saveDistrictsTimer);
  }
  
  // Check cache to avoid duplicate calls
  const cacheKey = `${userId || 'current'}-${JSON.stringify(districts)}`;
  if (saveDistrictsCache === cacheKey) {
    return; // Already saved or saving
  }
  
  saveDistrictsCache = cacheKey;
  
  try {
    // Update user profile via API
    const response = await api.put('/users/me', {
      favoriteDistricts: JSON.stringify(districts)
    });
    
    if (response.data.success) {
      // Update cached profile in localStorage
      const currentProfile = storage.getUserProfile();
      if (currentProfile) {
        const updatedProfile = {
          ...currentProfile,
          preferredDistricts: districts,
          favoriteDistricts: districts // Keep both for compatibility
        };
        storage.setUserProfile(updatedProfile);
      }
      
      // Also save to localStorage preferences
      const prefs = storage.getPreferences() || {};
      storage.setPreferences({
        ...prefs,
        selectedDistricts: districts
      });
    }
    
    // Clear cache after a delay to allow updates
    saveDistrictsTimer = setTimeout(() => {
      saveDistrictsCache = null;
    }, 2000);
  } catch (error) {
    console.warn('Error saving favorite districts:', error.message);
    saveDistrictsCache = null;
    // Don't throw error, just log it
  }
}

export async function loadFavoriteDistricts(userId) {
  try {
    // Get user profile from API
    const response = await api.get('/users/me');
    
    if (response.data.success && response.data.user) {
      const favoriteDistricts = response.data.user.favoriteDistricts;
      
      if (favoriteDistricts) {
        // Parse JSON string if stored as string
        try {
          return typeof favoriteDistricts === 'string' 
            ? JSON.parse(favoriteDistricts) 
            : favoriteDistricts;
        } catch (parseError) {
          return [];
        }
      }
    }
    
    return [];
  } catch (error) {
    console.error('Error loading favorite districts:', error);
    return [];
  }
}
