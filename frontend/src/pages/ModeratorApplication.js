import { getUser, isAuthenticated } from '../utils/auth.js';
import { usersAPI } from '../utils/api.js';

export class ModeratorApplicationPage {
  static render() {
    const user = getUser();
    const isAuth = isAuthenticated();

    if (!isAuth) {
      return `
        <div class="container" style="max-width: 600px; margin: 3rem auto; padding: 2rem; text-align: center;">
          <h1 style="margin-bottom: 1rem;">Candidatura a Moderador</h1>
          <p style="color: var(--text-secondary); margin-bottom: 2rem;">
            Precisas de estar registado para te candidatares a moderador.
          </p>
          <button class="btn btn-primary" onclick="document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'auth' } }))">
            Criar Conta
          </button>
        </div>
      `;
    }

    // Check if already moderator or admin
    if (user?.role === 'moderator' || user?.role === 'admin') {
      return `
        <div class="container" style="max-width: 600px; margin: 3rem auto; padding: 2rem; text-align: center;">
          <h1 style="margin-bottom: 1rem;">Já és Moderador</h1>
          <p style="color: var(--text-secondary); margin-bottom: 2rem;">
            ${user?.role === 'admin' ? 'Como administrador, já tens acesso a todas as funcionalidades de moderação.' : 'Já és moderador do distrito: ' + (user?.districtModerator || 'N/A')}
          </p>
          <a href="/moderation" class="btn btn-primary">Ir para Painel de Moderação</a>
        </div>
      `;
    }

    return `
      <div class="container" style="max-width: 800px; margin: 2rem auto; padding: 2rem;">
        <h1 style="margin-bottom: 2rem;">Candidatura a Moderador</h1>
        
        <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-md); margin-bottom: 2rem;">
          <h2 style="margin-bottom: 1rem;">O que é ser Moderador?</h2>
          <p style="color: var(--text-secondary); margin-bottom: 1rem;">
            Os moderadores são membros da comunidade que ajudam a manter a qualidade do conteúdo 
            no OPSTOP. Como moderador, podes:
          </p>
          <ul style="list-style: disc; padding-left: 1.5rem; color: var(--text-secondary); margin-bottom: 1rem;">
            <li>Revisar e aprovar/rejeitar denúncias</li>
            <li>Moderar conteúdo no teu distrito</li>
            <li>Ajudar a manter a comunidade segura e informativa</li>
            <li>Ter acesso ao painel de moderação</li>
          </ul>
          <a href="/moderator-guide" class="btn btn-secondary btn-sm">
            Ver Guia Completo do Moderador
          </a>
        </div>

        <form id="moderator-application-form" style="display: grid; gap: 1.5rem;">
          <div class="form-group">
            <label class="form-label">Distrito *</label>
            <select class="input" id="application-district" required>
              <option value="">Seleciona o teu distrito</option>
              <option value="Aveiro">Aveiro</option>
              <option value="Beja">Beja</option>
              <option value="Braga">Braga</option>
              <option value="Bragança">Bragança</option>
              <option value="Castelo Branco">Castelo Branco</option>
              <option value="Coimbra">Coimbra</option>
              <option value="Évora">Évora</option>
              <option value="Faro">Faro</option>
              <option value="Guarda">Guarda</option>
              <option value="Leiria">Leiria</option>
              <option value="Lisboa">Lisboa</option>
              <option value="Portalegre">Portalegre</option>
              <option value="Porto">Porto</option>
              <option value="Santarém">Santarém</option>
              <option value="Setúbal">Setúbal</option>
              <option value="Viana do Castelo">Viana do Castelo</option>
              <option value="Vila Real">Vila Real</option>
              <option value="Viseu">Viseu</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label">Porque queres ser moderador? *</label>
            <textarea class="input" id="application-reason" required rows="5" placeholder="Explica porque te consideras adequado para ser moderador deste distrito..."></textarea>
          </div>

          <div class="form-group">
            <label class="form-label">Experiência (opcional)</label>
            <textarea class="input" id="application-experience" rows="4" placeholder="Descreve a tua experiência relevante..."></textarea>
          </div>

          <div id="application-status" style="display: none; padding: 1rem; border-radius: var(--radius-sm); margin-top: 1rem;"></div>

          <button type="submit" class="btn btn-primary" style="width: 100%;">
            Submeter Candidatura
          </button>
        </form>
      </div>
    `;
  }

  static init() {
    const form = document.getElementById('moderator-application-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.submitApplication();
      });
    }
  }

  static async submitApplication() {
    const statusEl = document.getElementById('application-status');
    const submitBtn = document.querySelector('#moderator-application-form button[type="submit"]');
    
    try {
      submitBtn.disabled = true;
      submitBtn.textContent = 'A submeter...';
      statusEl.style.display = 'none';

      const formData = {
        district: document.getElementById('application-district').value,
        reason: document.getElementById('application-reason').value,
        experience: document.getElementById('application-experience').value || null
      };

      await usersAPI.applyModerator(formData);

      statusEl.style.display = 'block';
      statusEl.style.background = 'var(--success-bg)';
      statusEl.style.color = 'var(--success)';
      statusEl.innerHTML = 'Candidatura submetida com sucesso! Entraremos em contacto em breve.';

      // Reset form
      document.getElementById('moderator-application-form').reset();
    } catch (error) {
      statusEl.style.display = 'block';
      statusEl.style.background = 'var(--danger-bg)';
      statusEl.style.color = 'var(--danger)';
      statusEl.innerHTML = 'Erro ao submeter candidatura: ' + (error.error || error.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submeter Candidatura';
    }
  }
}

