import { getUser, isAuthenticated } from '../utils/auth.js';
import { adminAPI, analyticsAPI } from '../utils/api.js';
import { router } from '../utils/router.js';
import { AdminPostModal } from './admin/AdminPostModal.js';
import { AdminPosts } from './admin/AdminPosts.js';
import { AdminReports } from './admin/AdminReports.js';
import { AdminModerators } from './admin/AdminModerators.js';
import { AdminAds } from './admin/AdminAds.js';
import { Icons } from '../utils/icons.js';

export class AdminPage {
  static render() {
    const user = getUser();
    const isAuth = isAuthenticated();

    if (!isAuth || user?.role !== 'admin') {
      return `
        <div class="container" style="max-width: 600px; margin: 3rem auto; padding: 2rem; text-align: center;">
          <h1 style="color: var(--danger); margin-bottom: 1rem;">Acesso Negado</h1>
          <p style="color: var(--text-secondary); margin-bottom: 2rem;">
            Esta página é apenas acessível para administradores.
          </p>
          <a href="/" class="btn btn-primary">Voltar ao Feed</a>
        </div>
      `;
    }

    return `
      <div class="admin-layout">
        <!-- Sidebar -->
        <aside class="admin-sidebar">
          <nav class="admin-sidebar-nav">
            <button class="admin-nav-item active" data-page="overview">
              Visão Geral
            </button>
            <button class="admin-nav-item" data-page="posts">
              Publicações
            </button>
            <button class="admin-nav-item" data-page="reports">
              Denúncias
            </button>
            <button class="admin-nav-item" data-page="moderators">
              Moderadores
            </button>
            <button class="admin-nav-item" data-page="ads">
              Anúncios
            </button>
            <button class="admin-nav-item" data-page="users">
              Utilizadores
            </button>
            <button class="admin-nav-item" data-page="subscriptions">
              Subscrições
            </button>
            <button class="admin-nav-item" data-page="analytics">
              Analytics
            </button>
          </nav>
        </aside>

        <!-- Content -->
        <main class="admin-content">
          <div id="admin-overview" class="admin-page active">
            <div id="admin-stats" class="loading">
              <div class="spinner"></div>
            </div>
          </div>
            
          <div id="admin-posts" class="admin-page">
            <div id="admin-posts-content"></div>
          </div>

          <div id="admin-reports" class="admin-page">
            <div id="admin-reports-content"></div>
          </div>

          <div id="admin-moderators" class="admin-page">
            <div id="admin-moderators-content"></div>
          </div>

          <div id="admin-ads" class="admin-page">
            <div id="admin-ads-content"></div>
          </div>

          <div id="admin-users" class="admin-page">
            <div id="admin-users-content" class="loading">
              <div class="spinner"></div>
            </div>
          </div>

          <div id="admin-subscriptions" class="admin-page">
            <div id="admin-subscriptions-content" class="loading">
              <div class="spinner"></div>
            </div>
          </div>

          <div id="admin-analytics" class="admin-page">
            <div id="admin-analytics-content" class="loading">
              <div class="spinner"></div>
            </div>
          </div>
        </main>
      </div>
    `;
  }

  static async init() {
    const user = getUser();
    if (!isAuthenticated() || user?.role !== 'admin') {
      return;
    }

    this.setupNavigation();

    // Get current page from URL
    const currentRoute = router.getCurrentRoute();
    let page = 'overview';
    
    if (currentRoute.startsWith('admin/')) {
      const routeParts = currentRoute.split('/');
      if (routeParts.length > 1) {
        page = routeParts[1];
      }
    }
    
    // If just /admin, redirect to /admin/overview
    if (currentRoute === 'admin') {
      router.navigate('admin/overview');
      page = 'overview';
    }
    
    await this.showPage(page);
  }

