import { adminAPI } from '../../utils/api.js';
import { Icons } from '../../utils/icons.js';

export class AdminReports {
  static async render() {
    return `
      <div style="width: 100%; max-width: 100%;">
        <h1 style="margin: 0 0 1.5rem 0; font-size: 1.75rem; font-weight: 700; color: var(--text-primary);">Denúncias</h1>
        
        <!-- Filters -->
        <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md); margin-bottom: 1.5rem;">
          <h2 style="font-size: 1rem; font-weight: 600; margin-bottom: 1rem; color: var(--text-primary);">Filtros</h2>
          <div class="admin-filters-grid" style="display: grid; grid-template-columns: 1fr; gap: 1rem;">
            <div>
              <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Estado</label>
              <select id="reports-status" class="input" style="width: 100%;">
                <option value="">Todas</option>
                <option value="pending">Pendentes</option>
                <option value="approved">Resolvidas</option>
                <option value="rejected">Rejeitadas</option>
              </select>
            </div>
          </div>
        </div>
        
        <div id="admin-reports-list" class="loading">
          <div class="spinner"></div>
        </div>
      </div>
    `;
  }

  static async init() {
    await this.loadReports();
    this.setupFilters();
  }

  static setupFilters() {
    const statusSelect = document.getElementById('reports-status');
    statusSelect?.addEventListener('change', () => {
      this.loadReports({ status: statusSelect.value });
    });
  }

  static async loadReports(params = {}) {
    const container = document.getElementById('admin-reports-list');
    if (!container) return;

    try {
      const reportedPosts = await adminAPI.getReportedPosts();
      
      if (!reportedPosts || reportedPosts.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">Nenhuma denúncia pendente.</p>';
        return;
      }

      const status = params.status || '';
      const filtered = status ? reportedPosts.filter(r => {
        if (status === 'pending') return !r.status || r.status === 'pending';
        return r.status === status;
      }) : reportedPosts;

      if (filtered.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">Nenhuma denúncia encontrada com os filtros selecionados.</p>';
        return;
      }

      container.innerHTML = filtered.map(report => `
        <div style="background: var(--bg-secondary); padding: 1.5rem; margin-bottom: 1rem; border-radius: var(--radius-md); border-left: 3px solid ${this.getStatusColor(report.status)};">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem; flex-wrap: wrap; gap: 1rem;">
            <div style="flex: 1; min-width: 200px;">
              <div style="font-weight: 600; margin-bottom: 0.5rem; color: var(--text-primary); font-size: 1.125rem;">
                ${this.getReportTypeLabel(report.reportType)}
              </div>
              <div style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.5rem;">
                Denunciado por: <strong>${report.reportedBy?.username || 'Anónimo'}</strong>
                ${report.createdAt || report.$createdAt ? ` · ${new Date(report.createdAt || report.$createdAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}` : ''}
              </div>
              ${report.status ? `
                <span style="font-size: 0.75rem; padding: 0.25rem 0.5rem; background: ${this.getStatusColor(report.status)}; color: white; border-radius: 10px; font-weight: 600;">
                  ${this.getStatusLabel(report.status)}
                </span>
              ` : ''}
            </div>
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
              ${!report.status || report.status === 'pending' ? `
                <button class="btn btn-sm btn-primary" onclick="AdminReports.reviewReport('${report.id || report._id}', 'approved')" style="display: flex; align-items: center; gap: 0.5rem;">
                  <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.checkCircle}</span>
                  Resolver
                </button>
                <button class="btn btn-sm btn-danger" onclick="AdminReports.reviewReport('${report.id || report._id}', 'rejected')" style="display: flex; align-items: center; gap: 0.5rem;">
                  <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.ban}</span>
                  Rejeitar
                </button>
              ` : ''}
              ${report.reportedItemId ? `
                <button class="btn btn-sm btn-secondary" onclick="AdminPage.viewPostModal('${report.reportedItemId}')" style="display: flex; align-items: center; gap: 0.5rem;">
                  <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.eye}</span>
                  Ver Publicação
                </button>
              ` : ''}
            </div>
          </div>
          ${report.reason ? `
            <div style="background: var(--bg-primary); padding: 0.75rem; border-radius: var(--radius-sm); margin-bottom: 0.75rem;">
              <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-secondary); margin-bottom: 0.25rem; text-transform: uppercase;">Motivo:</div>
              <div style="font-size: 0.875rem; color: var(--text-primary); line-height: 1.5;">${report.reason}</div>
            </div>
          ` : ''}
          ${report.description ? `
            <div style="font-size: 0.875rem; color: var(--text-secondary);">
              <strong>Descrição:</strong> ${report.description}
            </div>
          ` : ''}
        </div>
      `).join('');
    } catch (error) {
      container.innerHTML = `<p style="color: var(--danger); text-align: center; padding: 2rem;">Erro ao carregar denúncias: ${error.message}</p>`;
      console.error('Error loading reports:', error);
    }
  }

  static getReportTypeLabel(type) {
    const labels = {
      spam: 'Spam',
      inappropriate: 'Conteúdo Inadequado',
      harassment: 'Assédio',
      fake: 'Informação Falsa',
      other: 'Outro'
    };
    return labels[type] || type || 'Denúncia';
  }

  static getStatusLabel(status) {
    const labels = {
      pending: 'Pendente',
      approved: 'Resolvida',
      rejected: 'Rejeitada'
    };
    return labels[status] || status || 'Pendente';
  }

  static getStatusColor(status) {
    const colors = {
      pending: 'var(--warning)',
      approved: 'var(--success)',
      rejected: 'var(--danger)'
    };
    return colors[status] || 'var(--warning)';
  }

  static async reviewReport(reportId, status) {
    const actionText = status === 'approved' ? 'resolver' : 'rejeitar';
    if (!confirm(`Tens a certeza que queres ${actionText} esta denúncia?`)) {
      return;
    }

    try {
      await adminAPI.reviewReport(reportId, status);
      alert(`Denúncia ${status === 'approved' ? 'resolvida' : 'rejeitada'} com sucesso.`);
      await this.loadReports();
    } catch (error) {
      alert('Erro ao processar denúncia: ' + (error.error || error.message));
    }
  }
}

// Make available globally
window.AdminReports = AdminReports;
