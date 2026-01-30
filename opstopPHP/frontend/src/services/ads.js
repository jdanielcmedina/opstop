import api from '../config/api';

export async function getAds(options = {}) {
  try {
    const { position = 'sidebar', districts = [], limit = 1 } = options;
    
    const params = new URLSearchParams();
    params.append('position', position);
    params.append('limit', limit);
    
    // Ensure districts is an array and join with comma (no JSON, just comma-separated string)
    // Districts should already be an array from Sidebar.jsx, but normalize just in case
    let districtsArray = [];
    if (Array.isArray(districts)) {
      districtsArray = districts;
    } else if (districts) {
      // If it's a string, check if it's JSON (but should not be at this point)
      if (typeof districts === 'string' && districts.trim().startsWith('[')) {
        try {
          const parsed = JSON.parse(districts);
          districtsArray = Array.isArray(parsed) ? parsed : [];
        } catch {
          // If parse fails, treat as single district name
          districtsArray = [districts.trim()];
        }
      } else {
        // Single district name
        districtsArray = [districts];
      }
    }
    
    if (districtsArray.length > 0) {
      // Join with comma - simple format: "coimbra,porto,braga" (no JSON encoding)
      params.append('districts', districtsArray.join(','));
    }
    
    const response = await api.get(`/ads?${params.toString()}`);
    
    if (response.data.success) {
      return {
        success: true,
        ads: response.data.ads || []
      };
    }
    
    return { success: false, ads: [] };
  } catch (error) {
    // Silently return empty array if endpoint returns 500 (table may not exist)
    if (error.response?.status !== 500) {
      console.error('Error loading ads:', error);
    }
    return { success: false, ads: [] };
  }
}
