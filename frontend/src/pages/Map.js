import { postsAPI } from '../utils/api.js';
import { CATEGORIES } from '../config.js';
import { Icons } from '../utils/icons.js';

export class MapPage {
  static render() {
    return `
      <div style="position: relative; width: 100%; height: calc(100vh - 60px); display: flex;">
        <!-- Filters Sidebar (Desktop) -->
        <div id="map-filters" class="map-filters-desktop" style="
          width: 280px;
          background: var(--bg-primary);
          border-right: 1px solid var(--border);
          padding: 1.5rem;
          overflow-y: auto;
          z-index: 400;
          flex-shrink: 0;
        ">
          <h2 style="margin: 0 0 1.5rem 0; font-size: 1.25rem; font-weight: 600; color: var(--text-primary);">
            Filtros do Mapa
          </h2>
          
          <!-- Category Filters -->
          <div style="margin-bottom: 1.5rem;">
            <h3 style="margin: 0 0 0.75rem 0; font-size: 0.875rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em;">
              Categorias
            </h3>
            <div style="display: flex; flex-direction: column; gap: 0.5rem;">
              ${Object.entries(CATEGORIES).map(([key, cat]) => `
                <label style="display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem; border-radius: var(--radius-sm); cursor: pointer; transition: background 0.2s;" 
                       onmouseover="this.style.background='var(--bg-secondary)'" 
                       onmouseout="this.style.background='transparent'">
                  <input type="checkbox" class="category-filter" value="${key}" ${key === 'all' ? 'checked' : ''} 
                         style="width: 18px; height: 18px; cursor: pointer; accent-color: ${cat.color};">
                  <span style="font-size: 0.875rem; color: var(--text-primary); flex: 1;">
                    <span class="badge" style="background: ${cat.color}; color: white; padding: 0.125rem 0.5rem; border-radius: 12px; font-size: 0.75rem; margin-right: 0.5rem;">${cat.label}</span>
                    <span id="category-count-${key}" style="color: var(--text-secondary); font-size: 0.75rem;">(0)</span>
                  </span>
                </label>
              `).join('')}
            </div>
          </div>

          <!-- Statistics -->
          <div style="margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid var(--border);">
            <h3 style="margin: 0 0 0.75rem 0; font-size: 0.875rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em;">
              Estatísticas
            </h3>
            <div id="map-statistics" style="display: flex; flex-direction: column; gap: 0.5rem;">
              ${Object.entries(CATEGORIES).filter(([key]) => key !== 'all').map(([key, cat]) => `
                <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.875rem;">
                  <span style="color: var(--text-secondary);">${cat.label}:</span>
                  <span id="stat-count-${key}" style="font-weight: 600; color: var(--text-primary);">0</span>
                </div>
              `).join('')}
              <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.875rem; margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px solid var(--border);">
                <span style="color: var(--text-secondary); font-weight: 600;">Total:</span>
                <span id="stat-total" style="font-weight: 700; color: var(--primary);">0</span>
              </div>
            </div>
          </div>

          <!-- District Filter (optional) -->
          <div style="margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid var(--border);">
            <h3 style="margin: 0 0 0.75rem 0; font-size: 0.875rem; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em;">
              Distrito
            </h3>
            <select id="district-filter" class="input" style="width: 100%; font-size: 0.875rem;">
              <option value="all">Todos os Distritos</option>
              <option value="Aveiro">Aveiro</option>
              <option value="Beja">Beja</option>
              <option value="Braga">Braga</option>
              <option value="Bragança">Bragança</option>
              <option value="Castelo Branco">Castelo Branco</option>
              <option value="Coimbra">Coimbra</option>
              <option value="Évora">Évora</option>
              <option value="Faro">Faro</option>
              <option value="Guarda">Guarda</option>
              <option value="Leiria">Leiria</option>
              <option value="Lisboa">Lisboa</option>
              <option value="Portalegre">Portalegre</option>
              <option value="Porto">Porto</option>
              <option value="Santarém">Santarém</option>
              <option value="Setúbal">Setúbal</option>
              <option value="Viana do Castelo">Viana do Castelo</option>
              <option value="Vila Real">Vila Real</option>
              <option value="Viseu">Viseu</option>
              <option value="Açores">Açores</option>
              <option value="Madeira">Madeira</option>
            </select>
          </div>
        </div>

        <!-- Map Container -->
        <div id="map-container" style="
          flex: 1;
          position: relative;
          z-index: 1;
        "></div>

        <!-- Mobile Filter Button -->
        <button id="map-filter-toggle" class="map-filter-toggle" style="
          position: absolute;
          top: 1rem;
          left: 1rem;
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: var(--primary);
          color: white;
          border: none;
          box-shadow: var(--shadow-lg);
          z-index: 500;
          cursor: pointer;
          display: none;
          align-items: center;
          justify-content: center;
          font-size: 1.25rem;
          transition: transform 0.2s;
        " title="Filtros">
          ${Icons.settings}
        </button>

        <!-- Mobile Filter Modal -->
        <div id="map-filter-modal" class="hidden map-filter-modal" style="
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          z-index: 600;
          display: none;
        ">
          <div class="map-filter-content" style="
            position: absolute;
            top: 0;
            left: 0;
            width: 280px;
            height: 100%;
            background: var(--bg-primary);
            padding: 1.5rem;
            overflow-y: auto;
            box-shadow: var(--shadow-lg);
            transform: translateX(-100%);
            transition: transform 0.3s ease;
          ">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.5rem;">
              <h2 style="margin: 0; font-size: 1.25rem; font-weight: 600; color: var(--text-primary);">
                Filtros
              </h2>
              <button id="map-filter-close" style="
                width: 32px;
                height: 32px;
                border: none;
                background: transparent;
                color: var(--text-secondary);
                cursor: pointer;
                font-size: 1.5rem;
                line-height: 1;
                padding: 0;
                display: flex;
                align-items: center;
                justify-content: center;
              ">&times;</button>
            </div>
            <div id="map-filters-mobile-content"></div>
          </div>
        </div>

        <!-- Loading Overlay -->
        <div id="map-loading" class="hidden" style="
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          z-index: 1000;
          background: var(--bg-primary);
          padding: 1.5rem 2rem;
          border-radius: var(--radius-md);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
          display: flex;
          align-items: center;
          gap: 1rem;
        ">
          <div class="spinner" style="width: 24px; height: 24px;"></div>
          <span style="color: var(--text-primary); font-size: 0.875rem;">A carregar mapa...</span>
        </div>
      </div>
    `;
  }

