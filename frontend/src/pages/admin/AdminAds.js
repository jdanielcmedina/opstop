import { adminAPI } from '../../utils/api.js';
import { Icons } from '../../utils/icons.js';

const DISTRICTS = [
  'Aveiro', 'Beja', 'Braga', 'Bragança', 'Castelo Branco', 'Coimbra',
  'Évora', 'Faro', 'Guarda', 'Leiria', 'Lisboa', 'Portalegre',
  'Porto', 'Santarém', 'Setúbal', 'Viana do Castelo', 'Vila Real', 'Viseu', 'Açores', 'Madeira'
];

export class AdminAds {
  static async render() {
    return `
      <div style="width: 100%; max-width: 100%;">
        <h1 style="margin: 0 0 1.5rem 0; font-size: 1.75rem; font-weight: 700; color: var(--text-primary);">Anúncios</h1>
        
        <!-- Filters -->
        <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md); margin-bottom: 1.5rem;">
          <h2 style="font-size: 1rem; font-weight: 600; margin-bottom: 1rem; color: var(--text-primary);">Filtros</h2>
          <div class="admin-filters-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <div>
              <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Distrito</label>
              <select id="ads-district" class="input" multiple style="width: 100%; min-height: 38px; padding: 0.5rem;">
                ${DISTRICTS.map(d => `
                  <option value="${d}">${d}</option>
                `).join('')}
              </select>
            </div>
            <div>
              <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Estado</label>
              <select id="ads-status" class="input" style="width: 100%;">
                <option value="">Todos</option>
                <option value="pending">Pendentes</option>
                <option value="approved">Aprovados</option>
                <option value="rejected">Rejeitados</option>
                <option value="active">Ativos</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Ads List -->
        <div id="admin-ads-list" class="loading">
          <div class="spinner"></div>
        </div>
      </div>
    `;
  }

  static async init() {
    await this.loadAds();
    this.setupFilters();
  }

  static setupFilters() {
    const districtSelect = document.getElementById('ads-district');
    const statusSelect = document.getElementById('ads-status');

    const loadWithFilters = () => {
      const selectedDistricts = districtSelect ? Array.from(districtSelect.selectedOptions).map(opt => opt.value) : [];
      const district = selectedDistricts.length > 0 ? selectedDistricts[0] : '';
      
      this.loadAds({
        district: district,
        status: statusSelect?.value || ''
      });
    };

    districtSelect?.addEventListener('change', loadWithFilters);
    statusSelect?.addEventListener('change', loadWithFilters);
  }

