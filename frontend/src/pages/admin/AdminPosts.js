import { adminAPI, mediaAPI } from '../../utils/api.js';
import { Icons } from '../../utils/icons.js';
import { CATEGORIES } from '../../config.js';
import { getAutoDetectedDistrict } from '../../utils/geolocation.js';

const DISTRICTS = [
  'Aveiro', 'Beja', 'Braga', 'Bragança', 'Castelo Branco', 'Coimbra',
  'Évora', 'Faro', 'Guarda', 'Leiria', 'Lisboa', 'Portalegre',
  'Porto', 'Santarém', 'Setúbal', 'Viana do Castelo', 'Vila Real', 'Viseu', 'Açores', 'Madeira'
];

export class AdminPosts {
  static async render() {
    return `
      <div style="width: 100%; max-width: 100%;">
        <h1 style="margin: 0 0 1.5rem 0; font-size: 1.75rem; font-weight: 700; color: var(--text-primary);">Publicações</h1>
        
        <!-- Filters Section -->
        <div class="admin-posts-filters" style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md); margin-bottom: 1.5rem; border: 1px solid var(--border);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem;">
            <h2 style="font-size: 1rem; font-weight: 600; color: var(--text-primary); margin: 0;">Filtros</h2>
            <button id="posts-clear-filters" class="btn btn-sm btn-secondary" style="font-size: 0.875rem; display: flex; align-items: center; gap: 0.5rem;">
              <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.trash}</span>
              Limpar
            </button>
          </div>
          
          <!-- All Filters in One Row (Desktop) -->
          <div class="admin-filters-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem;">
            <!-- Search -->
            <div>
              <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Pesquisar</label>
              <input type="text" id="posts-search" placeholder="Texto da publicação..." class="input" style="width: 100%;">
            </div>
            
            <!-- District -->
            <div>
              <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Distrito</label>
              <select id="posts-district" class="input" multiple style="width: 100%; min-height: 38px; padding: 0.5rem;">
                ${DISTRICTS.map(d => `
                  <option value="${d}">${d}</option>
                `).join('')}
              </select>
            </div>
            
            <!-- Category -->
            <div>
              <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Categoria</label>
              <select id="posts-category" class="input" style="width: 100%;">
                <option value="">Todas</option>
                ${Object.entries(CATEGORIES).filter(([key]) => key !== 'all').map(([key, cat]) => `
                  <option value="${key}">${cat.label}</option>
                `).join('')}
              </select>
            </div>
            
            <!-- Status -->
            <div>
              <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Estado</label>
              <select id="posts-status" class="input" style="width: 100%;">
                <option value="">Todos</option>
                <option value="true">Ativos</option>
                <option value="false">Inativos</option>
              </select>
            </div>
            
            <!-- Sort -->
            <div>
              <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Ordenar por</label>
              <select id="posts-sort" class="input" style="width: 100%;">
                <option value="createdAt-desc">Mais recentes</option>
                <option value="createdAt-asc">Mais antigas</option>
                <option value="reactions-desc">Mais reações</option>
                <option value="reactions-asc">Menos reações</option>
                <option value="comments-desc">Mais comentários</option>
                <option value="comments-asc">Menos comentários</option>
                <option value="views-desc">Mais vistas</option>
                <option value="views-asc">Menos vistas</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Posts Grid -->
        <div id="admin-posts-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1rem;">
          <div class="loading"><div class="spinner"></div></div>
        </div>

        <!-- Pagination -->
        <div id="admin-posts-pagination" style="margin-top: 2rem; display: flex; justify-content: center; gap: 0.5rem;"></div>
      </div>
    `;
  }

  static async init() {
    // Set auto-detected district in filter if available and no district is set
    const autoDetected = getAutoDetectedDistrict();
    if (autoDetected) {
      const districtSelect = document.getElementById('posts-district');
      if (districtSelect) {
        const option = Array.from(districtSelect.options).find(opt => opt.value === autoDetected);
        if (option) {
          option.selected = true;
        }
      }
    }
    
    await this.loadPosts();
    this.setupFilters();
  }

