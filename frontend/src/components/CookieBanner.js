import { Icons } from '../utils/icons.js';

export class CookieBanner {
  static render() {
    // Check if consent already given
    const consent = localStorage.getItem('cookie-consent');
    if (consent) {
      return ''; // Don't show if consent already given
    }

    return `
      <div class="cookie-banner hidden" id="cookie-banner" style="
        position: fixed;
        bottom: 0;
        left: 0;
        right: 0;
        background: var(--bg-primary);
        border-top: 2px solid var(--border);
        box-shadow: 0 -4px 12px rgba(0, 0, 0, 0.1);
        z-index: 1000;
        padding: 1.5rem;
        max-width: 100%;
      ">
        <div style="max-width: 1200px; margin: 0 auto; display: flex; align-items: flex-start; gap: 1rem; flex-wrap: wrap;">
          <div style="flex-shrink: 0; width: 48px; height: 48px; background: var(--primary); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white;">
            ${Icons.cookie}
          </div>
          <div style="flex: 1; min-width: 250px;">
            <h3 style="margin: 0 0 0.5rem 0; font-size: 1.125rem; font-weight: 600; color: var(--text-primary); display: flex; align-items: center; gap: 0.5rem;">
              ${Icons.shield}
              Utilizamos Cookies
            </h3>
            <p style="margin: 0 0 1rem 0; font-size: 0.875rem; color: var(--text-secondary); line-height: 1.5;">
              Utilizamos cookies para melhorar a tua experiência, analisar o tráfego do site e personalizar conteúdo. 
              Ao continuar a navegar, concordas com a nossa 
              <a href="#cookies" style="color: var(--primary); text-decoration: underline;" data-page="cookies">Política de Cookies</a>, 
              <a href="#terms" style="color: var(--primary); text-decoration: underline;" data-page="terms">Termos de Utilização</a> 
              e 
              <a href="#conditions" style="color: var(--primary); text-decoration: underline;" data-page="conditions">Condições de Privacidade</a>.
            </p>
            <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
              <button 
                id="cookie-accept" 
                class="btn btn-primary" 
                style="padding: 0.5rem 1.5rem; font-size: 0.875rem; font-weight: 600;"
              >
                Aceitar Todos
              </button>
              <button 
                id="cookie-reject" 
                class="btn btn-ghost" 
                style="padding: 0.5rem 1.5rem; font-size: 0.875rem; font-weight: 600;"
              >
                Rejeitar
              </button>
            </div>
          </div>
          <button 
            id="cookie-close" 
            style="
              flex-shrink: 0;
              width: 32px;
              height: 32px;
              border: none;
              background: transparent;
              color: var(--text-secondary);
              cursor: pointer;
              font-size: 1.5rem;
              line-height: 1;
              padding: 0;
              display: flex;
              align-items: center;
              justify-content: center;
            "
            title="Fechar"
          >
            &times;
          </button>
        </div>
      </div>
    `;
  }

  static init() {
    // Check if consent already given
    const consent = localStorage.getItem('cookie-consent');
    if (consent) {
      return; // Don't show if consent already given
    }

    // Show banner after a short delay
    setTimeout(() => {
      const banner = document.getElementById('cookie-banner');
      if (banner) {
        banner.classList.remove('hidden');
      }
    }, 1000);

    // Accept button
    const acceptBtn = document.getElementById('cookie-accept');
    if (acceptBtn) {
      acceptBtn.addEventListener('click', () => {
        this.handleAccept();
      });
    }

    // Reject button
    const rejectBtn = document.getElementById('cookie-reject');
    if (rejectBtn) {
      rejectBtn.addEventListener('click', () => {
        this.handleReject();
      });
    }

    // Close button
    const closeBtn = document.getElementById('cookie-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        this.handleReject(); // Treat close as reject
      });
    }
  }

  static handleAccept() {
    localStorage.setItem('cookie-consent', 'accepted');
    localStorage.setItem('cookie-consent-date', new Date().toISOString());
    this.hideBanner();
  }

  static handleReject() {
    localStorage.setItem('cookie-consent', 'rejected');
    localStorage.setItem('cookie-consent-date', new Date().toISOString());
    this.hideBanner();
  }

  static hideBanner() {
    const banner = document.getElementById('cookie-banner');
    if (banner) {
      banner.classList.add('hidden');
      // Remove from DOM after animation
      setTimeout(() => {
        banner.remove();
      }, 300);
    }
  }
}

