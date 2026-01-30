import { databases, COLLECTIONS, DATABASE_ID, Query, getFileUrl } from '@/config/appwrite';

/**
 * Get ads by position and districts
 */
export async function getAds(filters = {}) {
  try {
    const { position = 'sidebar', districts = [], limit = 1 } = filters;
    
    const queries = [
      Query.equal('isActive', true)
    ];
    
    // Don't add position filter to query - we'll filter client-side
    // The position attribute may not exist in the schema
    let hasPositionAttribute = false; // Assume it doesn't exist, filter client-side
    
    // Don't filter by type/adType/district in query - these attributes may not exist
    // We'll filter client-side instead
    
    queries.push(Query.limit(limit * 10)); // Get more to filter client-side
    queries.push(Query.orderDesc('$createdAt'));
    
    let result;
    try {
      result = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.ADS,
        queries
      );
    } catch (error) {
      // If query fails, try simpler query with only isActive
      console.warn('Query failed, trying simpler query:', error.message);
      try {
        result = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.ADS,
          [
            Query.equal('isActive', true),
            Query.limit(limit * 10),
            Query.orderDesc('$createdAt')
          ]
        );
      } catch (simpleError) {
        console.error('Error loading ads with simple query:', simpleError);
        return {
          success: true,
          ads: []
        };
      }
    }
    
    // Filter by position client-side (attribute may not exist in schema)
    let ads = result.documents;
    if (position) {
      ads = ads.filter(ad => {
        // If ad has position attribute, filter by it
        // If not, include it (assume sidebar for backward compatibility)
        return !ad.position || ad.position === position;
      });
    }
    
    // Filter by districts client-side if needed
    if (districts && districts.length > 0) {
      ads = ads.filter(ad => {
        const adType = ad.adType || ad.type;
        // Include nacional ads or ads matching selected districts
        return adType === 'nacional' || adType === 'national' || districts.includes(ad.district);
      });
    } else {
      // Only show nacional/national ads if no districts selected
      ads = ads.filter(ad => {
        const adType = ad.adType || ad.type;
        return adType === 'nacional' || adType === 'national';
      });
    }
    
    // Limit to requested amount
    ads = ads.slice(0, limit);
    
    const formattedAds = ads.map(ad => ({
      id: ad.$id,
      title: ad.title,
      description: ad.description,
      imageUrl: ad.imageUrl ? getFileUrl(ad.imageUrl) : null,
      linkUrl: ad.linkUrl,
      adType: ad.adType || ad.type, // Support both
      district: ad.district,
      position: ad.position || 'sidebar', // Default to sidebar if not set
      isActive: ad.isActive,
      createdAt: ad.$createdAt,
      updatedAt: ad.$updatedAt
    }));
    
    return {
      success: true,
      ads: formattedAds
    };
  } catch (error) {
    console.error('Error loading ads:', error);
    // If error is about missing attribute, return empty array instead of failing
    if (error.message?.includes('Attribute not found') || error.message?.includes('Invalid query')) {
      console.warn('Collection schema issue, returning empty ads array');
      return {
        success: true,
        ads: []
      };
    }
    return {
      success: false,
      ads: [],
      error: { message: error.message || 'Erro ao carregar publicidade' }
    };
  }
}
