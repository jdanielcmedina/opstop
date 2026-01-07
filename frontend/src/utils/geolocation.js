// Portuguese districts
const DISTRICTS = [
  'Aveiro', 'Beja', 'Braga', 'Bragança', 'Castelo Branco', 'Coimbra',
  'Évora', 'Faro', 'Guarda', 'Leiria', 'Lisboa', 'Portalegre',
  'Porto', 'Santarém', 'Setúbal', 'Viana do Castelo', 'Vila Real', 'Viseu', 'Açores', 'Madeira'
];

/**
 * Get district from coordinates (simplified approximation)
 * In production, use a proper geocoding service or API
 */
export function getDistrictFromCoords(lat, lng) {
  // Porto
  if (lat >= 41.0 && lat <= 41.3 && lng >= -8.8 && lng <= -8.5) {
    return 'Porto';
  }
  // Lisboa
  if (lat >= 38.6 && lat <= 38.9 && lng >= -9.3 && lng <= -9.0) {
    return 'Lisboa';
  }
  // Braga
  if (lat >= 41.4 && lat <= 41.6 && lng >= -8.5 && lng <= -8.3) {
    return 'Braga';
  }
  // Aveiro
  if (lat >= 40.5 && lat <= 40.7 && lng >= -8.7 && lng <= -8.6) {
    return 'Aveiro';
  }
  // Coimbra
  if (lat >= 40.1 && lat <= 40.3 && lng >= -8.5 && lng <= -8.3) {
    return 'Coimbra';
  }
  // Leiria
  if (lat >= 39.7 && lat <= 39.8 && lng >= -9.0 && lng <= -8.7) {
    return 'Leiria';
  }
  // Setúbal
  if (lat >= 38.4 && lat <= 38.6 && lng >= -9.0 && lng <= -8.7) {
    return 'Setúbal';
  }
  // Faro
  if (lat >= 37.0 && lat <= 37.2 && lng >= -8.0 && lng <= -7.8) {
    return 'Faro';
  }
  // Évora
  if (lat >= 38.4 && lat <= 38.6 && lng >= -7.9 && lng <= -7.6) {
    return 'Évora';
  }
  // Beja
  if (lat >= 38.0 && lat <= 38.1 && lng >= -7.9 && lng <= -7.8) {
    return 'Beja';
  }
  // Santarém
  if (lat >= 39.2 && lat <= 39.3 && lng >= -8.7 && lng <= -8.6) {
    return 'Santarém';
  }
  // Viseu
  if (lat >= 40.6 && lat <= 40.7 && lng >= -7.9 && lng <= -7.9) {
    return 'Viseu';
  }
  // Viana do Castelo
  if (lat >= 41.6 && lat <= 41.7 && lng >= -8.9 && lng <= -8.8) {
    return 'Viana do Castelo';
  }
  // Vila Real
  if (lat >= 41.2 && lat <= 41.3 && lng >= -7.8 && lng <= -7.7) {
    return 'Vila Real';
  }
  // Bragança
  if (lat >= 41.7 && lat <= 41.9 && lng >= -6.9 && lng <= -6.7) {
    return 'Bragança';
  }
  // Guarda
  if (lat >= 40.5 && lat <= 40.6 && lng >= -7.3 && lng <= -7.2) {
    return 'Guarda';
  }
  // Castelo Branco
  if (lat >= 39.8 && lat <= 39.9 && lng >= -7.5 && lng <= -7.4) {
    return 'Castelo Branco';
  }
  // Portalegre
  if (lat >= 39.2 && lat <= 39.3 && lng >= -7.4 && lng <= -7.4) {
    return 'Portalegre';
  }
  
  return null;
}

/**
 * Check if coordinates are in Portugal
 */
export function isInPortugal(lat, lng) {
  // Mainland Portugal bounds
  if (lat >= 36.8 && lat <= 42.2 && lng >= -9.5 && lng <= -6.2) {
    return true;
  }
  
  // Açores bounds (simplified)
  if (lat >= 36.8 && lat <= 39.5 && lng >= -31.2 && lng <= -24.9) {
    return true;
  }
  
  // Madeira bounds (simplified)
  if (lat >= 32.6 && lat <= 33.1 && lng >= -17.3 && lng <= -16.1) {
    return true;
  }
  
  return false;
}

/**
 * Detect user district on first visit
 * Returns Promise<district: string | null>
 */
export function detectUserDistrict() {
  return new Promise((resolve) => {
    // Check if already detected
    const savedDistrict = localStorage.getItem('opstop_auto_detected_district');
    const hasAskedBefore = localStorage.getItem('opstop_geolocation_asked');
    
    if (savedDistrict && hasAskedBefore) {
      resolve(savedDistrict);
      return;
    }
    
    // Check if geolocation is supported
    if (!navigator.geolocation) {
      console.log('Geolocation not supported');
      resolve(null);
      return;
    }
    
    // Ask for permission (only once)
    if (hasAskedBefore === 'denied') {
      resolve(null);
      return;
    }
    
    // Get current position
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        
        // Validate if location is in Portugal
        if (!isInPortugal(lat, lng)) {
          console.log('Location outside Portugal');
          localStorage.setItem('opstop_geolocation_asked', 'denied');
          resolve(null);
          return;
        }
        
        // Get district from coordinates
        const district = getDistrictFromCoords(lat, lng);
        
        if (district) {
          // Save detected district
          localStorage.setItem('opstop_auto_detected_district', district);
          localStorage.setItem('opstop_geolocation_asked', 'granted');
          
          // Also save to districts list if not exists
          const currentDistricts = JSON.parse(localStorage.getItem('opstop_districts') || '[]');
          if (currentDistricts.length === 0 && !currentDistricts.includes(district)) {
            localStorage.setItem('opstop_districts', JSON.stringify([district]));
          }
          
          console.log('Auto-detected district:', district);
          resolve(district);
        } else {
          localStorage.setItem('opstop_geolocation_asked', 'granted');
          resolve(null);
        }
      },
      (error) => {
        console.log('Geolocation error:', error.message);
        localStorage.setItem('opstop_geolocation_asked', error.code === 1 ? 'denied' : 'error');
        resolve(null);
      },
      {
        timeout: 10000,
        enableHighAccuracy: false,
        maximumAge: 3600000 // Cache for 1 hour
      }
    );
  });
}

/**
 * Get auto-detected district from localStorage
 */
export function getAutoDetectedDistrict() {
  return localStorage.getItem('opstop_auto_detected_district');
}

/**
 * Clear auto-detected district
 */
export function clearAutoDetectedDistrict() {
  localStorage.removeItem('opstop_auto_detected_district');
  localStorage.removeItem('opstop_geolocation_asked');
}

