import { getUser, isAuthenticated } from '../utils/auth.js';
import { adsAPI } from '../utils/api.js';
import { Icons } from '../utils/icons.js';

export class AdvertiserDashboardPage {
  static render() {
    const user = getUser();
    const isAuth = isAuthenticated();

    // Check if user is advertiser or admin
    if (!isAuth || (user?.role !== 'advertiser' && user?.role !== 'admin')) {
      return `
        <div class="container" style="max-width: 600px; margin: 3rem auto; padding: 2rem; text-align: center;">
          <h1 style="color: var(--danger); margin-bottom: 1rem;">Acesso Negado</h1>
          <p style="color: var(--text-secondary); margin-bottom: 2rem;">
            Esta página é apenas acessível para anunciantes.
          </p>
          <a href="/ads" class="btn btn-primary">Criar Conta de Anunciante</a>
        </div>
      `;
    }

    return `
      <div class="container" style="max-width: 1400px; margin: 2rem auto; padding: 2rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; flex-wrap: wrap; gap: 1rem;">
          <h1>Dashboard de Anunciante</h1>
          <a href="/ads" class="btn btn-primary">Criar Novo Anúncio</a>
        </div>

        <div id="ads-list" style="display: grid; gap: 1.5rem;">
          <div class="loading"><div class="spinner"></div></div>
        </div>
      </div>
    `;
  }

  static async init() {
    const user = getUser();
    if (!isAuthenticated() || (user?.role !== 'advertiser' && user?.role !== 'admin')) {
      return;
    }

    await this.loadAds();
  }

  static async loadAds() {
    const container = document.getElementById('ads-list');
    if (!container) return;

    try {
      const ads = await adsAPI.getMyAds();

      if (!ads || ads.length === 0) {
        container.innerHTML = `
          <div style="text-align: center; padding: 3rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
            <p style="color: var(--text-secondary); margin-bottom: 1rem;">Ainda não criaste nenhum anúncio.</p>
            <a href="/ads" class="btn btn-primary">Criar Primeiro Anúncio</a>
          </div>
        `;
        return;
      }

      container.innerHTML = ads.map(ad => `
        <div style="padding: 1.5rem; background: var(--bg-primary); border-radius: var(--radius); border: 1px solid var(--border); border-left: 4px solid ${this.getStatusColor(ad.status)};">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem; flex-wrap: wrap; gap: 1rem;">
            <div style="flex: 1;">
              <h3 style="margin-bottom: 0.5rem;">${ad.title}</h3>
              <div style="display: flex; gap: 1rem; flex-wrap: wrap; font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.5rem;">
                <span><strong>Estado:</strong> ${this.getStatusLabel(ad.status)}</span>
                <span style="display: inline-flex; align-items: center; gap: 0.25rem;"><strong>Tipo:</strong> ${ad.targetType === 'national' ? `<span style="display: inline-flex; align-items: center;">${Icons.globe}</span> Nacional` : `<span style="display: inline-flex; align-items: center;">${Icons.mapPin}</span> ${ad.targetDistrict}`}</span>
                ${ad.monthlyPrice ? `<span><strong>Preço:</strong> €${ad.monthlyPrice}/mês</span>` : ''}
              </div>
              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 1rem; margin-top: 1rem;">
                <div style="text-align: center; padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                  <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${ad.totalImpressions || 0}</div>
                  <div style="font-size: 0.75rem; color: var(--text-secondary);">Impressões</div>
                </div>
                <div style="text-align: center; padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                  <div style="font-size: 1.5rem; font-weight: 700; color: var(--success);">${ad.totalClicks || 0}</div>
                  <div style="font-size: 0.75rem; color: var(--text-secondary);">Cliques</div>
                </div>
                <div style="text-align: center; padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                  <div style="font-size: 1.5rem; font-weight: 700; color: var(--info);">
                    ${ad.totalImpressions > 0 ? ((ad.totalClicks / ad.totalImpressions) * 100).toFixed(2) : 0}%
                  </div>
                  <div style="font-size: 0.75rem; color: var(--text-secondary);">CTR</div>
                </div>
              </div>
            </div>
            <div style="display: flex; gap: 0.5rem; flex-direction: column;">
              <button class="btn btn-sm btn-primary" onclick="AdvertiserDashboardPage.viewStats('${ad.id}')" style="display: flex; align-items: center; gap: 0.5rem; justify-content: center;">
                <span style="display: inline-flex; align-items: center;">${Icons.barChart}</span> Estatísticas Detalhadas
              </button>
            </div>
          </div>
          ${ad.description ? `<p style="color: var(--text-secondary); margin-bottom: 0.5rem; font-size: 0.875rem;">${ad.description}</p>` : ''}
          ${ad.status === 'pending' ? `
            <div style="padding: 0.75rem; background: var(--warning-bg, #fef3c7); border-radius: var(--radius-sm); margin-top: 1rem;">
              <strong style="display: inline-flex; align-items: center; gap: 0.5rem;"><span style="display: inline-flex; align-items: center;">${Icons.clock}</span> Aguardando aprovação do administrador</strong>
            </div>
          ` : ''}
          ${ad.status === 'rejected' && ad.rejectionReason ? `
            <div style="padding: 0.75rem; background: var(--danger-bg, #fee2e2); border-radius: var(--radius-sm); margin-top: 1rem;">
              <strong style="display: inline-flex; align-items: center; gap: 0.5rem;"><span style="display: inline-flex; align-items: center;">${Icons.x}</span> Rejeitado:</strong> ${ad.rejectionReason}
            </div>
          ` : ''}
          ${ad.status === 'approved' && ad.isActive ? `
            <div style="padding: 0.75rem; background: var(--success-bg, #d1fae5); border-radius: var(--radius-sm); margin-top: 1rem;">
              <strong style="display: inline-flex; align-items: center; gap: 0.5rem;"><span style="display: inline-flex; align-items: center;">${Icons.check}</span> Anúncio ativo</strong> - A ser exibido em todas as visualizações relevantes
            </div>
          ` : ''}
        </div>
      `).join('');
    } catch (error) {
      console.error('Error loading ads:', error);
      container.innerHTML = `<p style="color: var(--danger);">Erro ao carregar anúncios</p>`;
    }
  }

