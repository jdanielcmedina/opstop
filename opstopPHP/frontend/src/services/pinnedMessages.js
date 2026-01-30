import api from '../config/api';

/**
 * Get active pinned messages for current user's districts
 * NOTE: This function should only be called when user is authenticated
 */
export async function getPinnedMessages(userDistricts = []) {
  try {
    const now = new Date().toISOString();
    const params = new URLSearchParams();
    params.append('now', now);
    
    // Ensure userDistricts is an array and join with comma (no JSON, just comma-separated string)
    // Districts should already be an array from Home.jsx, but normalize just in case
    let districts = [];
    if (Array.isArray(userDistricts)) {
      districts = userDistricts;
    } else if (userDistricts) {
      // If it's a string, check if it's JSON (but should not be at this point)
      if (typeof userDistricts === 'string' && userDistricts.trim().startsWith('[')) {
        try {
          const parsed = JSON.parse(userDistricts);
          districts = Array.isArray(parsed) ? parsed : [];
        } catch {
          // If parse fails, treat as single district name
          districts = [userDistricts.trim()];
        }
      } else {
        // Single district name
        districts = [userDistricts];
      }
    }
    
    if (districts.length > 0) {
      // Join with comma - simple format: "coimbra,porto,braga" (no JSON encoding)
      params.append('districts', districts.join(','));
    }
    
    const response = await api.get(`/pinned-messages?${params.toString()}`);
    
    if (response.data.success) {
      return response.data.messages || [];
    }
    
    return [];
  } catch (error) {
    // Silently return empty array if endpoint doesn't exist or returns 500
    if (error.response?.status === 404 || error.response?.status === 500) {
      return [];
    }
    // Only log non-404/500 errors
    if (error.response?.status !== 404 && error.response?.status !== 500) {
      console.error('Error loading pinned messages:', error);
    }
    return [];
  }
}
