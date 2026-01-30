import { databases, COLLECTIONS, DATABASE_ID, account, Query, ID } from '@/config/appwrite';
import { storage } from '@/utils/storage';

// Cache to prevent multiple simultaneous calls
let saveDistrictsCache = null;
let saveDistrictsTimer = null;

export async function saveFavoriteDistricts(userId, districts) {
  // Use userId directly if provided, otherwise get from current user
  let appwriteUserId = userId;
  
  if (!appwriteUserId) {
    try {
      const currentUser = await account.get();
      appwriteUserId = currentUser.$id;
    } catch (error) {
      console.warn('Not authenticated, cannot save favorite districts');
      return;
    }
  }
  
  // Debounce: cancel previous call if still pending
  if (saveDistrictsTimer) {
    clearTimeout(saveDistrictsTimer);
  }
  
  // Check cache to avoid duplicate calls
  const cacheKey = `${appwriteUserId}-${JSON.stringify(districts)}`;
  if (saveDistrictsCache === cacheKey) {
    return; // Already saved or saving
  }
  
  saveDistrictsCache = cacheKey;
  
  try {
    // Try to get user document first
    let userDoc;
    try {
      userDoc = await databases.getDocument(DATABASE_ID, COLLECTIONS.USERS, appwriteUserId);
    } catch (error) {
      // If 404, document doesn't exist - don't try to create it here
      // Let useAppwriteAuth handle document creation
      if (error.code === 404 || error.type === 'document_not_found') {
        console.warn('User document not found, skipping saveFavoriteDistricts. Document will be created by useAppwriteAuth.');
        saveDistrictsCache = null;
        return; // Don't throw error, just skip
      }
      // Other error - log and skip
      console.warn('Error getting user document in saveFavoriteDistricts:', error.message);
      saveDistrictsCache = null;
      return;
    }

    // favoriteDistricts attribute doesn't exist in Appwrite schema
    // Just save to localStorage instead - don't try to update in database
    // This prevents 400 errors for "Unknown attribute"
    
    // Update cached profile in localStorage only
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
    
    // Note: Districts are saved in localStorage only
    // To persist in database, the favoriteDistricts attribute needs to be added to the Appwrite schema
    // For now, we just use localStorage which works fine for user preferences
    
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
    const currentUser = await account.get();
    const appwriteUserId = currentUser.$id;
    
    // Get user document from users collection
    let userDoc;
    try {
      userDoc = await databases.getDocument(DATABASE_ID, COLLECTIONS.USERS, appwriteUserId);
    } catch (error) {
      // Try query instead
      try {
        const userProfile = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.USERS,
          [Query.equal('$id', appwriteUserId)]
        );
        if (userProfile.documents.length > 0) {
          userDoc = userProfile.documents[0];
        }
      } catch (queryError) {
        console.error('Error loading user document:', queryError);
        return [];
      }
    }
    
    if (userDoc && userDoc.favoriteDistricts) {
      // Parse JSON string if stored as string
      try {
        return typeof userDoc.favoriteDistricts === 'string' 
          ? JSON.parse(userDoc.favoriteDistricts) 
          : userDoc.favoriteDistricts;
      } catch (parseError) {
        return [];
      }
    }
    
    return [];
  } catch (error) {
    console.error('Error loading favorite districts:', error);
    return [];
  }
}
