import { getUser, isAuthenticated } from '../utils/auth.js';
import { reportsAPI } from '../utils/api.js';

export class ModerationPage {
  static render() {
    const user = getUser();
    const isAuth = isAuthenticated();

    // Check if user is moderator or admin
    if (!isAuth || (user?.role !== 'moderator' && user?.role !== 'admin')) {
      return `
        <div class="container" style="max-width: 600px; margin: 3rem auto; padding: 2rem; text-align: center;">
          <h1 style="color: var(--danger); margin-bottom: 1rem;">Acesso Negado</h1>
          <p style="color: var(--text-secondary); margin-bottom: 2rem;">
            Esta página é apenas acessível para moderadores e administradores.
          </p>
          <a href="/" class="btn btn-primary">Voltar ao Feed</a>
        </div>
      `;
    }

    const isAdmin = user?.role === 'admin';
    const moderatorDistrict = user?.districtModerator;

    return `
      <div class="container" style="max-width: 1200px; margin: 2rem auto; padding: 2rem;">
        <h1 style="margin-bottom: 2rem;">Painel de Moderação</h1>
        
        ${moderatorDistrict && !isAdmin ? `
          <div style="background: var(--bg-secondary); padding: 1rem; border-radius: var(--radius-md); margin-bottom: 2rem;">
            <strong>Distrito:</strong> ${moderatorDistrict}
          </div>
        ` : ''}

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 2rem;">
          <!-- Reports Section -->
          <section style="grid-column: 1 / -1;">
            <h2 style="margin-bottom: 1rem;">Denúncias Pendentes</h2>
            <div id="moderation-reports" style="background: var(--bg-secondary); border-radius: var(--radius-md); padding: 1rem;">
              <div class="loading"><div class="spinner"></div></div>
            </div>
          </section>
        </div>
      </div>
    `;
  }

  static async init() {
    const user = getUser();
    if (!isAuthenticated() || (user?.role !== 'moderator' && user?.role !== 'admin')) {
      return;
    }

    await this.loadReports();
  }

  static async loadReports() {
    const container = document.getElementById('moderation-reports');
    if (!container) return;

    try {
      const reports = await reportsAPI.getPending();
      
      if (!reports || reports.length === 0) {
        container.innerHTML = `
          <p style="color: var(--text-secondary); text-align: center; padding: 2rem;">
            Nenhuma denúncia pendente.
          </p>
        `;
        return;
      }

      container.innerHTML = reports.map(report => `
        <div style="padding: 1rem; margin-bottom: 0.5rem; background: var(--bg-primary); border-radius: var(--radius-sm); border-left: 3px solid var(--danger);">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem; flex-wrap: wrap; gap: 1rem;">
            <div style="flex: 1;">
              <strong>${report.reportType}</strong>
              <div style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 0.25rem;">
                Por: ${report.reportedBy?.username || 'Anónimo'} | 
                ${report.createdAt || report.$createdAt ? new Date(report.createdAt || report.$createdAt).toLocaleDateString('pt-PT') : ''}
              </div>
            </div>
            <div style="display: flex; gap: 0.5rem;">
              <button class="btn btn-sm btn-primary" onclick="ModerationPage.reviewReport('${report.id}', 'approved')">
                Aprovar
              </button>
              <button class="btn btn-sm btn-danger" onclick="ModerationPage.reviewReport('${report.id}', 'rejected')">
                Rejeitar
              </button>
            </div>
          </div>
          <div style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.5rem;">
            <strong>Motivo:</strong> ${report.reason || 'Sem motivo especificado'}
          </div>
          ${report.reportedItemId ? `
            <div style="font-size: 0.875rem; color: var(--text-secondary);">
              <strong>Item ID:</strong> ${report.reportedItemId}
            </div>
          ` : ''}
        </div>
      `).join('');
    } catch (error) {
      console.error('Error loading reports:', error);
      container.innerHTML = `<p style="color: var(--danger);">Erro ao carregar denúncias</p>`;
    }
  }

  static async reviewReport(reportId, action) {
    const actionText = action === 'approved' ? 'aprovar' : 'rejeitar';
    if (!confirm(`Tens a certeza que queres ${actionText} esta denúncia?`)) {
      return;
    }

    try {
      // This would need a moderation endpoint
      // await reportsAPI.review(reportId, action);
      alert(`Denúncia ${action === 'approved' ? 'aprovada' : 'rejeitada'} com sucesso.`);
      await this.loadReports();
    } catch (error) {
      alert('Erro ao processar denúncia: ' + (error.error || error.message));
    }
  }
}

// Make it available globally for onclick handlers
window.ModerationPage = ModerationPage;

