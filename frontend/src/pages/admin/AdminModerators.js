import { adminAPI } from '../../utils/api.js';
import { Icons } from '../../utils/icons.js';

const DISTRICTS = [
  'Aveiro', 'Beja', 'Braga', 'Bragança', 'Castelo Branco', 'Coimbra',
  'Évora', 'Faro', 'Guarda', 'Leiria', 'Lisboa', 'Portalegre',
  'Porto', 'Santarém', 'Setúbal', 'Viana do Castelo', 'Vila Real', 'Viseu', 'Açores', 'Madeira'
];

export class AdminModerators {
  static async render() {
    return `
      <div style="width: 100%; max-width: 100%;">
        <h1 style="margin: 0 0 1.5rem 0; font-size: 1.75rem; font-weight: 700; color: var(--text-primary);">Moderadores</h1>
        
        <!-- Filters -->
        <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md); margin-bottom: 1.5rem;">
          <h2 style="font-size: 1rem; font-weight: 600; margin-bottom: 1rem; color: var(--text-primary);">Filtros</h2>
          <div class="admin-filters-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <div>
              <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Distrito</label>
              <select id="moderators-district" class="input" multiple style="width: 100%; min-height: 38px; padding: 0.5rem;">
                ${DISTRICTS.map(d => `
                  <option value="${d}">${d}</option>
                `).join('')}
              </select>
            </div>
            <div>
              <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Tipo</label>
              <select id="moderators-type" class="input" style="width: 100%;">
                <option value="">Todos</option>
                <option value="pending">Pendentes</option>
                <option value="active">Ativos</option>
              </select>
            </div>
          </div>
        </div>

        <div id="admin-moderators-list" class="loading">
          <div class="spinner"></div>
        </div>
      </div>
    `;
  }

  static async init() {
    await this.loadModerators();
    this.setupFilters();
  }

  static setupFilters() {
    const districtSelect = document.getElementById('moderators-district');
    const typeSelect = document.getElementById('moderators-type');
    
    const loadWithFilters = () => {
      const selectedDistricts = districtSelect ? Array.from(districtSelect.selectedOptions).map(opt => opt.value) : [];
      const district = selectedDistricts.length > 0 ? selectedDistricts[0] : '';
      
      this.loadModerators({
        district: district,
        type: typeSelect?.value || ''
      });
    };

    districtSelect?.addEventListener('change', loadWithFilters);
    typeSelect?.addEventListener('change', loadWithFilters);
  }

  static async loadModerators(params = {}) {
    const container = document.getElementById('admin-moderators-list');
    if (!container) return;

    try {
      const [moderators, applications] = await Promise.all([
        adminAPI.getModerators({}),
        adminAPI.getModeratorApplications()
      ]);

      const mods = moderators.moderators || [];
      const apps = applications || [];

      const type = params.type || '';
      const district = params.district?.toLowerCase() || '';

      let filteredApps = apps;
      let filteredMods = mods;

      if (district) {
        filteredApps = apps.filter(app => app.district?.toLowerCase().includes(district));
        filteredMods = mods.filter(mod => mod.districtModerator?.toLowerCase().includes(district));
      }

      if (type === 'pending') {
        filteredMods = [];
      } else if (type === 'active') {
        filteredApps = [];
      }

      container.innerHTML = `
        ${filteredApps.length > 0 ? `
          <div style="margin-bottom: 2rem;">
            <h2 style="margin-bottom: 1rem; font-size: 1.25rem; font-weight: 600; color: var(--text-primary); display: flex; align-items: center; gap: 0.5rem;">
              <span style="display: inline-flex; align-items: center; width: 20px; height: 20px; color: var(--warning);">${Icons.eye}</span>
              Candidaturas Pendentes (${filteredApps.length})
            </h2>
            <div style="display: flex; flex-direction: column; gap: 1rem;">
              ${filteredApps.map(app => `
                <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md); border-left: 3px solid var(--warning);">
                  <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem; flex-wrap: wrap; gap: 1rem;">
                    <div style="flex: 1; min-width: 200px;">
                      <div style="font-weight: 600; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 1.125rem;">
                        ${app.userId?.username || 'Anónimo'}
                      </div>
                      <div style="font-size: 0.875rem; color: var(--text-secondary);">
                        <span style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
                          <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.users}</span>
                          Distrito: <strong>${app.district || 'N/A'}</strong>
                        </span>
                        ${app.createdAt || app.$createdAt ? `
                          <span style="display: flex; align-items: center; gap: 0.5rem;">
                            <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.eye}</span>
                            ${new Date(app.createdAt || app.$createdAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        ` : ''}
                      </div>
                    </div>
                    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                      <button class="btn btn-sm btn-primary" onclick="AdminModerators.approveApplication('${app.id || app._id}')" style="display: flex; align-items: center; gap: 0.5rem;">
                        <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.checkCircle}</span>
                        Aprovar
                      </button>
                      <button class="btn btn-sm btn-danger" onclick="AdminModerators.rejectApplication('${app.id || app._id}')" style="display: flex; align-items: center; gap: 0.5rem;">
                        <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.ban}</span>
                        Rejeitar
                      </button>
                    </div>
                  </div>
                  ${app.motivation ? `
                    <div style="background: var(--bg-primary); padding: 0.75rem; border-radius: var(--radius-sm);">
                      <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-secondary); margin-bottom: 0.25rem; text-transform: uppercase;">Motivação:</div>
                      <div style="font-size: 0.875rem; color: var(--text-primary); line-height: 1.5;">${app.motivation}</div>
                    </div>
                  ` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
        
        <div>
          <h2 style="margin-bottom: 1rem; font-size: 1.25rem; font-weight: 600; color: var(--text-primary); display: flex; align-items: center; gap: 0.5rem;">
            <span style="display: inline-flex; align-items: center; width: 20px; height: 20px; color: var(--success);">${Icons.checkCircle}</span>
            Moderadores Ativos (${filteredMods.length})
          </h2>
          ${filteredMods.length > 0 ? `
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1rem;">
              ${filteredMods.map(mod => `
                <div style="background: var(--bg-secondary); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
                  <div style="font-weight: 600; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 1rem;">
                    ${mod.username || 'Anónimo'}
                  </div>
                  <div style="font-size: 0.875rem; color: var(--text-secondary); display: flex; align-items: center; gap: 0.5rem;">
                    <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.users}</span>
                    Distrito: <strong>${mod.districtModerator || 'N/A'}</strong>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">Nenhum moderador ativo.</p>'}
        </div>
      `;
    } catch (error) {
      container.innerHTML = `<p style="color: var(--danger); text-align: center; padding: 2rem;">Erro ao carregar moderadores: ${error.message}</p>`;
      console.error('Error loading moderators:', error);
    }
  }

  static async approveApplication(id) {
    if (!confirm('Tens a certeza que queres aprovar esta candidatura?')) {
      return;
    }

    try {
      await adminAPI.approveModeratorApplication(id);
      alert('Candidatura aprovada com sucesso! O utilizador receberá uma notificação.');
      await this.loadModerators();
    } catch (error) {
      alert('Erro ao aprovar candidatura: ' + (error.error || error.message));
    }
  }

  static async rejectApplication(id) {
    const reason = prompt('Motivo da rejeição (opcional):');
    if (reason === null) return;

    try {
      await adminAPI.rejectModeratorApplication(id, reason);
      alert('Candidatura rejeitada.');
      await this.loadModerators();
    } catch (error) {
      alert('Erro ao rejeitar candidatura: ' + (error.error || error.message));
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
window.AdminModerators = AdminModerators;
