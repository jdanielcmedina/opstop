/** Free raster tiles — no API key. Carto basemaps started returning "API key required" placeholders. */

export function getMapTileConfig(isDark = false) {
  if (isDark) {
    return {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap',
      subdomains: undefined,
      maxZoom: 16,
    };
  }

  return {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    subdomains: undefined,
    maxZoom: 19,
  };
}
