import { adsAPI, usersAPI } from '../utils/api.js';
import { getUser, isAuthenticated } from '../utils/auth.js';
import { AdCard } from './AdCard.js';
import { getAutoDetectedDistrict } from '../utils/geolocation.js';

const DISTRICTS = [
  'Aveiro', 'Beja', 'Braga', 'Bragança', 'Castelo Branco', 'Coimbra',
  'Évora', 'Faro', 'Guarda', 'Leiria', 'Lisboa', 'Portalegre',
  'Porto', 'Santarém', 'Setúbal', 'Viana do Castelo', 'Vila Real', 'Viseu', 'Açores', 'Madeira'
];

export class Sidebar {
  static render() {
    const user = getUser();
    const isAuth = isAuthenticated();
    const isPremium = user?.subscriptionPlan === 'premium';
    
    // Get selected districts from user account or session
    let selectedDistricts = [];
    if (isAuth && user?.preferredDistricts && user.preferredDistricts.length > 0) {
      selectedDistricts = user.preferredDistricts;
    } else {
      const stored = localStorage.getItem('opstop_districts');
      if (stored) {
        try {
          selectedDistricts = JSON.parse(stored);
        } catch (e) {
          selectedDistricts = [];
        }
      }
      
      // If no districts selected and we have auto-detected district, use it
      if (selectedDistricts.length === 0) {
        const autoDetected = getAutoDetectedDistrict();
        if (autoDetected) {
          selectedDistricts = [autoDetected];
          localStorage.setItem('opstop_districts', JSON.stringify(selectedDistricts));
        }
      }
    }

    return `
      <aside class="sidebar">
        <!-- District Filter -->
        <div class="sidebar-card">
          <h3 class="sidebar-title">Filtrar por Distrito</h3>
          <div class="district-filter">
            <div style="margin-bottom: 0.75rem; font-size: 0.875rem; color: var(--text-secondary);">
              Seleciona até 3 distritos (${selectedDistricts.length}/3)
            </div>
            <div class="district-tags-container" style="margin-bottom: 0.75rem;">
              <button 
                class="district-tag ${selectedDistricts.length === 0 ? 'active' : ''}" 
                data-district="Todos">
                Todos
              </button>
              ${DISTRICTS.map(district => {
                const isSelected = selectedDistricts.includes(district);
                const isHidden = selectedDistricts.length >= 3 && !isSelected;
                return `
                  <button 
                    class="district-tag ${isSelected ? 'active' : ''}" 
                    data-district="${district}"
                    style="display: ${isHidden ? 'none' : 'inline-block'};"
                    ${selectedDistricts.length >= 3 && !isSelected ? 'disabled' : ''}>
                    ${district}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <!-- Ads Section (only for non-premium users) -->
        ${!isPremium ? `
          <div class="sidebar-card" id="sidebar-ads">
            <h3 class="sidebar-title">Publicidade</h3>
            <div id="sidebar-ads-container">
              <div class="loading" style="padding: 2rem;">
                <div class="spinner"></div>
              </div>
            </div>
          </div>
        ` : ''}

        <!-- Quick Stats (optional) -->
        <div class="sidebar-card">
          <h3 class="sidebar-title">Informação</h3>
          <div class="sidebar-info">
            <p style="font-size: 0.875rem; color: var(--text-secondary); line-height: 1.6;">
              Partilha alertas sobre operações STOP, acidentes, condicionamentos de trânsito e muito mais com a comunidade.
            </p>
            ${!isAuth ? `
              <button class="btn btn-primary btn-sm" id="sidebar-register-btn" style="width: 100%; margin-top: 1rem;">
                Criar Conta Grátis
              </button>
            ` : ''}
          </div>
        </div>
      </aside>
    `;
  }

  static init() {
    // Listen for auto-detected district
    window.addEventListener('district:auto-detected', (e) => {
      const district = e.detail.district;
      const currentDistricts = JSON.parse(localStorage.getItem('opstop_districts') || '[]');
      if (currentDistricts.length === 0 && !currentDistricts.includes(district)) {
        localStorage.setItem('opstop_districts', JSON.stringify([district]));
        // Re-render sidebar to show selected district
        const sidebar = document.querySelector('.sidebar');
        if (sidebar) {
          const newSidebar = Sidebar.render();
          sidebar.outerHTML = newSidebar;
          Sidebar.init();
        }
      }
    });
    
    // District filter tags
    const districtTags = document.querySelectorAll('.district-tag');
    
    let selectedDistricts = [];
    
    // Load current selection
    const user = getUser();
    const isAuth = isAuthenticated();
    if (isAuth && user?.preferredDistricts && user.preferredDistricts.length > 0) {
      selectedDistricts = user.preferredDistricts;
    } else {
      const stored = localStorage.getItem('opstop_districts');
      if (stored) {
        try {
          selectedDistricts = JSON.parse(stored);
        } catch (e) {
          selectedDistricts = [];
        }
      }
    }
    
    // Update UI to reflect current selection
    this.updateDistrictTags(selectedDistricts);
    
    // Function to apply filter immediately
    const applyFilter = async (districts) => {
      const isAuth = isAuthenticated();
      
      if (districts.length === 0) {
        // "Todos" selected
        if (isAuth) {
          // Clear from account
          try {
            await usersAPI.update({ preferredDistricts: [] });
          } catch (error) {
            console.error('Error updating districts:', error);
          }
        } else {
          localStorage.removeItem('opstop_districts');
        }
        localStorage.removeItem('opstop_district');
      } else {
        // Save selected districts
        if (isAuth) {
          // Save to account
          try {
            await usersAPI.update({ preferredDistricts: districts });
          } catch (error) {
            console.error('Error updating districts:', error);
          }
        } else {
          localStorage.setItem('opstop_districts', JSON.stringify(districts));
        }
        // Keep legacy single district for compatibility
        localStorage.setItem('opstop_district', districts[0]);
      }
      
      // Reload feed immediately
      window.dispatchEvent(new CustomEvent('district:change', { detail: { districts: districts } }));
      document.dispatchEvent(new CustomEvent('category:select', { detail: { category: 'all' } }));
    };
    
    // Handle tag clicks - apply filter instantly
    districtTags.forEach(tag => {
      tag.addEventListener('click', async () => {
        const district = tag.dataset.district;
        
        if (district === 'Todos') {
          // Select "Todos" - clear all others
          selectedDistricts = [];
          this.updateDistrictTags([]);
          await applyFilter([]);
        } else {
          // Toggle district selection
          const index = selectedDistricts.indexOf(district);
          if (index > -1) {
            // Deselect
            selectedDistricts.splice(index, 1);
          } else {
            // Select (only if less than 3)
            if (selectedDistricts.length < 3) {
              selectedDistricts.push(district);
            }
          }
          this.updateDistrictTags(selectedDistricts);
          await applyFilter(selectedDistricts);
        }
      });
    });

    // Register button
    const registerBtn = document.getElementById('sidebar-register-btn');
    if (registerBtn) {
      registerBtn.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'auth' } }));
      });
    }

    // Load sidebar ads
    Sidebar.loadSidebarAds();
  }

  static updateDistrictTags(selectedDistricts) {
    const tags = document.querySelectorAll('.district-tag');
    const counter = document.querySelector('.district-filter > div:first-child');
    
    // Update counter
    if (counter) {
      counter.textContent = `Seleciona até 3 distritos (${selectedDistricts.length}/3)`;
    }
    
    tags.forEach(tag => {
      const district = tag.dataset.district;
      const isSelected = selectedDistricts.includes(district);
      const isHidden = selectedDistricts.length >= 3 && district !== 'Todos' && !isSelected;
      
      // Update visual state
      if (district === 'Todos') {
        tag.style.background = selectedDistricts.length === 0 ? 'var(--primary)' : 'var(--bg-primary)';
        tag.style.color = selectedDistricts.length === 0 ? 'white' : 'var(--text-primary)';
      } else {
        tag.style.background = isSelected ? 'var(--primary)' : 'var(--bg-primary)';
        tag.style.color = isSelected ? 'white' : 'var(--text-primary)';
        tag.style.display = isHidden ? 'none' : 'inline-block';
        tag.disabled = selectedDistricts.length >= 3 && !isSelected;
      }
    });
  }

  static async loadSidebarAds() {
    const container = document.getElementById('sidebar-ads-container');
    if (!container) return;

    try {
      const user = getUser();
      const isPremium = user?.subscriptionPlan === 'premium';
      
      if (isPremium) {
        container.innerHTML = '';
        return;
      }

      const district = localStorage.getItem('opstop_district') || null;
      const params = { limit: 3, position: 'sidebar' };
      
      if (district && district !== 'Todos') {
        params.targetType = 'district';
        params.district = district;
      } else {
        params.targetType = 'national';
      }

      const ads = await adsAPI.getAll(params);
      const removedAds = JSON.parse(localStorage.getItem('opstop_removed_ads') || '[]');
      const filteredAds = ads.filter(ad => !removedAds.includes(ad.id));

      if (filteredAds.length === 0) {
        container.innerHTML = '<p style="font-size: 0.875rem; color: var(--text-secondary); text-align: center; padding: 1rem;">Sem publicidade no momento.</p>';
        return;
      }

      container.innerHTML = filteredAds.map(ad => AdCard.render(ad, district)).join('');
      
      // Initialize ad cards
      filteredAds.forEach(ad => {
        AdCard.init(ad.id, district);
      });
    } catch (error) {
      console.error('Error loading sidebar ads:', error);
      container.innerHTML = '<p style="font-size: 0.875rem; color: var(--text-secondary); text-align: center; padding: 1rem;">Erro ao carregar publicidade.</p>';
    }
  }
}