  static setupFilters() {
    const searchInput = document.getElementById('posts-search');
    const categorySelect = document.getElementById('posts-category');
    const statusSelect = document.getElementById('posts-status');
    const sortSelect = document.getElementById('posts-sort');
    const districtSelect = document.getElementById('posts-district');
    const clearBtn = document.getElementById('posts-clear-filters');

    const loadWithFilters = () => {
      const sort = sortSelect?.value || 'createdAt-desc';
      const selectedDistricts = districtSelect ? Array.from(districtSelect.selectedOptions).map(opt => opt.value) : [];
      const district = selectedDistricts.length > 0 ? selectedDistricts[0] : ''; // Use first selected for API
      
      this.loadPosts({
        search: searchInput?.value || '',
        district: district,
        category: categorySelect?.value || '',
        sortBy: sort?.split('-')[0] || 'createdAt',
        sortOrder: sort?.split('-')[1] || 'desc',
        isActive: statusSelect?.value || ''
      });
    };

    searchInput?.addEventListener('input', debounce(loadWithFilters, 500));
    categorySelect?.addEventListener('change', loadWithFilters);
    statusSelect?.addEventListener('change', loadWithFilters);
    sortSelect?.addEventListener('change', loadWithFilters);
    districtSelect?.addEventListener('change', loadWithFilters);
    
    clearBtn?.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      if (districtSelect) {
        Array.from(districtSelect.options).forEach(opt => opt.selected = false);
      }
      if (categorySelect) categorySelect.value = '';
      if (statusSelect) statusSelect.value = '';
      if (sortSelect) sortSelect.value = 'createdAt-desc';
      loadWithFilters();
    });
  }

  static async loadPosts(params = {}) {
    const container = document.getElementById('admin-posts-grid');
    if (!container) return;

    try {
      const response = await adminAPI.getPosts({ page: 1, limit: 50, ...params });
      const posts = response.posts || [];

      if (posts.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">Nenhuma publicação encontrada.</p>';
        return;
      }

      container.innerHTML = posts.map(post => `
        <div style="background: var(--bg-secondary); padding: 1rem; border-radius: var(--radius-md); cursor: pointer; border: 1px solid var(--border);" 
             onclick="AdminPage.viewPostModal('${post.id || post._id}')">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.75rem;">
            <div style="flex: 1; min-width: 0;">
              <div style="font-weight: 600; margin-bottom: 0.5rem; color: var(--text-primary); line-height: 1.4; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">
                ${post.description || 'Sem descrição'}
              </div>
              <div style="font-size: 0.75rem; color: var(--text-secondary);">
                Por: ${post.userId?.username || 'Anónimo'} · ${post.district || 'N/A'}
              </div>
            </div>
            <span style="font-size: 0.7rem; padding: 0.2rem 0.4rem; background: ${post.isActive ? 'var(--success-light)' : 'var(--danger-light)'}; color: ${post.isActive ? 'var(--success)' : 'var(--danger)'}; border-radius: 10px; font-weight: 600; flex-shrink: 0; margin-left: 0.5rem;">
              ${post.isActive ? 'Ativo' : 'Inativo'}
            </span>
          </div>
          ${post.mediaUrls && post.mediaUrls.length > 0 ? `
            <div style="margin-top: 0.75rem; border-radius: var(--radius-sm); overflow: hidden;">
              <img src="${mediaAPI.getUrl(post.mediaUrls[0])}" alt="Post" style="width: 100%; height: 150px; object-fit: cover;">
            </div>
          ` : ''}
          <div style="display: flex; gap: 1rem; margin-top: 0.75rem; font-size: 0.75rem; color: var(--text-secondary); align-items: center;">
            <span style="display: flex; align-items: center; gap: 0.25rem;">
              <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.eye}</span>
              ${post.viewCount || 0}
            </span>
            <span style="display: flex; align-items: center; gap: 0.25rem;">
              <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.thumbsUp}</span>
              ${post.reactionCount || 0}
            </span>
            <span style="display: flex; align-items: center; gap: 0.25rem;">
              <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.messageSquare}</span>
              ${post.commentCount || 0}
            </span>
          </div>
        </div>
      `).join('');
    } catch (error) {
      container.innerHTML = `<p style="color: var(--danger); text-align: center; padding: 2rem;">Erro ao carregar publicações: ${error.message}</p>`;
      console.error('Error loading posts:', error);
    }
  }
}

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Make available globally
window.AdminPosts = AdminPosts;