  static async init() {
    // Load Leaflet CSS and JS
    await this.loadLeaflet();

    // Initialize map
    this.map = null;
    this.tileLayer = null;
    this.markers = [];
    this.userLocationMarker = null;
    this.posts = [];
    this.selectedCategories = ['all'];
    this.selectedDistrict = 'all';

    // Wait a bit for Leaflet to be available
    setTimeout(() => {
      this.initMap();
      this.loadPosts();
      this.setupFilters();
      this.setupMobileFilters();
      this.handleResize();
      window.addEventListener('resize', () => this.handleResize());
      
      // Listen for theme changes
      this.setupThemeListener();
    }, 100);
  }

  static setupThemeListener() {
    // Watch for theme changes via MutationObserver
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'attributes' && mutation.attributeName === 'data-theme') {
          setTimeout(() => this.updateMapTheme(), 100);
        }
      });
    });

    // Observe documentElement for theme changes
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    // Also listen for custom theme change events
    window.addEventListener('theme:change', () => {
      setTimeout(() => this.updateMapTheme(), 100);
    });
  }

  static updateMapTheme() {
    if (!this.map || !this.tileLayer) return;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    
    // Remove current tile layer
    this.map.removeLayer(this.tileLayer);

    // Add appropriate tile layer based on theme
    if (isDark) {
      // CartoDB Dark Matter for dark mode
      this.tileLayer = window.L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors © <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19
      });
    } else {
      // OpenStreetMap for light mode
      this.tileLayer = window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
      });
    }

    this.tileLayer.addTo(this.map);
  }

  static handleResize() {
    const isMobile = window.innerWidth < 768;
    const desktopFilters = document.getElementById('map-filters');
    const mobileToggle = document.getElementById('map-filter-toggle');
    const mobileModal = document.getElementById('map-filter-modal');
    const mobileContent = document.getElementById('map-filters-mobile-content');

    if (isMobile) {
      // Hide desktop sidebar, show mobile button
      if (desktopFilters) desktopFilters.style.display = 'none';
      if (mobileToggle) mobileToggle.style.display = 'flex';
      
      // Copy filters to mobile modal
      if (desktopFilters && mobileContent) {
        mobileContent.innerHTML = desktopFilters.innerHTML;
        // Re-setup filters in mobile content
        setTimeout(() => {
          this.setupFilters();
        }, 100);
      }
    } else {
      // Show desktop sidebar, hide mobile button
      if (desktopFilters) desktopFilters.style.display = 'block';
      if (mobileToggle) mobileToggle.style.display = 'none';
      if (mobileModal) mobileModal.classList.add('hidden');
    }
  }

  static setupMobileFilters() {
    const toggleBtn = document.getElementById('map-filter-toggle');
    const modal = document.getElementById('map-filter-modal');
    const closeBtn = document.getElementById('map-filter-close');
    const content = document.querySelector('.map-filter-content');

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (modal) {
          modal.classList.remove('hidden');
          modal.style.display = 'block';
          if (content) {
            setTimeout(() => {
              content.style.transform = 'translateX(0)';
            }, 10);
          }
        }
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        this.closeMobileFilters();
      });
    }

    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.closeMobileFilters();
        }
      });
    }
  }

  static closeMobileFilters() {
    const modal = document.getElementById('map-filter-modal');
    const content = document.querySelector('.map-filter-content');
    
    if (content) {
      content.style.transform = 'translateX(-100%)';
    }
    
    setTimeout(() => {
      if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
      }
    }, 300);
  }

  static async loadLeaflet() {
    return new Promise((resolve) => {
      if (window.L) {
        resolve();
        return;
      }

      // Load CSS
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      link.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
      link.crossOrigin = '';
      document.head.appendChild(link);

      // Load JS
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
      script.crossOrigin = '';
      script.onload = () => resolve();
      script.onerror = () => {
        console.error('Failed to load Leaflet');
        resolve(); // Continue anyway
      };
      document.head.appendChild(script);
    });
  }

  static initMap() {
    if (!window.L) {
      console.error('Leaflet not loaded');
      return;
    }

    const container = document.getElementById('map-container');
    if (!container) return;

    // Clear existing map
    if (this.map) {
      this.map.remove();
    }

    // Create map centered on Portugal
    this.map = window.L.map('map-container', {
      zoomControl: true,
      attributionControl: true
    }).setView([39.5, -8.0], 7);

    // Detect current theme
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';

    // Add appropriate tile layer based on theme
    if (isDark) {
      // CartoDB Dark Matter for dark mode
      this.tileLayer = window.L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors © <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19
      });
    } else {
      // OpenStreetMap for light mode
      this.tileLayer = window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
      });
    }

    this.tileLayer.addTo(this.map);

    // Set z-index to ensure map is below modals
    container.style.zIndex = '1';

    // Get user location
    this.getUserLocation();
  }

  static isInPortugal(lat, lng) {
    // Portugal mainland bounds
    const mainlandBounds = {
      north: 42.1543,
      south: 36.8383,
      east: -6.1892,
      west: -9.5260
    };

    // Açores bounds (approximate)
    const acoresBounds = {
      north: 39.8,
      south: 36.9,
      east: -24.5,
      west: -31.3
    };

    // Madeira bounds (approximate)
    const madeiraBounds = {
      north: 33.1,
      south: 32.6,
      east: -16.1,
      west: -17.3
    };

    // Check mainland
    if (lat >= mainlandBounds.south && lat <= mainlandBounds.north &&
        lng >= mainlandBounds.west && lng <= mainlandBounds.east) {
      return true;
    }

    // Check Açores
    if (lat >= acoresBounds.south && lat <= acoresBounds.north &&
        lng >= acoresBounds.west && lng <= acoresBounds.east) {
      return true;
    }

    // Check Madeira
    if (lat >= madeiraBounds.south && lat <= madeiraBounds.north &&
        lng >= madeiraBounds.west && lng <= madeiraBounds.east) {
      return true;
    }

    return false;
  }

  static getUserLocation() {
    if (!navigator.geolocation) {
      console.log('Geolocation not supported');
      return;
    }

    const loadingEl = document.getElementById('map-loading');
    if (loadingEl) {
      loadingEl.innerHTML = '<div class="spinner" style="width: 24px; height: 24px;"></div><span style="color: var(--text-primary); font-size: 0.875rem; margin-left: 1rem;">A obter localização...</span>';
      loadingEl.classList.remove('hidden');
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        // Validate if location is in Portugal
        if (this.isInPortugal(lat, lng)) {
          // Center map on user location
          if (this.map) {
            this.map.setView([lat, lng], 12);
            
            // Add user location marker
            if (this.userLocationMarker) {
              this.map.removeLayer(this.userLocationMarker);
            }

            const userIcon = window.L.divIcon({
              className: 'user-location-marker',
              html: `
                <div style="
                  width: 20px;
                  height: 20px;
                  background: var(--primary);
                  border: 3px solid white;
                  border-radius: 50%;
                  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
                "></div>
              `,
              iconSize: [20, 20],
              iconAnchor: [10, 10]
            });

            this.userLocationMarker = window.L.marker([lat, lng], { icon: userIcon })
              .addTo(this.map)
              .bindPopup('A tua localização', {
                className: 'user-location-popup'
              });
          }
        } else {
          console.log('Location outside Portugal');
          // Show message that location is outside Portugal
          if (loadingEl) {
            loadingEl.innerHTML = '<span style="color: var(--text-secondary); font-size: 0.875rem;">Localização fora de Portugal</span>';
            setTimeout(() => {
              if (loadingEl) loadingEl.classList.add('hidden');
            }, 2000);
          }
        }

        if (loadingEl) {
          loadingEl.classList.add('hidden');
        }
      },
      (error) => {
        console.log('Error getting location:', error);
        if (loadingEl) {
          loadingEl.classList.add('hidden');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  }

  static async loadPosts() {
    const loadingEl = document.getElementById('map-loading');
    if (loadingEl) loadingEl.classList.remove('hidden');

    try {
      const response = await postsAPI.getAll({ limit: 1000 }); // Get more posts for map
      this.posts = response.filter(post => post.latitude && post.longitude);
      this.updateMap();
      this.updateStatistics();
    } catch (error) {
      console.error('Error loading posts for map:', error);
    } finally {
      if (loadingEl) loadingEl.classList.add('hidden');
    }
  }

  static updateMap() {
    if (!this.map || !window.L) return;

    // Clear existing markers
    this.markers.forEach(marker => marker.remove());
    this.markers = [];

    // Filter posts
    const filteredPosts = this.posts.filter(post => {
      // Category filter
      if (!this.selectedCategories.includes('all') && !this.selectedCategories.includes(post.category)) {
        return false;
      }

      // District filter
      if (this.selectedDistrict !== 'all' && post.district !== this.selectedDistrict) {
        return false;
      }

      return true;
    });

    // Add markers
    filteredPosts.forEach(post => {
      if (!post.latitude || !post.longitude) return;

      const category = CATEGORIES[post.category] || CATEGORIES.other;
      const icon = this.createMarkerIcon(category.color, post.category);

      const marker = window.L.marker([post.latitude, post.longitude], { icon })
        .addTo(this.map)
        .bindPopup(this.createPopupContent(post), {
          maxWidth: 300,
          className: 'map-popup'
        });

      // Click event to navigate to post
      marker.on('click', () => {
        // Could navigate to feed with post ID
        // router.navigate(`feed?post=${post.id}`);
      });

      this.markers.push(marker);
    });

    // Fit map to show all markers
    if (this.markers.length > 0) {
      const group = new window.L.featureGroup(this.markers);
      this.map.fitBounds(group.getBounds().pad(0.1));
    }

    // Update category counts
    this.updateCategoryCounts();
  }

  static createMarkerIcon(color, category) {
    if (!window.L) return null;

    // Create custom icon based on category
    const iconHtml = this.getCategoryIcon(category);
    
    return window.L.divIcon({
      className: 'custom-marker',
      html: `
        <div style="
          width: 36px;
          height: 36px;
          background: ${color};
          border: 3px solid white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          color: white;
        ">
          ${iconHtml}
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      popupAnchor: [0, -18]
    });
  }

  static getCategoryIcon(category) {
    // SVG icons for categories (no emojis)
    const icons = {
      'stop': Icons.shield.replace('width="16"', 'width="20"').replace('height="16"', 'height="20"'),
      'accident': Icons.alert.replace('width="16"', 'width="20"').replace('height="16"', 'height="20"'),
      'roubados': Icons.flag.replace('width="16"', 'width="20"').replace('height="16"', 'height="20"'),
      'condicionamentos': Icons.settings.replace('width="16"', 'width="20"').replace('height="16"', 'height="20"'),
      'other': Icons.mapPin.replace('width="16"', 'width="20"').replace('height="16"', 'height="20"')
    };
    return icons[category] || Icons.mapPin.replace('width="16"', 'width="20"').replace('height="16"', 'height="20"');
  }

  static escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  static createPopupContent(post) {
    const category = CATEGORIES[post.category] || CATEGORIES.other;
    const time = new Date(post.createdAt).toLocaleString('pt-PT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    return `
      <div style="min-width: 200px;">
        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
          <span class="badge" style="background: ${category.color}; color: white; padding: 0.25rem 0.5rem; border-radius: 12px; font-size: 0.75rem; font-weight: 600;">
            ${category.label}
          </span>
        </div>
        <p style="margin: 0 0 0.5rem 0; font-size: 0.875rem; color: var(--text-primary); line-height: 1.4;">
          ${this.escapeHtml(this.truncateText(post.description || 'Sem descrição', 100))}
        </p>
        ${post.address ? `
          <p style="margin: 0 0 0.5rem 0; font-size: 0.75rem; color: var(--text-secondary); display: flex; align-items: center; gap: 0.25rem;">
            ${Icons.mapPin}
            ${this.escapeHtml(post.address)}
          </p>
        ` : ''}
        <p style="margin: 0; font-size: 0.75rem; color: var(--text-tertiary);">
          ${time}
        </p>
      </div>
    `;
  }

  static truncateText(text, maxLength) {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  }

  static setupFilters() {
    // Category filters
    document.querySelectorAll('.category-filter').forEach(checkbox => {
      checkbox.addEventListener('change', (e) => {
        if (e.target.value === 'all') {
          // If "all" is checked, uncheck others and select all
          if (e.target.checked) {
            document.querySelectorAll('.category-filter').forEach(cb => {
              if (cb !== e.target) cb.checked = false;
            });
            this.selectedCategories = ['all'];
          }
        } else {
          // If specific category is checked, uncheck "all"
          if (e.target.checked) {
            const allCheckbox = document.querySelector('.category-filter[value="all"]');
            if (allCheckbox) allCheckbox.checked = false;
            this.selectedCategories = Array.from(document.querySelectorAll('.category-filter:checked'))
              .map(cb => cb.value)
              .filter(v => v !== 'all');
          } else {
            this.selectedCategories = Array.from(document.querySelectorAll('.category-filter:checked'))
              .map(cb => cb.value)
              .filter(v => v !== 'all');
            
            // If no categories selected, select "all"
            if (this.selectedCategories.length === 0) {
              const allCheckbox = document.querySelector('.category-filter[value="all"]');
              if (allCheckbox) {
                allCheckbox.checked = true;
                this.selectedCategories = ['all'];
              }
            }
          }
        }
        this.updateMap();
      });
    });

    // District filter
    const districtFilter = document.getElementById('district-filter');
    if (districtFilter) {
      districtFilter.addEventListener('change', (e) => {
        this.selectedDistrict = e.target.value;
        this.updateMap();
      });
    }
  }

  static updateCategoryCounts() {
    Object.keys(CATEGORIES).forEach(key => {
      const count = this.posts.filter(p => p.category === key).length;
      const countEl = document.getElementById(`category-count-${key}`);
      if (countEl) {
        countEl.textContent = `(${count})`;
      }
    });
  }

  static updateStatistics() {
    const stats = {};
    let total = 0;

    Object.keys(CATEGORIES).forEach(key => {
      if (key === 'all') return;
      const count = this.posts.filter(p => p.category === key).length;
      stats[key] = count;
      total += count;
    });

    Object.keys(stats).forEach(key => {
      const statEl = document.getElementById(`stat-count-${key}`);
      if (statEl) {
        statEl.textContent = stats[key];
      }
    });

    const totalEl = document.getElementById('stat-total');
    if (totalEl) {
      totalEl.textContent = total;
    }
  }
}

