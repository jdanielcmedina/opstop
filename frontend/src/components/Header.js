import { getUser, isAuthenticated, logout } from '../utils/auth.js';
import { CATEGORIES } from '../config.js';
import { Icons } from '../utils/icons.js';

export class Header {
  static render() {
    const user = getUser();
    // Check if user exists in localStorage (synchronous check)
    // The actual auth check will be done asynchronously when needed
    const isAuth = !!user;

    return `
      <header class="header">
        <div class="header-content">
          <!-- Logo -->
          <div class="logo-section">
            <div class="logo-icon">OP</div>
            <div class="logo-text">OPSTOP</div>
          </div>

          <!-- Desktop Navigation -->
          <nav class="nav" id="desktop-nav">
            <button class="nav-btn" data-page="feed" id="nav-btn-feed">Feed</button>
            <button class="nav-btn" data-page="map" id="nav-btn-map">Mapa</button>
            <div class="dropdown">
              <button class="nav-btn" id="btn-about-dropdown">Sobre</button>
              <div class="dropdown-menu hidden" id="about-dropdown">
                <button class="dropdown-item" data-page="ads">Anunciar</button>
                <button class="dropdown-item" data-page="terms">Termos</button>
                <button class="dropdown-item" data-page="conditions">Condições</button>
                <button class="dropdown-item" data-page="cookies">Cookies</button>
                <button class="dropdown-item" data-page="about">Sobre</button>
              </div>
            </div>
            ${isAuth && (user?.role === 'advertiser' || user?.role === 'admin') ? `
              <button class="nav-btn" data-page="advertiser-dashboard">Meus Anúncios</button>
            ` : ''}
            ${isAuth && (user?.role === 'moderator' || user?.role === 'admin') ? `
              <button class="nav-btn" data-page="moderation">Moderação</button>
            ` : ''}
            ${isAuth && user?.role === 'admin' ? `
              <button class="nav-btn" data-page="admin">Admin</button>
            ` : ''}
          </nav>

          <!-- Actions -->
          <div class="header-actions">
            <button class="btn-icon" id="btn-theme" title="Alternar tema">
              <svg id="theme-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="5"></circle>
                <line x1="12" y1="1" x2="12" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="23"></line>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                <line x1="1" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="12" x2="23" y2="12"></line>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
              </svg>
            </button>
            ${isAuth ? `
              <button class="btn btn-primary" id="btn-new-post">
                Novo Alerta
              </button>
              <div class="user-menu">
                <button class="user-menu-button" id="btn-user-menu">
                  <div class="user-avatar">
                    ${user?.avatarUrl ? `
                      <img src="${user.avatarUrl}" alt="${user.username}">
                    ` : `
                      ${user?.username?.charAt(0).toUpperCase() || 'U'}
                    `}
                  </div>
                  <span>${user?.username || 'User'}</span>
                </button>
                <div class="user-menu-dropdown hidden" id="user-menu-dropdown">
                  <button class="user-menu-item" id="btn-edit-profile">Editar Perfil</button>
                  ${user?.role === 'user' ? `
                    <button class="user-menu-item" data-page="moderator-application">Candidatar a Moderador</button>
                  ` : ''}
                  <button class="user-menu-item danger" id="btn-logout">Sair</button>
                </div>
              </div>
            ` : `
              <button class="btn btn-ghost" id="btn-login">Entrar</button>
            `}
          </div>

          <!-- Mobile Menu Button -->
          <button class="btn-icon mobile-only" id="btn-mobile-menu" style="font-size: 1.5rem; font-weight: 700;">☰</button>
        </div>

        <!-- Category Filters (only shown on feed) -->
        <div class="categories hidden" id="category-filters">
          <button class="category-btn active" data-category="all" style="--category-color: ${CATEGORIES.all.color}">Todos</button>
          ${Object.entries(CATEGORIES).filter(([key]) => key !== 'all').map(([key, cat]) => `
            <button class="category-btn" data-category="${key}" style="--category-color: ${cat.color}">
              ${cat.label}
            </button>
          `).join('')}
        </div>

        <!-- Mobile Menu Overlay -->
        <div class="mobile-menu-overlay hidden" id="mobile-menu-overlay"></div>
        
        <!-- Mobile Menu -->
        <div class="mobile-menu hidden" id="mobile-menu">
          <div class="mobile-menu-header">
            <div class="mobile-menu-logo">
              <div class="logo-icon">OP</div>
              <div class="logo-text">OPSTOP</div>
            </div>
            <button class="mobile-menu-close" id="btn-mobile-menu-close">×</button>
          </div>
          
          <div class="mobile-menu-content">
            ${isAuth ? `
              <div class="mobile-menu-user">
                <div class="user-avatar-large">
                  ${user?.avatarUrl ? `
                    <img src="${user.avatarUrl}" alt="${user.username}">
                  ` : `
                    ${user?.username?.charAt(0).toUpperCase() || 'U'}
                  `}
                </div>
                <div class="mobile-menu-user-info">
                  <div class="mobile-menu-username">${user?.username || 'User'}</div>
                  <div class="mobile-menu-user-email">${user?.email || ''}</div>
                </div>
              </div>
            ` : ''}
            
            <div class="mobile-menu-section">
              <button class="mobile-menu-item active" data-page="feed">
                <span class="mobile-menu-icon">${Icons.newspaper}</span>
                <span>Feed</span>
              </button>
              <button class="mobile-menu-item" data-page="map">
                <span class="mobile-menu-icon">${Icons.map}</span>
                <span>Mapa</span>
              </button>
            </div>
            
            ${isAuth && (user?.role === 'advertiser' || user?.role === 'admin') ? `
              <div class="mobile-menu-section">
                <div class="mobile-menu-section-title">Anúncios</div>
                <button class="mobile-menu-item" data-page="advertiser-dashboard">
                  <span class="mobile-menu-icon">${Icons.barChart}</span>
                  <span>Meus Anúncios</span>
                </button>
              </div>
            ` : ''}
            
            ${isAuth && (user?.role === 'moderator' || user?.role === 'admin') ? `
              <div class="mobile-menu-section">
                <div class="mobile-menu-section-title">Moderação</div>
                <button class="mobile-menu-item" data-page="moderation">
                  <span class="mobile-menu-icon">${Icons.shield}</span>
                  <span>Moderação</span>
                </button>
              </div>
            ` : ''}
            
            ${isAuth && user?.role === 'admin' ? `
              <div class="mobile-menu-section">
                <button class="mobile-menu-item" data-page="admin">
                  <span class="mobile-menu-icon">${Icons.settings}</span>
                  <span>Admin</span>
                </button>
              </div>
            ` : ''}
            
            <div class="mobile-menu-section">
              <div class="mobile-menu-section-title">Sobre</div>
              <button class="mobile-menu-item" data-page="ads">
                <span class="mobile-menu-icon">${Icons.megaphone}</span>
                <span>Anunciar</span>
              </button>
              <button class="mobile-menu-item" data-page="about">
                <span class="mobile-menu-icon">${Icons.info}</span>
                <span>Sobre</span>
              </button>
              <button class="mobile-menu-item" data-page="terms">
                <span class="mobile-menu-icon">${Icons.fileText}</span>
                <span>Termos</span>
              </button>
              <button class="mobile-menu-item" data-page="conditions">
                <span class="mobile-menu-icon">${Icons.clipboard}</span>
                <span>Condições</span>
              </button>
              <button class="mobile-menu-item" data-page="cookies">
                <span class="mobile-menu-icon">${Icons.cookie}</span>
                <span>Cookies</span>
              </button>
            </div>
            
            ${isAuth && user?.role === 'user' ? `
              <div class="mobile-menu-section">
                <button class="mobile-menu-item" data-page="moderator-application">
                  <span class="mobile-menu-icon">${Icons.user}</span>
                  <span>Candidatar a Moderador</span>
                </button>
              </div>
            ` : ''}
            
            ${isAuth ? `
              <div class="mobile-menu-section">
                <div class="mobile-menu-section-title">Conta</div>
                <button class="mobile-menu-item" data-action="edit-profile">
                  <span class="mobile-menu-icon">${Icons.edit}</span>
                  <span>Editar Perfil</span>
                </button>
                <button class="mobile-menu-item mobile-menu-item-danger" id="btn-mobile-logout">
                  <span class="mobile-menu-icon">${Icons.logOut}</span>
                  <span>Sair</span>
                </button>
              </div>
            ` : `
              <div class="mobile-menu-section">
                <button class="btn btn-primary mobile-menu-login-btn" id="btn-mobile-login">
                  Entrar
                </button>
              </div>
            `}
          </div>
        </div>
      </header>
    `;
  }

