import { getUser, isAuthenticated } from './utils/auth.js';
import { Header } from './components/Header.js';
import { Feed } from './components/Feed.js';
import { AuthModal } from './components/AuthModal.js';
import { NewPostModal } from './components/NewPostModal.js';
import { SubscriptionModal } from './components/SubscriptionModal.js';
import { ReportModal } from './components/ReportModal.js';
import { EditProfileModal } from './components/EditProfileModal.js';
import { ProfileModal } from './components/ProfileModal.js';
import { EditPostModal } from './components/EditPostModal.js';
import { CookieBanner } from './components/CookieBanner.js';
import { TermsPage } from './pages/Terms.js';
import { ConditionsPage } from './pages/Conditions.js';
import { CookiesPage } from './pages/Cookies.js';
import { AdminPage } from './pages/Admin.js';
import { AdsPage } from './pages/Ads.js';
import { AboutPage } from './pages/About.js';
import { MapPage } from './pages/Map.js';
import { ModerationPage } from './pages/Moderation.js';
import { ModeratorApplicationPage } from './pages/ModeratorApplication.js';
import { ModeratorGuidePage } from './pages/ModeratorGuide.js';
import { AdvertiserDashboardPage } from './pages/AdvertiserDashboard.js';
import { ProfilePage } from './pages/Profile.js';
import { AuthCallbackPage } from './pages/AuthCallback.js';
import { router } from './utils/router.js';
import { analyticsAPI } from './utils/api.js';
import { detectUserDistrict } from './utils/geolocation.js';

export class App {
  constructor() {
    this.currentView = 'feed';
    this.selectedCategory = 'all';
    this.init();
  }

  init() {
    // Register routes
    router.register('feed', () => this.renderFeed());
    router.register('map', () => this.renderPage(MapPage));
    router.register('terms', () => this.renderPage(TermsPage));
    router.register('conditions', () => this.renderPage(ConditionsPage));
    router.register('cookies', () => this.renderPage(CookiesPage));
    router.register('admin', () => this.renderPage(AdminPage));
    router.register('admin/overview', () => this.renderPage(AdminPage));
    router.register('admin/posts', () => this.renderPage(AdminPage));
    router.register('admin/reports', () => this.renderPage(AdminPage));
    router.register('admin/moderators', () => this.renderPage(AdminPage));
    router.register('admin/ads', () => this.renderPage(AdminPage));
    router.register('admin/users', () => this.renderPage(AdminPage));
    router.register('admin/subscriptions', () => this.renderPage(AdminPage));
    router.register('admin/analytics', () => this.renderPage(AdminPage));
    router.register('ads', () => this.renderPage(AdsPage));
    router.register('about', () => this.renderPage(AboutPage));
    router.register('moderation', () => this.renderPage(ModerationPage));
    router.register('moderator-application', () => this.renderPage(ModeratorApplicationPage));
    router.register('moderator-guide', () => this.renderPage(ModeratorGuidePage));
    router.register('advertiser-dashboard', () => this.renderPage(AdvertiserDashboardPage));
    router.register('profile', () => this.renderPage(ProfilePage));
    router.register('auth/callback', () => this.renderPage(AuthCallbackPage));
    
    // Initialize router
    router.init();
    
    // Listen for route changes
    document.addEventListener('route:change', (e) => {
      this.handleRoute(e.detail.route);
      this.trackPageView(e.detail.route);
    });
    
    // Initial render
    const initialRoute = router.getCurrentRoute();
    this.handleRoute(initialRoute);
    this.trackPageView(initialRoute);
    this.setupEventListeners();
    
    // Auto-detect district on first visit
    this.autoDetectDistrict();
  }

  async autoDetectDistrict() {
    try {
      const district = await detectUserDistrict();
      if (district) {
        // Dispatch event to update UI components
        window.dispatchEvent(new CustomEvent('district:auto-detected', { 
          detail: { district } 
        }));
      }
    } catch (error) {
      console.log('Error auto-detecting district:', error);
    }
  }