  static getStatusLabel(status) {
    const labels = {
      pending: 'Pendente',
      approved: 'Aprovado',
      rejected: 'Rejeitado'
    };
    return labels[status] || status;
  }

  static getStatusColor(status) {
    const colors = {
      pending: 'var(--warning)',
      approved: 'var(--success)',
      rejected: 'var(--danger)'
    };
    return colors[status] || 'var(--text-secondary)';
  }

  static async viewStats(adId) {
    try {
      const data = await adsAPI.getStats(adId);
      
      // Get impressions timeline (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.style.cssText = 'position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 1rem;';
      modal.innerHTML = `
        <div class="modal" style="background: var(--bg-primary); border-radius: var(--radius); max-width: 900px; width: 100%; max-height: 90vh; overflow-y: auto; box-shadow: var(--shadow-lg);">
          <div style="padding: 1.5rem; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center;">
            <h2 style="margin: 0; display: flex; align-items: center; gap: 0.5rem;">
              <span style="display: inline-flex; align-items: center;">${Icons.barChart}</span> Estatísticas: ${data.ad.title}
            </h2>
            <button onclick="this.closest('.modal-overlay').remove()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--text-secondary);">&times;</button>
          </div>
          <div style="padding: 1.5rem;">
            <!-- Summary Cards -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem; margin-bottom: 2rem;">
              <div style="padding: 1.5rem; background: var(--bg-secondary); border-radius: var(--radius-sm); text-align: center; border-left: 3px solid var(--primary);">
                <div style="font-size: 2.5rem; font-weight: bold; color: var(--primary); margin-bottom: 0.5rem;">${data.stats.totalImpressions}</div>
                <div style="color: var(--text-secondary); font-size: 0.875rem; font-weight: 600;">Total de Impressões</div>
              </div>
              <div style="padding: 1.5rem; background: var(--bg-secondary); border-radius: var(--radius-sm); text-align: center; border-left: 3px solid var(--success);">
                <div style="font-size: 2.5rem; font-weight: bold; color: var(--success); margin-bottom: 0.5rem;">${data.stats.totalClicks}</div>
                <div style="color: var(--text-secondary); font-size: 0.875rem; font-weight: 600;">Total de Cliques</div>
              </div>
              <div style="padding: 1.5rem; background: var(--bg-secondary); border-radius: var(--radius-sm); text-align: center; border-left: 3px solid var(--info);">
                <div style="font-size: 2.5rem; font-weight: bold; color: var(--info); margin-bottom: 0.5rem;">${data.stats.clickThroughRate}%</div>
                <div style="color: var(--text-secondary); font-size: 0.875rem; font-weight: 600;">Taxa de Clique (CTR)</div>
              </div>
            </div>

            <!-- Impressions by District -->
            <div style="margin-bottom: 2rem;">
              <h3 style="margin-bottom: 1rem; font-size: 1.125rem; display: flex; align-items: center; gap: 0.5rem;">
                <span style="display: inline-flex; align-items: center;">${Icons.mapPin}</span> Impressões por Distrito
              </h3>
              ${data.stats.impressionsByDistrict.length > 0 ? `
                <div style="background: var(--bg-secondary); border-radius: var(--radius-sm); overflow: hidden;">
                  <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                      <tr style="background: var(--bg-tertiary);">
                        <th style="padding: 0.75rem; text-align: left; font-weight: 600;">Distrito</th>
                        <th style="padding: 0.75rem; text-align: right; font-weight: 600;">Impressões</th>
                        <th style="padding: 0.75rem; text-align: right; font-weight: 600;">%</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${data.stats.impressionsByDistrict.map((item, index) => {
                        const percentage = ((item.count / data.stats.totalImpressions) * 100).toFixed(1);
                        return `
                          <tr style="border-bottom: 1px solid var(--border); ${index % 2 === 0 ? 'background: var(--bg-primary);' : ''}">
                            <td style="padding: 0.75rem;">${item.district || 'Desconhecido'}</td>
                            <td style="padding: 0.75rem; text-align: right; font-weight: 600;">${item.count}</td>
                            <td style="padding: 0.75rem; text-align: right; color: var(--text-secondary);">${percentage}%</td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              ` : '<p style="color: var(--text-secondary); padding: 2rem; text-align: center;">Ainda não há impressões registadas.</p>'}
            </div>

            <!-- Clicks by District -->
            <div style="margin-bottom: 2rem;">
              <h3 style="margin-bottom: 1rem; font-size: 1.125rem; display: flex; align-items: center; gap: 0.5rem;">
                <span style="display: inline-flex; align-items: center;">${Icons.mouse}</span> Cliques por Distrito
              </h3>
              ${data.stats.clicksByDistrict.length > 0 ? `
                <div style="background: var(--bg-secondary); border-radius: var(--radius-sm); overflow: hidden;">
                  <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                      <tr style="background: var(--bg-tertiary);">
                        <th style="padding: 0.75rem; text-align: left; font-weight: 600;">Distrito</th>
                        <th style="padding: 0.75rem; text-align: right; font-weight: 600;">Cliques</th>
                        <th style="padding: 0.75rem; text-align: right; font-weight: 600;">%</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${data.stats.clicksByDistrict.map((item, index) => {
                        const percentage = data.stats.totalClicks > 0 ? ((item.count / data.stats.totalClicks) * 100).toFixed(1) : 0;
                        return `
                          <tr style="border-bottom: 1px solid var(--border); ${index % 2 === 0 ? 'background: var(--bg-primary);' : ''}">
                            <td style="padding: 0.75rem;">${item.district || 'Desconhecido'}</td>
                            <td style="padding: 0.75rem; text-align: right; font-weight: 600; color: var(--success);">${item.count}</td>
                            <td style="padding: 0.75rem; text-align: right; color: var(--text-secondary);">${percentage}%</td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              ` : '<p style="color: var(--text-secondary); padding: 2rem; text-align: center;">Ainda não há cliques registados.</p>'}
            </div>

            <!-- Recent Activity -->
            ${data.stats.recentImpressions && data.stats.recentImpressions.length > 0 ? `
              <div>
                <h3 style="margin-bottom: 1rem; font-size: 1.125rem; display: flex; align-items: center; gap: 0.5rem;">
                  <span style="display: inline-flex; align-items: center;">${Icons.trendingUp}</span> Atividade Recente (últimas 50)
                </h3>
                <div style="background: var(--bg-secondary); border-radius: var(--radius-sm); padding: 1rem; max-height: 300px; overflow-y: auto;">
                  ${data.stats.recentImpressions.slice(0, 50).map(imp => `
                    <div style="padding: 0.5rem; border-bottom: 1px solid var(--border); font-size: 0.875rem; display: flex; justify-content: space-between; align-items: center;">
                      <div>
                        <span style="color: var(--text-secondary);">${new Date(imp.createdAt).toLocaleString('pt-PT')}</span>
                        ${imp.district ? `<span style="color: var(--text-tertiary); margin-left: 0.5rem; display: inline-flex; align-items: center; gap: 0.25rem;"><span style="display: inline-flex; align-items: center;">${Icons.mapPin}</span> ${imp.district}</span>` : ''}
                      </div>
                      <span style="color: ${imp.isClick ? 'var(--success)' : 'var(--text-secondary)'}; font-weight: 600; display: inline-flex; align-items: center; gap: 0.25rem;">
                        <span style="display: inline-flex; align-items: center;">${imp.isClick ? Icons.mouse : Icons.eye}</span> ${imp.isClick ? 'Clique' : 'Impressão'}
                      </span>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      `;
      
      document.body.appendChild(modal);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.remove();
        }
      });
    } catch (error) {
      alert('Erro ao carregar estatísticas: ' + (error.error || error.message));
    }
  }
}

// Make it available globally
window.AdvertiserDashboardPage = AdvertiserDashboardPage;