  static init() {
    // Update active nav button based on current route
    this.updateActiveNav();

    // Listen for route changes
    document.addEventListener('route:change', () => {
      this.updateActiveNav();
    });
    
    // Listen for user updates (e.g., role changes)
    window.addEventListener('user:updated', () => {
      // Re-render header to show updated role
      const header = document.querySelector('.header');
      if (header) {
        const headerContent = header.innerHTML;
        header.outerHTML = this.render();
        this.init(); // Re-initialize
      }
    });

    // Category buttons
    document.querySelectorAll('.category-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const category = btn.dataset.category;
        document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.dispatchEvent(new CustomEvent('category:select', { detail: { category } }));
      });
    });

    // About dropdown
    const aboutBtn = document.getElementById('btn-about-dropdown');
    const aboutDropdown = document.getElementById('about-dropdown');
    if (aboutBtn && aboutDropdown) {
      aboutBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        aboutDropdown.classList.toggle('hidden');
      });
      
      document.addEventListener('click', () => {
        aboutDropdown.classList.add('hidden');
      });
    }

    // User menu
    const userMenuBtn = document.getElementById('btn-user-menu');
    const userMenuDropdown = document.getElementById('user-menu-dropdown');
    if (userMenuBtn && userMenuDropdown) {
      userMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        userMenuDropdown.classList.toggle('hidden');
      });
      
      document.addEventListener('click', () => {
        userMenuDropdown.classList.add('hidden');
      });
    }

    // Auth buttons
    const btnLogin = document.getElementById('btn-login');
    if (btnLogin) {
      btnLogin.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'auth' } }));
      });
    }

    const btnLogout = document.getElementById('btn-logout');
    if (btnLogout) {
      btnLogout.addEventListener('click', () => {
        logout();
        window.location.reload();
      });
    }

    const btnNewPost = document.getElementById('btn-new-post');
    if (btnNewPost) {
      btnNewPost.addEventListener('click', async () => {
        const user = getUser();
        if (!user) {
          document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'auth' } }));
        } else {
          document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'new-post' } }));
        }
      });
    }

    // Theme toggle
    const btnTheme = document.getElementById('btn-theme');
    if (btnTheme) {
      btnTheme.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('opstop_theme', newTheme);
        Header.updateThemeIcon(btnTheme, newTheme);
        
        // Dispatch theme change event for map
        window.dispatchEvent(new CustomEvent('theme:change', { detail: { theme: newTheme } }));
      });
      
      // Load saved theme
      const savedTheme = localStorage.getItem('opstop_theme') || 'light';
      document.documentElement.setAttribute('data-theme', savedTheme);
      Header.updateThemeIcon(btnTheme, savedTheme);
    }

    // Mobile menu
    const btnMobileMenu = document.getElementById('btn-mobile-menu');
    const btnMobileMenuClose = document.getElementById('btn-mobile-menu-close');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileMenuOverlay = document.getElementById('mobile-menu-overlay');
    
    const openMobileMenu = () => {
      mobileMenu?.classList.remove('hidden');
      mobileMenuOverlay?.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    };
    
    const closeMobileMenu = () => {
      mobileMenu?.classList.add('hidden');
      mobileMenuOverlay?.classList.add('hidden');
      document.body.style.overflow = '';
    };
    
    if (btnMobileMenu) {
      btnMobileMenu.addEventListener('click', openMobileMenu);
    }
    
    if (btnMobileMenuClose) {
      btnMobileMenuClose.addEventListener('click', closeMobileMenu);
    }
    
    if (mobileMenuOverlay) {
      mobileMenuOverlay.addEventListener('click', closeMobileMenu);
    }
    
    // Close menu when clicking menu items
    document.querySelectorAll('.mobile-menu-item').forEach(item => {
      item.addEventListener('click', () => {
        closeMobileMenu();
      });
    });

    // Mobile menu items
    const btnMobileLogin = document.getElementById('btn-mobile-login');
    if (btnMobileLogin) {
      btnMobileLogin.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'auth' } }));
      });
    }

    const btnMobileLogout = document.getElementById('btn-mobile-logout');
    if (btnMobileLogout) {
      btnMobileLogout.addEventListener('click', () => {
        logout();
        window.location.reload();
      });
    }
    
    // Edit profile action
    const editProfileBtn = document.getElementById('btn-edit-profile');
    if (editProfileBtn) {
      editProfileBtn.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'edit-profile' } }));
      });
    }
    
    document.querySelectorAll('[data-action="edit-profile"]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'edit-profile' } }));
      });
    });
  }
  
  // Update theme icon
  static updateThemeIcon(btn, theme) {
    const icon = btn.querySelector('#theme-icon');
    if (icon) {
      if (theme === 'dark') {
        // Sun icon for dark mode (click to switch to light)
        icon.innerHTML = `
          <circle cx="12" cy="12" r="5"></circle>
          <line x1="12" y1="1" x2="12" y2="3"></line>
          <line x1="12" y1="21" x2="12" y2="23"></line>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
          <line x1="1" y1="12" x2="3" y2="12"></line>
          <line x1="21" y1="12" x2="23" y2="12"></line>
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
        `;
      } else {
        // Moon icon for light mode (click to switch to dark)
        icon.innerHTML = `
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
        `;
      }
    }
  }

  static updateActiveNav() {
    import('../utils/router.js').then(({ router }) => {
      const currentRoute = router.getCurrentRoute();
      
      // Remove active from all nav buttons
      document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
      });

      // Add active to current route button
      const activeBtn = document.querySelector(`[data-page="${currentRoute}"]`);
      if (activeBtn) {
        activeBtn.classList.add('active');
      }
    });
  }
}
