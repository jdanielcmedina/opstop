// Reverse geocoding utility to get district from coordinates

const PORTUGUESE_DISTRICTS = [
  'Aveiro', 'Beja', 'Braga', 'Bragança', 'Castelo Branco', 'Coimbra',
  'Évora', 'Faro', 'Guarda', 'Leiria', 'Lisboa', 'Portalegre',
  'Porto', 'Santarém', 'Setúbal', 'Viana do Castelo', 'Vila Real', 'Viseu', 'Açores', 'Madeira'
];

// Map common API district names to our district names
const DISTRICT_MAP = {
  'Aveiro': 'Aveiro',
  'Beja': 'Beja',
  'Braga': 'Braga',
  'Bragança': 'Bragança',
  'Braganza': 'Bragança',
  'Castelo Branco': 'Castelo Branco',
  'Coimbra': 'Coimbra',
  'Évora': 'Évora',
  'Evora': 'Évora',
  'Faro': 'Faro',
  'Guarda': 'Guarda',
  'Leiria': 'Leiria',
  'Lisboa': 'Lisboa',
  'Lisbon': 'Lisboa',
  'Portalegre': 'Portalegre',
  'Porto': 'Porto',
  'Oporto': 'Porto',
  'Santarém': 'Santarém',
  'Santarem': 'Santarém',
  'Setúbal': 'Setúbal',
  'Setubal': 'Setúbal',
  'Viana do Castelo': 'Viana do Castelo',
  'Vila Real': 'Vila Real',
  'Viseu': 'Viseu',
  'Açores': 'Açores',
  'Azores': 'Açores',
  'Madeira': 'Madeira'
};

function normalizeDistrictName(name) {
  if (!name) return null;
  
  // Try exact match first
  if (PORTUGUESE_DISTRICTS.includes(name)) {
    return name;
  }
  
  // Try mapped name
  if (DISTRICT_MAP[name]) {
    return DISTRICT_MAP[name];
  }
  
  // Try case-insensitive match
  const normalized = name.trim();
  const match = PORTUGUESE_DISTRICTS.find(d => 
    d.toLowerCase() === normalized.toLowerCase()
  );
  
  if (match) {
    return match;
  }
  
  // Try mapped name case-insensitive
  const mapKey = Object.keys(DISTRICT_MAP).find(k => 
    k.toLowerCase() === normalized.toLowerCase()
  );
  
  if (mapKey) {
    return DISTRICT_MAP[mapKey];
  }
  
  return null;
}

export async function getDistrictFromCoordinates(lat, lng) {
  try {
    // Use Nominatim (OpenStreetMap) reverse geocoding API
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'OPSTOP App'
        }
      }
    );
    
    if (!response.ok) {
      throw new Error('Geocoding API error');
    }
    
    const data = await response.json();
    
    if (data && data.address) {
      // Try to get district name from address components
      // In Portugal, districts can be in different fields
      const districtName = data.address.state || 
                          data.address.county || 
                          data.address.region ||
                          data.address.district;
      
      if (districtName) {
        const normalized = normalizeDistrictName(districtName);
        return normalized;
      }
    }
    
    return null;
  } catch (error) {
    console.error('Error getting district from coordinates:', error);
    return null;
  }
}

export async function detectUserDistrict() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const district = await getDistrictFromCoordinates(latitude, longitude);
        resolve(district);
      },
      (error) => {
        console.log('Location error:', error);
        resolve(null);
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  });
}
