import { login, register, refreshUser, getUser } from '../utils/auth.js';
import { Icons } from '../utils/icons.js';
import { API_URL } from '../config.js';

export class AuthModal {
  static render() {
    return `
      <div class="modal-overlay hidden" id="auth-modal">
        <div class="modal">
          <div class="modal-header">
            <h2 class="modal-title" id="auth-modal-title">Entrar</h2>
            <button class="modal-close" id="auth-modal-close">&times;</button>
          </div>
          
          <!-- Social Login -->
          <div style="margin-bottom: 1.5rem;">
            <button class="btn btn-secondary" style="width: 100%; margin-bottom: 0.5rem; display: flex; align-items: center; justify-content: center; gap: 0.5rem;" id="btn-google-login">
              <span style="display: inline-flex; align-items: center;">${Icons.google}</span>
              <span>Continuar com Google</span>
            </button>
            <button class="btn btn-secondary" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 0.5rem;" id="btn-facebook-login">
              <span style="display: inline-flex; align-items: center;">${Icons.facebook}</span>
              <span>Continuar com Facebook</span>
            </button>
          </div>

          <div style="text-align: center; margin: 1rem 0; color: var(--text-secondary);">
            ou
          </div>

          <form id="auth-form">
            <div class="form-group" id="username-group" style="display: none;">
              <label class="form-label">Nome de utilizador *</label>
              <input type="text" class="input" id="auth-username" placeholder="username">
            </div>
            <div class="form-group">
              <label class="form-label">Email</label>
              <input type="email" class="input" id="auth-email" required placeholder="email@exemplo.com">
            </div>
            <div class="form-group">
              <label class="form-label">Password</label>
              <input type="password" class="input" id="auth-password" required placeholder="••••••••">
            </div>
            <div class="form-group">
              <button type="submit" class="btn btn-primary" style="width: 100%;" id="auth-submit-btn">Entrar</button>
              <button type="button" class="btn btn-secondary" style="width: 100%; margin-top: 0.5rem;" id="btn-toggle-mode">
                Não tens conta? Regista-te
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  static init() {
    const modal = document.getElementById('auth-modal');
    const closeBtn = document.getElementById('auth-modal-close');
    const form = document.getElementById('auth-form');
    const toggleBtn = document.getElementById('btn-toggle-mode');
    const submitBtn = document.getElementById('auth-submit-btn');
    const titleEl = document.getElementById('auth-modal-title');
    const usernameGroup = document.getElementById('username-group');
    const usernameInput = document.getElementById('auth-username');
    let isRegisterMode = false;

    // Open modal event
    document.addEventListener('modal:open', (e) => {
      if (e.detail.modal === 'auth') {
        modal.classList.remove('hidden');
        // Reset to login mode when opening
        this.setLoginMode();
        isRegisterMode = false;
      }
    });

    // Close modal
    closeBtn.addEventListener('click', () => {
      modal.classList.add('hidden');
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.add('hidden');
      }
    });

    // Toggle register/login mode
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        isRegisterMode = !isRegisterMode;
        if (isRegisterMode) {
          this.setRegisterMode();
        } else {
          this.setLoginMode();
        }
      });
    }

    // Social login buttons - redirect to OAuth endpoints
    const googleBtn = document.getElementById('btn-google-login');
    if (googleBtn) {
      googleBtn.addEventListener('click', () => {
        window.location.href = `${API_URL.replace('/api', '')}/api/auth/google`;
      });
    }

    const facebookBtn = document.getElementById('btn-facebook-login');
    if (facebookBtn) {
      facebookBtn.addEventListener('click', () => {
        window.location.href = `${API_URL.replace('/api', '')}/api/auth/facebook`;
      });
    }

    // Form submit
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const email = document.getElementById('auth-email').value;
      const password = document.getElementById('auth-password').value;
      const username = document.getElementById('auth-username').value;

      try {
        if (isRegisterMode) {
          if (!username) {
            alert('Nome de utilizador é obrigatório para registo.');
            return;
          }
          await register(username, email, password);
        } else {
          await login(email, password);
        }
        
        // Refresh user data to get preferredDistricts
        await refreshUser();
        
        modal.classList.add('hidden');
        window.dispatchEvent(new Event('auth:login'));
        
        // Reload sidebar to show saved districts
        const { Sidebar } = await import('./Sidebar.js');
        const sidebarEl = document.querySelector('.sidebar');
        if (sidebarEl) {
          sidebarEl.outerHTML = Sidebar.render();
          Sidebar.init();
        }
        
        // Reload feed with new districts
        window.dispatchEvent(new CustomEvent('district:change', { detail: { districts: getUser()?.preferredDistricts || [] } }));
        
        window.location.reload();
      } catch (error) {
        alert(error.error || 'Erro ao autenticar');
      }
    });
  }

  static setLoginMode() {
    const titleEl = document.getElementById('auth-modal-title');
    const submitBtn = document.getElementById('auth-submit-btn');
    const toggleBtn = document.getElementById('btn-toggle-mode');
    const usernameGroup = document.getElementById('username-group');
    const usernameInput = document.getElementById('auth-username');

    if (titleEl) titleEl.textContent = 'Entrar';
    if (submitBtn) submitBtn.textContent = 'Entrar';
    if (toggleBtn) toggleBtn.textContent = 'Não tens conta? Regista-te';
    if (usernameGroup) usernameGroup.style.display = 'none';
    if (usernameInput) usernameInput.required = false;
  }

  static setRegisterMode() {
    const titleEl = document.getElementById('auth-modal-title');
    const submitBtn = document.getElementById('auth-submit-btn');
    const toggleBtn = document.getElementById('btn-toggle-mode');
    const usernameGroup = document.getElementById('username-group');
    const usernameInput = document.getElementById('auth-username');

    if (titleEl) titleEl.textContent = 'Registar';
    if (submitBtn) submitBtn.textContent = 'Registar';
    if (toggleBtn) toggleBtn.textContent = 'Já tens conta? Entrar';
    if (usernameGroup) usernameGroup.style.display = 'block';
    if (usernameInput) usernameInput.required = true;
  }

}

