// Global cache for Appwrite API calls to prevent duplicate requests
const cache = new Map();
const CACHE_TTL = 5000; // 5 seconds

/**
 * Get cached value or execute function and cache result
 */
export async function getCached(key, fetcher, ttl = CACHE_TTL) {
  const cached = cache.get(key);
  const now = Date.now();
  
  // Return cached value if still valid
  if (cached && (now - cached.timestamp) < ttl) {
    return cached.value;
  }
  
  // Check if there's already a pending request for this key
  if (cached && cached.pending) {
    // Wait for pending request to complete
    return cached.pending;
  }
  
  // Create new request
  const promise = fetcher().then(value => {
    cache.set(key, { value, timestamp: now, pending: null });
    return value;
  }).catch(error => {
    // Remove failed request from cache
    cache.delete(key);
    throw error;
  });
  
  // Store pending promise
  cache.set(key, { value: cached?.value, timestamp: now, pending: promise });
  
  return promise;
}

/**
 * Invalidate cache for a specific key
 */
export function invalidateCache(key) {
  cache.delete(key);
}

/**
 * Clear all cache
 */
export function clearCache() {
  cache.clear();
}