  static setupNavigation() {
    document.querySelectorAll('.admin-nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const page = item.dataset.page;
        // Navigate using router to update URL
        router.navigate(`admin/${page}`);
      });
    });
  }

  static showPage(page) {
    // Update URL if needed
    const currentRoute = router.getCurrentRoute();
    const expectedRoute = `admin/${page}`;
    if (currentRoute !== expectedRoute) {
      router.navigate(expectedRoute);
    }

    // Update active nav item
    document.querySelectorAll('.admin-nav-item').forEach(item => {
      item.classList.remove('active');
      if (item.dataset.page === page) {
        item.classList.add('active');
      }
    });

    // Show active page
    document.querySelectorAll('.admin-page').forEach(p => {
      p.classList.remove('active');
    });
    const activePage = document.getElementById(`admin-${page}`);
    if (activePage) {
      activePage.classList.add('active');
    }

    // Load page content
    switch(page) {
      case 'overview':
        this.loadStats();
        break;
      case 'posts':
        this.loadPostsPage();
        break;
      case 'reports':
        this.loadReportsPage();
        break;
      case 'moderators':
        this.loadModeratorsPage();
        break;
      case 'ads':
        this.loadAdsPage();
        break;
      case 'users':
        this.loadUsers();
        break;
      case 'subscriptions':
        this.loadSubscriptions();
        break;
      case 'analytics':
        this.loadAnalytics();
        break;
    }
  }

  static async loadPostsPage() {
    const container = document.getElementById('admin-posts-content');
    if (!container) return;
    container.innerHTML = await AdminPosts.render();
    await AdminPosts.init();
  }

  static async loadReportsPage() {
    const container = document.getElementById('admin-reports-content');
    if (!container) return;
    container.innerHTML = await AdminReports.render();
    await AdminReports.init();
  }

  static async loadModeratorsPage() {
    const container = document.getElementById('admin-moderators-content');
    if (!container) return;
    container.innerHTML = await AdminModerators.render();
    await AdminModerators.init();
  }

  static async loadAdsPage() {
    const container = document.getElementById('admin-ads-content');
    if (!container) return;
    container.innerHTML = await AdminAds.render();
    await AdminAds.init();
  }

  static async loadStats() {
    const container = document.getElementById('admin-stats');
    if (!container) return;

    try {
      const [stats, analytics] = await Promise.all([
        adminAPI.getStats(),
        analyticsAPI.getStats({ district: 'all', days: 30 }).catch(() => ({ visits: [], dailyVisits: [], totalVisits: 0, uniqueVisits: 0 }))
      ]);

      // Calculate daily visits for last 7 days
      const last7Days = [];
      const today = new Date();
      const visitsMap = {};
      (analytics.dailyVisits || []).forEach(v => {
        visitsMap[v._id] = v.count;
      });
      
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const visits = visitsMap[dateStr] || 0;
        last7Days.push({ date: date.toLocaleDateString('pt-PT', { day: '2-digit', month: 'short' }), visits });
      }

      const maxVisits = Math.max(...last7Days.map(d => d.visits), 1);

      container.innerHTML = `
        <div style="width: 100%; max-width: 100%;">
          <!-- Key Metrics Cards -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
            <!-- Users Card -->
            <div class="dashboard-widget" style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
              <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem;">
                <div style="width: 40px; height: 40px; background: var(--primary-light); border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; color: var(--primary);">
                  ${Icons.users}
              </div>
                <div style="font-size: 0.875rem; font-weight: 500; color: var(--text-secondary);">Utilizadores</div>
              </div>
              <div style="font-size: 2rem; font-weight: 700; color: var(--text-primary); margin-bottom: 0.5rem;">${stats.totalUsers || 0}</div>
              <div style="font-size: 0.75rem; color: var(--text-secondary);">
                ${stats.activeUsers30d || 0} ativos (30d) • ${stats.premiumUsers || 0} Premium
            </div>
            </div>

            <!-- Posts Card -->
            <div class="dashboard-widget" style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
              <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem;">
                <div style="width: 40px; height: 40px; background: var(--success-light); border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; color: var(--success);">
                  ${Icons.newspaper}
          </div>
                <div style="font-size: 0.875rem; font-weight: 500; color: var(--text-secondary);">Publicações</div>
          </div>
              <div style="font-size: 2rem; font-weight: 700; color: var(--text-primary); margin-bottom: 0.5rem;">${stats.totalPosts || 0}</div>
              <div style="font-size: 0.75rem; color: var(--text-secondary);">
                ${stats.postsToday || 0} hoje • ${stats.postsThisWeek || 0} esta semana
            </div>
        </div>

            <!-- Engagement Card -->
            <div class="dashboard-widget" style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
              <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem;">
                <div style="width: 40px; height: 40px; background: var(--warning-light); border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; color: var(--warning);">
                  ${Icons.heart}
                </div>
                <div style="font-size: 0.875rem; font-weight: 500; color: var(--text-secondary);">Engajamento</div>
              </div>
              <div style="font-size: 2rem; font-weight: 700; color: var(--text-primary); margin-bottom: 0.5rem;">${stats.totalReactions || 0}</div>
              <div style="font-size: 0.75rem; color: var(--text-secondary);">
                ${stats.totalComments || 0} comentários • ${stats.reactionsToday || 0} reações hoje
              </div>
            </div>

            <!-- Alerts Card -->
            <div class="dashboard-widget" style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
              <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem;">
                <div style="width: 40px; height: 40px; background: var(--danger-light); border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; color: var(--danger);">
                  ${Icons.alert}
                </div>
                <div style="font-size: 0.875rem; font-weight: 500; color: var(--text-secondary);">Ações Necessárias</div>
              </div>
              <div style="font-size: 2rem; font-weight: 700; color: var(--text-primary); margin-bottom: 0.5rem;">${(stats.pendingReports || 0) + (stats.pendingAds || 0)}</div>
              <div style="font-size: 0.75rem; color: var(--text-secondary);">
                ${stats.pendingReports || 0} denúncias • ${stats.pendingAds || 0} anúncios
              </div>
            </div>
          </div>

          <!-- Charts Row -->
          <div style="display: grid; grid-template-columns: 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
            <!-- Visits Chart -->
            <div class="dashboard-widget" style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                <h3 style="margin: 0; font-size: 1.125rem; font-weight: 600; color: var(--text-primary);">Visitas (Últimos 7 dias)</h3>
                <div style="font-size: 0.875rem; color: var(--text-secondary);">Total: ${analytics.totalVisits || 0}</div>
              </div>
              <div style="display: flex; align-items: flex-end; gap: 0.5rem; height: 200px; padding: 1rem 0;">
                ${last7Days.map((day, index) => {
                  const height = (day.visits / maxVisits) * 100;
                  return `
                    <div style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 0.5rem;">
                      <div style="
                        width: 100%;
                        background: var(--primary);
                        border-radius: 4px 4px 0 0;
                        height: ${height}%;
                        min-height: ${day.visits > 0 ? '4px' : '0'};
                        position: relative;
                        cursor: pointer;
                      " title="${day.date}: ${day.visits} visitas">
                        ${day.visits > 0 ? `<span style="position: absolute; top: -22px; left: 50%; transform: translateX(-50%); font-size: 0.7rem; color: var(--text-secondary); white-space: nowrap; font-weight: 600;">${day.visits}</span>` : ''}
                      </div>
                      <span style="font-size: 0.7rem; color: var(--text-secondary); text-align: center; font-weight: 500;">${day.date}</span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- Quick Stats -->
            <div class="dashboard-widget" style="background: var(--bg-secondary); padding: 1.25rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
              <h3 style="margin: 0 0 1.5rem 0; font-size: 1.125rem; font-weight: 600; color: var(--text-primary);">Estatísticas Rápidas</h3>
              <div style="display: flex; flex-direction: column; gap: 1rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: var(--bg-primary); border-radius: var(--radius-sm); border-left: 4px solid var(--primary);">
                  <div>
                    <div style="font-size: 0.75rem; color: var(--text-secondary); margin-bottom: 0.25rem;">Hoje</div>
                    <div style="font-size: 1.25rem; font-weight: 700; color: var(--text-primary);">${stats.postsToday || 0}</div>
                    <div style="font-size: 0.7rem; color: var(--text-secondary);">publicações</div>
                  </div>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: var(--bg-primary); border-radius: var(--radius-sm); border-left: 4px solid var(--success);">
                  <div>
                    <div style="font-size: 0.75rem; color: var(--text-secondary); margin-bottom: 0.25rem;">Esta Semana</div>
                    <div style="font-size: 1.25rem; font-weight: 700; color: var(--text-primary);">${stats.postsThisWeek || 0}</div>
                    <div style="font-size: 0.7rem; color: var(--text-secondary);">publicações</div>
                  </div>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: var(--bg-primary); border-radius: var(--radius-sm); border-left: 4px solid var(--warning);">
                  <div>
                    <div style="font-size: 0.75rem; color: var(--text-secondary); margin-bottom: 0.25rem;">Este Mês</div>
                    <div style="font-size: 1.25rem; font-weight: 700; color: var(--text-primary);">${stats.postsThisMonth || 0}</div>
                    <div style="font-size: 0.7rem; color: var(--text-secondary);">publicações</div>
                  </div>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: var(--bg-primary); border-radius: var(--radius-sm); border-left: 4px solid var(--danger);">
                  <div>
                    <div style="font-size: 0.75rem; color: var(--text-secondary); margin-bottom: 0.25rem;">Moderadores</div>
                    <div style="font-size: 1.25rem; font-weight: 700; color: var(--text-primary);">${stats.moderatorsCount || 0}</div>
                    <div style="font-size: 0.7rem; color: var(--text-secondary);">ativos</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Activity Row -->
          <div style="display: grid; grid-template-columns: 1fr; gap: 1.5rem;" class="dashboard-activity-row">
            <!-- Today's Activity -->
            <div class="dashboard-widget" style="background: var(--bg-secondary); padding: 1.25rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
              <h3 style="margin: 0 0 1.5rem 0; font-size: 1.125rem; font-weight: 600; color: var(--text-primary);">Atividade de Hoje</h3>
              <div style="display: flex; flex-direction: column; gap: 1rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: var(--bg-primary); border-radius: var(--radius-sm);">
                  <div style="display: flex; align-items: center; gap: 0.75rem;">
                    <div style="width: 40px; height: 40px; background: var(--primary-light); border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; color: var(--primary);">
                      ${Icons.newspaper}
                    </div>
                    <div>
                      <div style="font-weight: 600; color: var(--text-primary);">Publicações</div>
                      <div style="font-size: 0.75rem; color: var(--text-secondary);">Novas publicações criadas</div>
                    </div>
                  </div>
                  <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${stats.postsToday || 0}</div>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: var(--bg-primary); border-radius: var(--radius-sm);">
                  <div style="display: flex; align-items: center; gap: 0.75rem;">
                    <div style="width: 40px; height: 40px; background: var(--success-light); border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; color: var(--success);">
                      ${Icons.messageSquare}
                    </div>
                    <div>
                      <div style="font-weight: 600; color: var(--text-primary);">Comentários</div>
                      <div style="font-size: 0.75rem; color: var(--text-secondary);">Novos comentários</div>
                    </div>
                  </div>
                  <div style="font-size: 1.5rem; font-weight: 700; color: var(--success);">${stats.commentsToday || 0}</div>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: var(--bg-primary); border-radius: var(--radius-sm);">
                  <div style="display: flex; align-items: center; gap: 0.75rem;">
                    <div style="width: 40px; height: 40px; background: var(--warning-light); border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center; color: var(--warning);">
                      ${Icons.heart}
                    </div>
                    <div>
                      <div style="font-weight: 600; color: var(--text-primary);">Reações</div>
                      <div style="font-size: 0.75rem; color: var(--text-secondary);">Novas reações</div>
                    </div>
                  </div>
                  <div style="font-size: 1.5rem; font-weight: 700; color: var(--warning);">${stats.reactionsToday || 0}</div>
                </div>
              </div>
            </div>

            <!-- Quick Actions -->
            <div class="dashboard-widget" style="background: var(--bg-secondary); padding: 1.25rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
              <h3 style="margin: 0 0 1.5rem 0; font-size: 1.125rem; font-weight: 600; color: var(--text-primary);">Ações Rápidas</h3>
              <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                <button onclick="AdminPage.showPage('reports')" class="btn btn-primary" style="width: 100%; justify-content: flex-start; padding: 1rem; display: flex; align-items: center; gap: 0.75rem; cursor: pointer;">
                  <span style="display: inline-flex; align-items: center; width: 20px; height: 20px;">${Icons.alert}</span>
                  <div style="flex: 1; text-align: left;">
                    <div style="font-weight: 600;">Denúncias Pendentes</div>
                    <div style="font-size: 0.75rem; opacity: 0.8;">${stats.pendingReports || 0} para revisão</div>
                  </div>
                </button>
                <button onclick="AdminPage.showPage('ads')" class="btn btn-secondary" style="width: 100%; justify-content: flex-start; padding: 1rem; display: flex; align-items: center; gap: 0.75rem; cursor: pointer;">
                  <span style="display: inline-flex; align-items: center; width: 20px; height: 20px;">${Icons.megaphone}</span>
                  <div style="flex: 1; text-align: left;">
                    <div style="font-weight: 600;">Anúncios Pendentes</div>
                    <div style="font-size: 0.75rem; opacity: 0.8;">${stats.pendingAds || 0} para aprovação</div>
                  </div>
                </button>
                <button onclick="AdminPage.showPage('users')" class="btn btn-secondary" style="width: 100%; justify-content: flex-start; padding: 1rem; display: flex; align-items: center; gap: 0.75rem; cursor: pointer;">
                  <span style="display: inline-flex; align-items: center; width: 20px; height: 20px;">${Icons.users}</span>
                  <div style="flex: 1; text-align: left;">
                    <div style="font-weight: 600;">Gerir Utilizadores</div>
                    <div style="font-size: 0.75rem; opacity: 0.8;">${stats.totalUsers || 0} utilizadores</div>
                  </div>
                </button>
                <button onclick="AdminPage.showPage('analytics')" class="btn btn-secondary" style="width: 100%; justify-content: flex-start; padding: 1rem; display: flex; align-items: center; gap: 0.75rem; cursor: pointer;">
                  <span style="display: inline-flex; align-items: center; width: 20px; height: 20px;">${Icons.barChart}</span>
                  <div style="flex: 1; text-align: left;">
                    <div style="font-weight: 600;">Analytics Detalhado</div>
                    <div style="font-size: 0.75rem; opacity: 0.8;">Ver estatísticas completas</div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    } catch (error) {
      container.innerHTML = `<p style="color: var(--danger);">Erro ao carregar estatísticas</p>`;
      console.error('Error loading stats:', error);
    }
  }


  static async loadUsers() {
    const container = document.getElementById('admin-users-content');
    if (!container) return;

    try {
      const response = await adminAPI.getUsers({ page: 1, limit: 50 });
      const users = response.users || [];
      
        container.innerHTML = `
        <div style="width: 100%; max-width: 100%;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 1rem;">
            <h1 style="margin: 0; font-size: 1.5rem; font-weight: 700;">Utilizadores</h1>
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
              <input type="text" id="users-search" placeholder="Pesquisar por nome ou email..." class="input" style="min-width: 200px;">
              <select id="users-role" class="input" style="min-width: 150px;">
                <option value="">Todas as funções</option>
                <option value="user">Utilizador</option>
                <option value="moderator">Moderador</option>
                <option value="admin">Administrador</option>
                <option value="advertiser">Anunciante</option>
              </select>
              </div>
              </div>

          <div style="background: var(--bg-secondary); border-radius: var(--radius-md); overflow: hidden; border: 1px solid var(--border);">
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse;">
                <thead>
                  <tr style="background: var(--bg-primary); border-bottom: 1px solid var(--border);">
                    <th style="padding: 0.5rem 0.75rem; text-align: left; font-weight: 600; color: var(--text-primary); font-size: 0.75rem;">Utilizador</th>
                    <th style="padding: 0.5rem 0.75rem; text-align: left; font-weight: 600; color: var(--text-primary); font-size: 0.75rem;">Função</th>
                    <th style="padding: 0.5rem 0.75rem; text-align: left; font-weight: 600; color: var(--text-primary); font-size: 0.75rem;">Subscrição</th>
                    <th style="padding: 0.5rem 0.75rem; text-align: left; font-weight: 600; color: var(--text-primary); font-size: 0.75rem;">Pontos</th>
                    <th style="padding: 0.5rem 0.75rem; text-align: left; font-weight: 600; color: var(--text-primary); font-size: 0.75rem;">Registado</th>
                    <th style="padding: 0.5rem 0.75rem; text-align: right; font-weight: 600; color: var(--text-primary); font-size: 0.75rem;">Ações</th>
                  </tr>
                </thead>
                <tbody id="admin-users-list">
                  ${users.length === 0 ? `
                    <tr>
                      <td colspan="6" style="padding: 2rem; text-align: center; color: var(--text-secondary);">Nenhum utilizador encontrado.</td>
                    </tr>
                  ` : users.map(user => `
                    <tr style="border-bottom: 1px solid var(--border);">
                      <td style="padding: 1rem;">
                        <div style="display: flex; align-items: center; gap: 0.75rem;">
                          ${user.avatarUrl ? `
                            <img src="${user.avatarUrl}" alt="${user.username}" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover;">
                          ` : `
                            <div style="width: 40px; height: 40px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700;">
                              ${(user.username || 'U').charAt(0).toUpperCase()}
            </div>
                          `}
                          <div>
                            <div style="font-weight: 600; color: var(--text-primary);">${user.username || 'N/A'}</div>
                            <div style="font-size: 0.75rem; color: var(--text-secondary);">${user.email || 'N/A'}</div>
            </div>
          </div>
                      </td>
                      <td style="padding: 1rem;">
                        <span style="font-size: 0.75rem; padding: 0.25rem 0.5rem; background: ${user.role === 'admin' ? 'var(--danger-light)' : user.role === 'moderator' ? 'var(--warning-light)' : 'var(--bg-primary)'}; color: ${user.role === 'admin' ? 'var(--danger)' : user.role === 'moderator' ? 'var(--warning)' : 'var(--text-primary)'}; border-radius: 12px; font-weight: 600;">
                          ${user.role || 'user'}
                        </span>
                      </td>
                      <td style="padding: 1rem;">
                        <span style="font-size: 0.75rem; padding: 0.25rem 0.5rem; background: ${user.subscriptionPlan === 'premium' ? 'var(--success-light)' : 'var(--bg-primary)'}; color: ${user.subscriptionPlan === 'premium' ? 'var(--success)' : 'var(--text-secondary)'}; border-radius: 12px; font-weight: 600;">
                          ${user.subscriptionPlan === 'premium' ? 'Premium' : 'Free'}
                        </span>
                      </td>
                      <td style="padding: 1rem; color: var(--text-primary); font-weight: 600;">${user.points || 0}</td>
                      <td style="padding: 1rem; color: var(--text-secondary); font-size: 0.875rem;">
                        ${user.createdAt || user.$createdAt ? new Date(user.createdAt || user.$createdAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                      </td>
                      <td style="padding: 1rem; text-align: right;">
                        <button class="btn btn-sm btn-secondary" onclick="AdminPage.viewUser('${user.id || user.$id}')" style="margin-right: 0.5rem;">Ver</button>
                        <button class="btn btn-sm btn-primary" onclick="AdminPage.editUser('${user.id || user.$id}')">Editar</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
          </div>
        </div>

          ${response.totalPages > 1 ? `
            <div id="admin-users-pagination" style="margin-top: 1.5rem; display: flex; justify-content: center; gap: 0.5rem;"></div>
          ` : ''}
        </div>
      `;

      this.setupUsersFilters();
    } catch (error) {
      container.innerHTML = `<p style="color: var(--danger);">Erro ao carregar utilizadores: ${error.message}</p>`;
      console.error('Error loading users:', error);
    }
  }

  static setupUsersFilters() {
    const searchInput = document.getElementById('users-search');
    const roleSelect = document.getElementById('users-role');

    const loadWithFilters = () => {
      const search = searchInput?.value || '';
      const role = roleSelect?.value || '';
      this.loadUsersList({ search, role });
    };

    searchInput?.addEventListener('input', debounce(loadWithFilters, 500));
    roleSelect?.addEventListener('change', loadWithFilters);
  }

  static async loadUsersList(params = {}) {
    const container = document.getElementById('admin-users-list');
    if (!container) return;

    try {
      const response = await adminAPI.getUsers({ page: 1, limit: 50, ...params });
      const users = response.users || [];

      if (users.length === 0) {
        container.innerHTML = `
          <tr>
            <td colspan="6" style="padding: 2rem; text-align: center; color: var(--text-secondary);">Nenhum utilizador encontrado.</td>
          </tr>
        `;
        return;
      }

      container.innerHTML = users.map(user => `
        <tr style="border-bottom: 1px solid var(--border); transition: background 0.2s;" onmouseover="this.style.background='var(--bg-primary)'" onmouseout="this.style.background='transparent'">
          <td style="padding: 0.5rem 0.75rem;">
            <div style="display: flex; align-items: center; gap: 0.5rem;">
              ${user.avatarUrl ? `
                <img src="${user.avatarUrl}" alt="${user.username}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;">
              ` : `
                <div style="width: 32px; height: 32px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.875rem;">
                  ${(user.username || 'U').charAt(0).toUpperCase()}
                </div>
              `}
              <div>
                <div style="font-weight: 600; color: var(--text-primary); font-size: 0.875rem;">${user.username || 'N/A'}</div>
                <div style="font-size: 0.7rem; color: var(--text-secondary);">${user.email || 'N/A'}</div>
              </div>
            </div>
          </td>
          <td style="padding: 0.5rem 0.75rem;">
            <span style="font-size: 0.7rem; padding: 0.2rem 0.4rem; background: ${user.role === 'admin' ? 'var(--danger-light)' : user.role === 'moderator' ? 'var(--warning-light)' : 'var(--bg-primary)'}; color: ${user.role === 'admin' ? 'var(--danger)' : user.role === 'moderator' ? 'var(--warning)' : 'var(--text-primary)'}; border-radius: 8px; font-weight: 600;">
              ${user.role === 'admin' ? 'Administrador' : user.role === 'moderator' ? 'Moderador' : user.role === 'advertiser' ? 'Anunciante' : 'Utilizador'}
                </span>
          </td>
          <td style="padding: 0.5rem 0.75rem;">
            <span style="font-size: 0.7rem; padding: 0.2rem 0.4rem; background: ${user.subscriptionPlan === 'premium' ? 'var(--success-light)' : 'var(--bg-primary)'}; color: ${user.subscriptionPlan === 'premium' ? 'var(--success)' : 'var(--text-secondary)'}; border-radius: 8px; font-weight: 600;">
              ${user.subscriptionPlan === 'premium' ? 'Premium' : 'Gratuito'}
                  </span>
          </td>
          <td style="padding: 0.5rem 0.75rem; color: var(--text-primary); font-weight: 600; font-size: 0.875rem;">${user.points || 0}</td>
          <td style="padding: 0.5rem 0.75rem; color: var(--text-secondary); font-size: 0.75rem;">
            ${user.createdAt || user.$createdAt ? new Date(user.createdAt || user.$createdAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
          </td>
          <td style="padding: 0.5rem 0.75rem; text-align: right;">
            <button class="btn btn-sm btn-secondary" onclick="AdminPage.viewUser('${user.id || user.$id}')" style="margin-right: 0.25rem; padding: 0.25rem 0.5rem; font-size: 0.75rem;">Ver</button>
            <button class="btn btn-sm btn-primary" onclick="AdminPage.editUser('${user.id || user.$id}')" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;">Editar</button>
          </td>
        </tr>
      `).join('');
    } catch (error) {
      container.innerHTML = `
        <tr>
          <td colspan="6" style="padding: 2rem; text-align: center; color: var(--danger);">Erro ao carregar utilizadores.</td>
        </tr>
      `;
    }
  }

  static async viewUser(userId) {
    try {
      const user = await adminAPI.getUser(userId);
      if (!user) {
        alert('Utilizador não encontrado');
        return;
      }

      const modalContent = `
        <div style="position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 1rem;" onclick="if(event.target === this) AdminPage.closeUserModal()">
          <div style="background: var(--bg-primary); border-radius: var(--radius-md); box-shadow: var(--shadow-lg); max-width: 600px; width: calc(100% - 2rem); max-height: 90vh; overflow-y: auto; position: relative;" onclick="event.stopPropagation()">
            <div style="padding: 1.5rem; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center;">
              <h2 style="margin: 0; font-size: 1.25rem; font-weight: 600;">Detalhes do Utilizador</h2>
              <button onclick="AdminPage.closeUserModal()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--text-secondary); padding: 0; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border-radius: 50%;">&times;</button>
              </div>
            <div style="padding: 1.5rem;">
              <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem;">
                ${user.avatarUrl ? `
                  <img src="${user.avatarUrl}" alt="${user.username}" style="width: 80px; height: 80px; border-radius: 50%; object-fit: cover;">
                ` : `
                  <div style="width: 80px; height: 80px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 2rem;">
                    ${(user.username || 'U').charAt(0).toUpperCase()}
              </div>
                `}
                <div>
                  <h3 style="margin: 0 0 0.25rem 0; font-size: 1.25rem; font-weight: 600;">${user.username || 'N/A'}</h3>
                  <p style="margin: 0; color: var(--text-secondary);">${user.email || 'N/A'}</p>
              </div>
                </div>
              <div style="display: grid; gap: 1rem; margin-bottom: 1.5rem;">
                <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                  <span style="color: var(--text-secondary);">Função:</span>
                  <strong style="color: var(--text-primary);">${user.role === 'admin' ? 'Administrador' : user.role === 'moderator' ? 'Moderador' : user.role === 'advertiser' ? 'Anunciante' : 'Utilizador'}</strong>
              </div>
                <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                  <span style="color: var(--text-secondary);">Subscrição:</span>
                  <strong style="color: var(--text-primary);">${user.subscriptionPlan === 'premium' ? 'Premium' : 'Gratuito'}</strong>
            </div>
                <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                  <span style="color: var(--text-secondary);">Pontos:</span>
                  <strong style="color: var(--text-primary);">${user.points || 0}</strong>
                </div>
                <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                  <span style="color: var(--text-secondary);">Nível:</span>
                  <strong style="color: var(--text-primary);">${user.level || 'Novato'}</strong>
                </div>
                ${user.stats ? `
                  <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                    <span style="color: var(--text-secondary);">Publicações:</span>
                    <strong style="color: var(--text-primary);">${user.stats.postsCount || 0}</strong>
                  </div>
                  <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                    <span style="color: var(--text-secondary);">Comentários:</span>
                    <strong style="color: var(--text-primary);">${user.stats.commentsCount || 0}</strong>
                  </div>
              ` : ''}
                <div style="display: flex; justify-content: space-between; padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                  <span style="color: var(--text-secondary);">Registado em:</span>
                  <strong style="color: var(--text-primary);">${user.createdAt || user.$createdAt ? new Date(user.createdAt || user.$createdAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}</strong>
            </div>
          </div>
              <div style="display: flex; gap: 0.5rem;">
                <button class="btn btn-primary" onclick="AdminPage.editUser('${user.id || user.$id}'); AdminPage.closeUserModal();" style="flex: 1;">Editar Utilizador</button>
        </div>
            </div>
          </div>
        </div>
      `;

      const existingModal = document.getElementById('admin-user-modal');
      if (existingModal) existingModal.remove();

      const modalDiv = document.createElement('div');
      modalDiv.id = 'admin-user-modal';
      modalDiv.innerHTML = modalContent;
      document.body.appendChild(modalDiv);
    } catch (error) {
      alert('Erro ao carregar utilizador: ' + (error.error || error.message));
    }
  }

  static closeUserModal() {
    const modal = document.getElementById('admin-user-modal');
    if (modal) modal.remove();
  }

  static async editUser(userId) {
    try {
      const user = await adminAPI.getUser(userId);
      if (!user) {
        alert('Utilizador não encontrado');
        return;
      }

      const DISTRICTS = [
        'Aveiro', 'Beja', 'Braga', 'Bragança', 'Castelo Branco', 'Coimbra',
        'Évora', 'Faro', 'Guarda', 'Leiria', 'Lisboa', 'Portalegre',
        'Porto', 'Santarém', 'Setúbal', 'Viana do Castelo', 'Vila Real', 'Viseu', 'Açores', 'Madeira'
      ];

      const LEVELS = ['Novato', 'Membro', 'Ativo', 'Experiente', 'Veterano', 'Lenda'];

      const modalContent = `
        <div style="position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 1rem; overflow-y: auto;" onclick="if(event.target === this) AdminPage.closeEditUserModal()">
          <div style="background: var(--bg-primary); border-radius: var(--radius-md); box-shadow: var(--shadow-lg); max-width: 600px; width: calc(100% - 2rem); max-height: 90vh; overflow-y: auto; position: relative;" onclick="event.stopPropagation()">
            <div style="padding: 1.5rem; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center;">
              <h2 style="margin: 0; font-size: 1.25rem; font-weight: 600;">Editar Utilizador</h2>
              <button onclick="AdminPage.closeEditUserModal()" style="background: none; border: none; font-size: 1.5rem; cursor: pointer; color: var(--text-secondary); padding: 0; width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border-radius: 50%;">&times;</button>
            </div>
            <form id="edit-user-form" style="padding: 1.5rem;">
              <!-- Avatar Section -->
              ${user.avatarUrl ? `
                <div style="margin-bottom: 1.5rem; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md); border: 1px solid var(--border);">
                  <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.75rem; color: var(--text-primary);">Avatar Atual</label>
                  <div style="display: flex; align-items: center; gap: 1rem;">
                    <img src="${user.avatarUrl}" alt="Avatar" style="width: 80px; height: 80px; border-radius: 50%; object-fit: cover; border: 2px solid var(--border);">
                    <div style="flex: 1;">
                      <p style="margin: 0 0 0.5rem 0; font-size: 0.875rem; color: var(--text-secondary);">Se o avatar violar as regras, podes removê-lo.</p>
                      <button type="button" onclick="AdminPage.removeUserAvatar('${user.id || user.$id}')" class="btn btn-danger btn-sm" style="display: inline-flex; align-items: center; gap: 0.5rem;">
                        <span style="display: inline-flex; align-items: center; width: 16px; height: 16px;">🗑️</span>
                        Remover Avatar
                      </button>
                    </div>
                  </div>
                </div>
              ` : ''}
              
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                <div>
                  <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Nome de Utilizador</label>
                  <input type="text" id="edit-username" value="${user.username || ''}" class="input" style="width: 100%;" required>
                </div>
                <div>
                  <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Email</label>
                  <input type="email" id="edit-email" value="${user.email || ''}" class="input" style="width: 100%;" required>
                </div>
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                <div>
                  <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Função</label>
                  <select id="edit-role" class="input" style="width: 100%;">
                    <option value="user" ${user.role === 'user' ? 'selected' : ''}>Utilizador</option>
                    <option value="moderator" ${user.role === 'moderator' ? 'selected' : ''}>Moderador</option>
                    <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Administrador</option>
                    <option value="advertiser" ${user.role === 'advertiser' ? 'selected' : ''}>Anunciante</option>
                  </select>
                </div>
                <div>
                  <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Nível</label>
                  <select id="edit-level" class="input" style="width: 100%;">
                    ${LEVELS.map(level => `<option value="${level}" ${user.level === level ? 'selected' : ''}>${level}</option>`).join('')}
                  </select>
                </div>
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                <div>
                  <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Pontos</label>
                  <input type="number" id="edit-points" value="${user.points || 0}" class="input" style="width: 100%;" min="0">
                </div>
                <div>
                  <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Subscrição</label>
                  <select id="edit-subscription" class="input" style="width: 100%;">
                    <option value="free" ${user.subscriptionPlan === 'free' ? 'selected' : ''}>Gratuito</option>
                    <option value="premium" ${user.subscriptionPlan === 'premium' ? 'selected' : ''}>Premium</option>
                  </select>
                </div>
              </div>

              <div style="margin-bottom: 1rem;">
                <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Distrito Moderador</label>
                <select id="edit-district-moderator" class="input" style="width: 100%;">
                  <option value="">Nenhum</option>
                  ${DISTRICTS.map(district => `<option value="${district}" ${user.districtModerator === district ? 'selected' : ''}>${district}</option>`).join('')}
                </select>
              </div>

              <div style="margin-bottom: 1rem;">
                <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Distritos Preferidos (máx. 3)</label>
                <select id="edit-preferred-districts" class="input" multiple style="width: 100%; min-height: 100px;">
                  ${DISTRICTS.map(district => `<option value="${district}" ${(user.preferredDistricts || []).includes(district) ? 'selected' : ''}>${district}</option>`).join('')}
                </select>
                <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 0.25rem;">Mantém Ctrl/Cmd pressionado para selecionar múltiplos</div>
              </div>

              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                <div>
                  <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Tipo de Veículo</label>
                  <input type="text" id="edit-vehicle-type" value="${user.vehicleType || ''}" class="input" style="width: 100%;" placeholder="Ex: Carro, Mota, etc.">
                </div>
                <div>
                  <label style="display: block; font-size: 0.875rem; font-weight: 500; margin-bottom: 0.5rem; color: var(--text-primary);">Tipo de Autoridade</label>
                  <select id="edit-authority-type" class="input" style="width: 100%;">
                    <option value="">Nenhum</option>
                    <option value="PSP" ${user.authorityType === 'PSP' ? 'selected' : ''}>PSP</option>
                    <option value="GNR" ${user.authorityType === 'GNR' ? 'selected' : ''}>GNR</option>
                    <option value="Outro" ${user.authorityType === 'Outro' ? 'selected' : ''}>Outro</option>
                  </select>
                </div>
              </div>

              <div style="margin-bottom: 1.5rem;">
                <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                  <input type="checkbox" id="edit-is-authority" ${user.isAuthorityAgent ? 'checked' : ''} style="width: 18px; height: 18px; cursor: pointer;">
                  <span style="font-size: 0.875rem; color: var(--text-primary);">É agente de autoridade</span>
                </label>
              </div>

              <div style="display: flex; gap: 0.75rem; justify-content: flex-end;">
                <button type="button" onclick="AdminPage.closeEditUserModal()" class="btn btn-secondary">Cancelar</button>
                <button type="submit" class="btn btn-primary">Guardar Alterações</button>
              </div>
            </form>
          </div>
        </div>
      `;

      const modal = document.createElement('div');
      modal.id = 'edit-user-modal';
      modal.innerHTML = modalContent;
      document.body.appendChild(modal);

      const form = document.getElementById('edit-user-form');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const preferredDistricts = Array.from(document.getElementById('edit-preferred-districts').selectedOptions).map(opt => opt.value);
          if (preferredDistricts.length > 3) {
            alert('Só podes selecionar no máximo 3 distritos preferidos');
            return;
          }

      await adminAPI.updateUser(userId, {
            username: document.getElementById('edit-username').value,
            email: document.getElementById('edit-email').value,
            role: document.getElementById('edit-role').value,
            level: document.getElementById('edit-level').value,
            points: parseInt(document.getElementById('edit-points').value) || 0,
            subscriptionPlan: document.getElementById('edit-subscription').value,
            districtModerator: document.getElementById('edit-district-moderator').value || null,
            preferredDistricts: preferredDistricts,
            vehicleType: document.getElementById('edit-vehicle-type').value || null,
            isAuthorityAgent: document.getElementById('edit-is-authority').checked,
            authorityType: document.getElementById('edit-authority-type').value || null
      });

      alert('Utilizador atualizado com sucesso!');
          AdminPage.closeEditUserModal();
      await this.loadUsers();
    } catch (error) {
      alert('Erro ao atualizar utilizador: ' + (error.error || error.message));
          console.error('Error updating user:', error);
        }
      });
    } catch (error) {
      alert('Erro ao carregar utilizador: ' + (error.error || error.message));
      console.error('Error loading user:', error);
    }
  }

  static closeEditUserModal() {
    const modal = document.getElementById('edit-user-modal');
    if (modal) modal.remove();
  }

  static async loadSubscriptions() {
    const container = document.getElementById('admin-subscriptions-content');
    if (!container) return;

    try {
      const response = await adminAPI.getSubscriptions({ page: 1, limit: 50 });
      const subscriptions = response.subscriptions || [];

        container.innerHTML = `
        <div style="width: 100%; max-width: 100%;">
          <h1 style="margin: 0 0 1.5rem 0; font-size: 1.75rem; font-weight: 700; color: var(--text-primary);">Subscrições</h1>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem;">
            <select id="subscriptions-status" class="input" style="min-width: 150px;">
              <option value="">Todos os estados</option>
              <option value="active">Ativas</option>
              <option value="cancelled">Canceladas</option>
              <option value="expired">Expiradas</option>
              <option value="pending">Pendentes</option>
            </select>
          </div>

          <div style="background: var(--bg-secondary); border-radius: var(--radius-md); overflow: hidden; border: 1px solid var(--border);">
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse;">
                <thead>
                  <tr style="background: var(--bg-primary); border-bottom: 1px solid var(--border);">
                    <th style="padding: 1rem; text-align: left; font-weight: 600; color: var(--text-primary); font-size: 0.875rem;">Utilizador</th>
                    <th style="padding: 1rem; text-align: left; font-weight: 600; color: var(--text-primary); font-size: 0.875rem;">Plano</th>
                    <th style="padding: 1rem; text-align: left; font-weight: 600; color: var(--text-primary); font-size: 0.875rem;">Estado</th>
                    <th style="padding: 1rem; text-align: left; font-weight: 600; color: var(--text-primary); font-size: 0.875rem;">Expira em</th>
                    <th style="padding: 1rem; text-align: left; font-weight: 600; color: var(--text-primary); font-size: 0.875rem;">Criada em</th>
                    <th style="padding: 1rem; text-align: right; font-weight: 600; color: var(--text-primary); font-size: 0.875rem;">Ações</th>
                  </tr>
                </thead>
                <tbody id="admin-subscriptions-list">
                  ${subscriptions.length === 0 ? `
                    <tr>
                      <td colspan="6" style="padding: 2rem; text-align: center; color: var(--text-secondary);">Nenhuma subscrição encontrada.</td>
                    </tr>
                  ` : subscriptions.map(sub => `
                    <tr style="border-bottom: 1px solid var(--border);">
                      <td style="padding: 1rem;">
                        <div style="font-weight: 600; color: var(--text-primary);">${sub.userId?.username || 'N/A'}</div>
                        <div style="font-size: 0.75rem; color: var(--text-secondary);">${sub.userId?.email || 'N/A'}</div>
                      </td>
                      <td style="padding: 1rem;">
                        <span style="font-size: 0.75rem; padding: 0.25rem 0.5rem; background: var(--primary-light); color: var(--primary); border-radius: 12px; font-weight: 600;">
                          ${sub.planType === 'premium' ? 'Premium' : 'Free'}
                </span>
                      </td>
                      <td style="padding: 1rem;">
                        <span style="font-size: 0.75rem; padding: 0.25rem 0.5rem; background: ${sub.status === 'active' ? 'var(--success-light)' : sub.status === 'expired' ? 'var(--danger-light)' : 'var(--bg-primary)'}; color: ${sub.status === 'active' ? 'var(--success)' : sub.status === 'expired' ? 'var(--danger)' : 'var(--text-secondary)'}; border-radius: 12px; font-weight: 600;">
                  ${sub.status || 'pending'}
                </span>
                      </td>
                      <td style="padding: 1rem; color: var(--text-secondary); font-size: 0.875rem;">
                        ${sub.expiresAt ? new Date(sub.expiresAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Nunca'}
                      </td>
                      <td style="padding: 1rem; color: var(--text-secondary); font-size: 0.875rem;">
                        ${sub.createdAt || sub.$createdAt ? new Date(sub.createdAt || sub.$createdAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                      </td>
                      <td style="padding: 1rem; text-align: right;">
                        <button class="btn btn-sm btn-primary" onclick="AdminPage.editSubscription('${sub.id}')">Editar</button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
              </div>
              </div>
                </div>
      `;

      const statusSelect = document.getElementById('subscriptions-status');
      statusSelect?.addEventListener('change', async () => {
        const response = await adminAPI.getSubscriptions({ page: 1, limit: 50, status: statusSelect.value });
        const subscriptions = response.subscriptions || [];
        const listContainer = document.getElementById('admin-subscriptions-list');
        if (listContainer) {
          if (subscriptions.length === 0) {
            listContainer.innerHTML = `
              <tr>
                <td colspan="6" style="padding: 2rem; text-align: center; color: var(--text-secondary);">Nenhuma subscrição encontrada.</td>
              </tr>
            `;
          } else {
            listContainer.innerHTML = subscriptions.map(sub => `
              <tr style="border-bottom: 1px solid var(--border); transition: background 0.2s;" onmouseover="this.style.background='var(--bg-primary)'" onmouseout="this.style.background='transparent'">
                <td style="padding: 1rem;">
                  <div style="font-weight: 600; color: var(--text-primary);">${sub.userId?.username || 'N/A'}</div>
                  <div style="font-size: 0.75rem; color: var(--text-secondary);">${sub.userId?.email || 'N/A'}</div>
                </td>
                <td style="padding: 1rem;">
                  <span style="font-size: 0.75rem; padding: 0.25rem 0.5rem; background: var(--primary-light); color: var(--primary); border-radius: 12px; font-weight: 600;">
                    ${sub.planType === 'premium' ? 'Premium' : 'Free'}
                  </span>
                </td>
                <td style="padding: 1rem;">
                  <span style="font-size: 0.75rem; padding: 0.25rem 0.5rem; background: ${sub.status === 'active' ? 'var(--success-light)' : sub.status === 'expired' ? 'var(--danger-light)' : 'var(--bg-primary)'}; color: ${sub.status === 'active' ? 'var(--success)' : sub.status === 'expired' ? 'var(--danger)' : 'var(--text-secondary)'}; border-radius: 12px; font-weight: 600;">
                    ${sub.status || 'pending'}
                  </span>
                </td>
                <td style="padding: 1rem; color: var(--text-secondary); font-size: 0.875rem;">
                  ${sub.expiresAt ? new Date(sub.expiresAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Nunca'}
                </td>
                <td style="padding: 1rem; color: var(--text-secondary); font-size: 0.875rem;">
                  ${sub.createdAt || sub.$createdAt ? new Date(sub.createdAt || sub.$createdAt).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                </td>
                <td style="padding: 1rem; text-align: right;">
                  <button class="btn btn-sm btn-primary" onclick="AdminPage.editSubscription('${sub.id}')">Editar</button>
                </td>
              </tr>
      `).join('');
          }
        }
      });
    } catch (error) {
      container.innerHTML = `<p style="color: var(--danger);">Erro ao carregar subscrições: ${error.message}</p>`;
      console.error('Error loading subscriptions:', error);
    }
  }

  static async editSubscription(subId) {
    try {
      const newStatus = prompt('Estado (active/cancelled/expired/pending):', 'active');
      if (newStatus === null) return;

      const newPlanType = prompt('Plano (free/premium):', 'premium');
      if (newPlanType === null) return;

      const expiresAtStr = prompt('Data de expiração (YYYY-MM-DD) ou deixar vazio:', '');
      const expiresAt = expiresAtStr ? new Date(expiresAtStr) : null;

      await adminAPI.updateSubscription(subId, {
        status: newStatus,
        planType: newPlanType,
        expiresAt: expiresAt
      });

      alert('Subscrição atualizada com sucesso!');
      await this.loadSubscriptions();
    } catch (error) {
      alert('Erro ao atualizar subscrição: ' + (error.error || error.message));
    }
  }

  static async loadAnalytics() {
    const container = document.getElementById('admin-analytics-content');
    if (!container) return;

    try {
      const [analytics, stats] = await Promise.all([
        analyticsAPI.getStats({ district: 'all', days: 30 }),
        adminAPI.getStats()
      ]);

      // Calculate daily visits for last 30 days
      const last30Days = [];
      const today = new Date();
      const visitsMap = {};
      (analytics.dailyVisits || []).forEach(v => {
        visitsMap[v._id] = v.count;
      });

      for (let i = 29; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        const visits = visitsMap[dateStr] || 0;
        last30Days.push({ date: date.toLocaleDateString('pt-PT', { day: '2-digit', month: 'short' }), visits });
      }

      const maxVisits = Math.max(...last30Days.map(d => d.visits), 1);

      // Visits by district
      const visitsByDistrict = analytics.visitsByDistrict || [];

        container.innerHTML = `
        <div style="width: 100%; max-width: 100%;">
          <h1 style="margin: 0 0 1.5rem 0; font-size: 1.75rem; font-weight: 700; color: var(--text-primary);">Analytics</h1>

          <!-- Summary Cards -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
            <div style="background: var(--bg-secondary); padding: 1.25rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
              <div style="font-size: 2rem; font-weight: 700; color: var(--primary);">${analytics.totalVisits || 0}</div>
              <div style="color: var(--text-secondary); margin-top: 0.5rem;">Total de Visitas (30d)</div>
              </div>
            <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md);">
              <div style="font-size: 2rem; font-weight: 700; color: var(--primary);">${analytics.uniqueVisits || 0}</div>
              <div style="color: var(--text-secondary); margin-top: 0.5rem;">Visitantes Únicos</div>
              </div>
            <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md);">
              <div style="font-size: 2rem; font-weight: 700; color: var(--primary);">${stats.totalPosts || 0}</div>
              <div style="color: var(--text-secondary); margin-top: 0.5rem;">Publicações</div>
              </div>
            <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md);">
              <div style="font-size: 2rem; font-weight: 700; color: var(--primary);">${stats.totalReactions || 0}</div>
              <div style="color: var(--text-secondary); margin-top: 0.5rem;">Reações</div>
              </div>
              </div>

          <!-- Charts -->
          <div style="display: grid; grid-template-columns: 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
            <!-- Daily Visits Chart (30 days) -->
            <div style="background: var(--bg-secondary); padding: 1.25rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
              <h3 style="margin: 0 0 1rem 0; font-size: 1.125rem; font-weight: 600; color: var(--text-primary);">Visitas Diárias (Últimos 30 dias)</h3>
              <div style="display: flex; align-items: flex-end; gap: 0.25rem; height: 250px; padding: 1rem 0; overflow-x: auto;">
                ${last30Days.map((day, index) => {
                  const height = (day.visits / maxVisits) * 100;
                  return `
                    <div style="flex: 1; min-width: 20px; display: flex; flex-direction: column; align-items: center; gap: 0.5rem;">
                      <div style="
                        width: 100%;
                        background: var(--primary);
                        border-radius: 4px 4px 0 0;
                        height: ${height}%;
                        min-height: ${day.visits > 0 ? '4px' : '0'};
                        position: relative;
                      " title="${day.date}: ${day.visits} visitas">
                        ${day.visits > 0 && day.visits > maxVisits * 0.1 ? `<span style="position: absolute; top: -18px; left: 50%; transform: translateX(-50%); font-size: 0.625rem; color: var(--text-secondary); white-space: nowrap;">${day.visits}</span>` : ''}
                  </div>
                      <span style="font-size: 0.625rem; color: var(--text-secondary); writing-mode: horizontal-tb; text-align: center; transform: rotate(-45deg); transform-origin: center;">${index % 5 === 0 ? day.date : ''}</span>
                </div>
                  `;
                }).join('')}
                      </div>
                    </div>

            <!-- Visits by District -->
            <div style="background: var(--bg-secondary); padding: 1.25rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
              <h3 style="margin: 0 0 1rem 0; font-size: 1.125rem; font-weight: 600; color: var(--text-primary);">Visitas por Distrito</h3>
              <div style="display: flex; flex-direction: column; gap: 0.75rem; max-height: 400px; overflow-y: auto;">
                ${visitsByDistrict.length === 0 ? '<p style="color: var(--text-secondary); text-align: center; padding: 2rem;">Sem dados de distrito</p>' : visitsByDistrict.map(v => {
                  const maxDistrictVisits = Math.max(...visitsByDistrict.map(v => v.count), 1);
                  const width = (v.count / maxDistrictVisits) * 100;
                  return `
                    <div>
                      <div style="display: flex; justify-content: space-between; margin-bottom: 0.25rem;">
                        <span style="color: var(--text-primary); font-weight: 500;">${v._id || 'Desconhecido'}</span>
                        <span style="color: var(--text-secondary); font-weight: 600;">${v.count}</span>
                    </div>
                      <div style="width: 100%; height: 8px; background: var(--bg-primary); border-radius: 4px; overflow: hidden;">
                        <div style="width: ${width}%; height: 100%; background: var(--primary);"></div>
                  </div>
              </div>
                  `;
                }).join('')}
            </div>
            </div>
          </div>
          </div>
      `;
    } catch (error) {
      container.innerHTML = `<p style="color: var(--danger);">Erro ao carregar analytics: ${error.message}</p>`;
      console.error('Error loading analytics:', error);
    }
  }

  // Delegate to AdminPostModal
  static viewPostModal(postId) {
    AdminPostModal.viewPostModal(postId);
  }

  static switchStatsTab(tab) {
    AdminPostModal.switchStatsTab(tab);
  }

  static switchMobileTab(tab) {
    AdminPostModal.switchMobileTab(tab);
  }

  static closeModal(e) {
    AdminPostModal.closeModal(e);
  }

  static editPostForm(postId) {
    AdminPostModal.editPostForm(postId);
  }

  static removePost(postId) {
    AdminPostModal.removePost(postId);
  }

  static activatePost(postId) {
    AdminPostModal.activatePost(postId);
  }

  static deletePost(postId) {
    AdminPostModal.deletePost(postId);
  }

  static editCommentModal(commentId) {
    AdminPostModal.editCommentModal(commentId);
  }

  static removeComment(commentId) {
    AdminPostModal.removeComment(commentId);
  }

  static activateComment(commentId) {
    AdminPostModal.activateComment(commentId);
  }

  static async removeUserAvatar(userId) {
    if (!confirm('Tens a certeza que queres remover o avatar deste utilizador? Esta ação não pode ser desfeita.')) {
      return;
    }

    try {
      await adminAPI.removeUserAvatar(userId);
      alert('Avatar removido com sucesso!');
      // Reload the edit user modal to reflect changes
      AdminPage.closeEditUserModal();
      await AdminPage.editUser(userId);
    } catch (error) {
      alert('Erro ao remover avatar: ' + (error.error || error.message));
      console.error('Error removing avatar:', error);
    }
  }
}

// Helper function for debounce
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

// Make available globally for onclick handlers
window.AdminPage = AdminPage;
window.AdminPage.viewUser = AdminPage.viewUser;
window.AdminPage.closeUserModal = AdminPage.closeUserModal;
window.AdminPage.editUser = AdminPage.editUser;
window.AdminPage.closeEditUserModal = AdminPage.closeEditUserModal;
window.AdminPage.removeUserAvatar = AdminPage.removeUserAvatar;
window.AdminPage.editSubscription = AdminPage.editSubscription;