  trackPageView(route = null) {
    try {
      const pagePath = window.location.pathname + window.location.search;
      const pageType = this.getPageType(route || pagePath);
      const user = JSON.parse(localStorage.getItem('user') || 'null');
      const district = localStorage.getItem('selectedDistricts') ? JSON.parse(localStorage.getItem('selectedDistricts'))[0] : null;
      
      analyticsAPI.track({
        pagePath,
        pageType,
        referrer: document.referrer || null,
        userAgent: navigator.userAgent,
        deviceType: /Mobile|Android|iPhone|iPad/.test(navigator.userAgent) ? 'mobile' : 'desktop',
        district: district || null
      }).catch(err => {
        // Silently fail - analytics should not break the app
        console.log('Analytics tracking failed:', err);
      });
    } catch (error) {
      // Silently fail
      console.log('Analytics error:', error);
    }
  }

  getPageType(path) {
    if (typeof path === 'string') {
      if (path.includes('feed') || path === '/' || path === '') return 'feed';
      if (path.includes('map')) return 'map';
      if (path.includes('admin')) return 'admin';
      if (path.includes('about')) return 'about';
      if (path.includes('terms')) return 'terms';
    }
    const urlPath = window.location.pathname;
    if (urlPath.includes('/feed') || urlPath === '/' || urlPath === '') return 'feed';
    if (urlPath.includes('/map')) return 'map';
    if (urlPath.includes('/admin')) return 'admin';
    if (urlPath.includes('/about')) return 'about';
    if (urlPath.includes('/terms')) return 'terms';
    return 'other';
  }

  handleRoute(route) {
    const app = document.getElementById('app');
    if (!app) return;

    // Always render header and modals (header will be updated with latest user data)
    app.innerHTML = `
      ${Header.render()}
      <main id="main-content"></main>
      ${AuthModal.render()}
      ${NewPostModal.render()}
      ${SubscriptionModal.render()}
      ${ReportModal.render()}
      ${EditProfileModal.render()}
      ${ProfileModal.render()}
      ${EditPostModal.render()}
      ${CookieBanner.render()}
    `;

    // Initialize header and modals
    Header.init();
    AuthModal.init();
    NewPostModal.init();
    SubscriptionModal.init();
    ReportModal.init();
    EditProfileModal.init();
    ProfileModal.init();
    EditPostModal.init();
    CookieBanner.init();

    // Show/hide category filters based on route
    const categoryFilters = document.getElementById('category-filters');
    if (categoryFilters) {
      if (route === 'feed' || !route) {
        categoryFilters.classList.remove('hidden');
      } else {
        categoryFilters.classList.add('hidden');
      }
    }

    // Render route-specific content
    const mainContent = document.getElementById('main-content');
    if (mainContent) {
      if (router.routes[route]) {
        router.routes[route]();
      } else {
        this.renderFeed();
      }
    }
  }

  renderFeed() {
    const mainContent = document.getElementById('main-content');
    if (!mainContent) return;
    
    mainContent.innerHTML = Feed.render(this.selectedCategory);
    Feed.init(this.selectedCategory);
  }

  renderPage(PageComponent) {
    const mainContent = document.getElementById('main-content');
    if (!mainContent) return;
    
    mainContent.innerHTML = PageComponent.render();
    
    // Initialize page if it has an init method
    if (PageComponent.init) {
      PageComponent.init();
    }
  }

  setupEventListeners() {
    // Category selection
    document.addEventListener('category:select', (e) => {
      this.selectedCategory = e.detail.category;
      if (router.getCurrentRoute() === 'feed') {
        Feed.loadPosts(this.selectedCategory);
      }
    });

    // Auth events
    window.addEventListener('auth:login', async () => {
      // Refresh user data to get latest role
      const { refreshUser } = await import('./utils/auth.js');
      await refreshUser().catch(() => {});
      
      // Reload sidebar to show saved districts
      const sidebarEl = document.querySelector('.feed-sidebar');
      if (sidebarEl) {
        const { Sidebar } = await import('./components/Sidebar.js');
        sidebarEl.innerHTML = Sidebar.render();
        Sidebar.init();
      }
      this.handleRoute(router.getCurrentRoute());
    });
    
    // Listen for user updates (e.g., role changes)
    window.addEventListener('user:updated', () => {
      this.handleRoute(router.getCurrentRoute());
    });

    window.addEventListener('auth:logout', () => {
      this.handleRoute(router.getCurrentRoute());
    });

    // Page navigation buttons
    document.addEventListener('click', (e) => {
      const pageBtn = e.target.closest('[data-page]');
      if (pageBtn) {
        e.preventDefault();
        const page = pageBtn.dataset.page;
        router.navigate(page);
      }
    });
  }
}

