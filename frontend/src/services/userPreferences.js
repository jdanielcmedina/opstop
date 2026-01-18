import api from '@/config/api';
import { storage } from '@/utils/storage';

export async function saveFavoriteDistricts(userId, districts) {
  try {
    // Use /users/me endpoint for authenticated user
    await api.put('/users/me', {
      favoriteDistricts: districts
    });

    // Update cached profile
    const currentProfile = storage.getUserProfile();
    if (currentProfile) {
      const updatedProfile = {
        ...currentProfile,
        favoriteDistricts: districts
      };
      storage.setUserProfile(updatedProfile);
    }
  } catch (error) {
    console.error('Error saving favorite districts:', error);
    throw error;
  }
}

export async function loadFavoriteDistricts(userId) {
  try {
    // Use /users/me endpoint for authenticated user
    const response = await api.get('/users/me');
    
    if (response.data.success && response.data.user) {
      return response.data.user.favoriteDistricts || [];
    }
    
    return [];
  } catch (error) {
    console.error('Error loading favorite districts:', error);
    return [];
  }
}