  static async loadAds(params = {}) {
    const container = document.getElementById('admin-ads-list');
    if (!container) return;

    try {
      const ads = await adminAPI.getAds(params);
      const adsList = ads.ads || [];

      if (adsList.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">Nenhum anúncio encontrado.</p>';
        return;
      }

      container.innerHTML = adsList.map(ad => `
        <div style="background: var(--bg-secondary); padding: 1.5rem; margin-bottom: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem; flex-wrap: wrap; gap: 1rem;">
            <div style="flex: 1; min-width: 200px;">
              <div style="font-weight: 600; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 1.125rem;">
                ${ad.title || 'Sem título'}
              </div>
              <div style="font-size: 0.875rem; color: var(--text-secondary); display: flex; flex-wrap: wrap; gap: 1rem;">
                <span style="display: flex; align-items: center; gap: 0.5rem;">
                  <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.users}</span>
                  ${ad.district || 'Nacional'}
                </span>
                ${ad.createdAt || ad.$createdAt ? `
                  <span style="display: flex; align-items: center; gap: 0.5rem;">
                    <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.eye}</span>
                    ${new Date(ad.createdAt || ad.$createdAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                ` : ''}
              </div>
            </div>
            <span style="font-size: 0.75rem; padding: 0.25rem 0.5rem; background: ${this.getStatusColor(ad.status)}; color: white; border-radius: 10px; font-weight: 600; flex-shrink: 0;">
              ${this.getStatusLabel(ad.status)}
            </span>
          </div>
          ${ad.imageUrl ? `
            <div style="margin-bottom: 1rem; border-radius: var(--radius-sm); overflow: hidden;">
              <img src="${ad.imageUrl}" alt="Ad" style="width: 100%; height: 200px; object-fit: cover;">
            </div>
          ` : ''}
          ${ad.description ? `
            <div style="margin-bottom: 1rem; font-size: 0.875rem; color: var(--text-primary); line-height: 1.5;">
              ${ad.description}
            </div>
          ` : ''}
          <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
            ${ad.status === 'pending' ? `
              <button class="btn btn-sm btn-primary" onclick="AdminAds.approveAd('${ad.id || ad._id}')" style="display: flex; align-items: center; gap: 0.5rem;">
                <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.checkCircle}</span>
                Aprovar
              </button>
              <button class="btn btn-sm btn-danger" onclick="AdminAds.rejectAd('${ad.id || ad._id}')" style="display: flex; align-items: center; gap: 0.5rem;">
                <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.ban}</span>
                Rejeitar
              </button>
            ` : ''}
            <button class="btn btn-sm btn-secondary" onclick="AdminAds.viewAd('${ad.id || ad._id}')" style="display: flex; align-items: center; gap: 0.5rem;">
              <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.eye}</span>
              Ver Detalhes
            </button>
          </div>
        </div>
      `).join('');
    } catch (error) {
      container.innerHTML = `<p style="color: var(--danger); text-align: center; padding: 2rem;">Erro ao carregar anúncios: ${error.message}</p>`;
      console.error('Error loading ads:', error);
    }
  }

  static getStatusLabel(status) {
    const labels = {
      pending: 'Pendente',
      approved: 'Aprovado',
      rejected: 'Rejeitado',
      active: 'Ativo',
      inactive: 'Inativo'
    };
    return labels[status] || status;
  }

  static getStatusColor(status) {
    const colors = {
      pending: 'var(--warning)',
      approved: 'var(--success)',
      rejected: 'var(--danger)',
      active: 'var(--success)',
      inactive: 'var(--danger)'
    };
    return colors[status] || 'var(--text-secondary)';
  }

  static async approveAd(id) {
    if (!confirm('Tens a certeza que queres aprovar este anúncio?')) {
      return;
    }

    try {
      await adminAPI.approveAd(id);
      alert('Anúncio aprovado com sucesso!');
      await this.loadAds();
    } catch (error) {
      alert('Erro ao aprovar anúncio: ' + (error.error || error.message));
    }
  }

  static async rejectAd(id) {
    const reason = prompt('Motivo da rejeição (opcional):');
    if (reason === null) return;

    try {
      await adminAPI.rejectAd(id, reason);
      alert('Anúncio rejeitado.');
      await this.loadAds();
    } catch (error) {
      alert('Erro ao rejeitar anúncio: ' + (error.error || error.message));
    }
  }

  static async viewAd(id) {
    try {
      const ad = await adminAPI.getAd(id);
      if (!ad) {
        alert('Anúncio não encontrado');
        return;
      }

      const statusLabels = {
        pending: 'Pendente',
        approved: 'Aprovado',
        rejected: 'Rejeitado',
        active: 'Ativo',
        inactive: 'Inativo'
      };

      const modalContent = `
        <div style="position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 1rem;" onclick="if(event.target === this) AdminAds.closeAdModal()">
          <div style="background: var(--bg-primary); border-radius: var(--radius-md); box-shadow: var(--shadow-lg); max-width: 600px; width: calc(100% - 2rem); max-height: 90vh; overflow-y: auto; position: relative;" onclick="event.stopPropagation()">
            <div style="padding: 1.5rem; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center;">
              <h2 style="margin: 0; font-size: 1.25rem; font-weight: 600;">Detalhes do Anúncio</h2>
              <button onclick="AdminAds.closeAdModal()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--text-secondary); padding: 0; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border-radius: 50%;">&times;</button>
            </div>
            <div style="padding: 1.5rem;">
              <div style="margin-bottom: 1rem;">
                <h3 style="margin: 0 0 0.5rem 0; font-size: 1.125rem; font-weight: 600; color: var(--text-primary);">${ad.title || 'Sem título'}</h3>
                <span style="font-size: 0.75rem; padding: 0.25rem 0.5rem; background: ${this.getStatusColor(ad.status)}; color: white; border-radius: 12px; font-weight: 600;">
                  ${statusLabels[ad.status] || ad.status}
                </span>
              </div>
              ${ad.imageUrl ? `
                <div style="margin-bottom: 1rem; border-radius: var(--radius-sm); overflow: hidden;">
                  <img src="${ad.imageUrl}" alt="Ad" style="width: 100%; max-height: 300px; object-fit: contain; background: var(--bg-secondary);">
                </div>
              ` : ''}
              ${ad.description ? `
                <div style="margin-bottom: 1rem; color: var(--text-primary); line-height: 1.6;">
                  <strong>Descrição:</strong><br>
                  ${ad.description}
                </div>
              ` : ''}
              <div style="display: grid; gap: 0.75rem; margin-bottom: 1rem; font-size: 0.875rem;">
                ${ad.district ? `<div><strong>Distrito:</strong> ${ad.district}</div>` : '<div><strong>Tipo:</strong> Nacional</div>'}
                ${ad.link ? `<div><strong>URL:</strong> <a href="${ad.link}" target="_blank" style="color: var(--primary);">${ad.link}</a></div>` : ''}
                ${ad.advertiserName ? `<div><strong>Anunciante:</strong> ${ad.advertiserName}</div>` : ''}
                ${ad.advertiserEmail ? `<div><strong>Email:</strong> ${ad.advertiserEmail}</div>` : ''}
                ${ad.createdAt || ad.$createdAt ? `<div><strong>Criado em:</strong> ${new Date(ad.createdAt || ad.$createdAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>` : ''}
                ${ad.startDate ? `<div><strong>Data de início:</strong> ${new Date(ad.startDate).toLocaleDateString('pt-PT')}</div>` : ''}
                ${ad.endDate ? `<div><strong>Data de fim:</strong> ${new Date(ad.endDate).toLocaleDateString('pt-PT')}</div>` : ''}
              </div>
              ${ad.status === 'pending' ? `
                <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
                  <button class="btn btn-primary btn-sm" onclick="AdminAds.approveAd('${ad.id || ad._id}'); AdminAds.closeAdModal();" style="flex: 1;">
                    Aprovar
                  </button>
                  <button class="btn btn-danger btn-sm" onclick="AdminAds.rejectAd('${ad.id || ad._id}'); AdminAds.closeAdModal();" style="flex: 1;">
                    Rejeitar
                  </button>
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      `;

      const existingModal = document.getElementById('admin-ad-modal');
      if (existingModal) {
        existingModal.remove();
      }

      const modalDiv = document.createElement('div');
      modalDiv.id = 'admin-ad-modal';
      modalDiv.innerHTML = modalContent;
      document.body.appendChild(modalDiv);
    } catch (error) {
      alert('Erro ao carregar anúncio: ' + (error.error || error.message));
    }
  }

  static closeAdModal() {
    const modal = document.getElementById('admin-ad-modal');
    if (modal) {
      modal.remove();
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
window.AdminAds = AdminAds;
window.AdminAds.closeAdModal = AdminAds.closeAdModal;
