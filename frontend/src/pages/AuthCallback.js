// Handle OAuth callback - receives token from URL and stores it
import { setToken, setUser, refreshUser } from '../utils/auth.js';
import { authAPI } from '../utils/api.js';

export class AuthCallbackPage {
  static async render() {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const error = params.get('error');

    if (error) {
      return `
        <div class="container" style="max-width: 600px; margin: 2rem auto; padding: 2rem; text-align: center;">
          <h1 style="color: var(--danger); margin-bottom: 1rem;">Erro na Autenticação</h1>
          <p style="color: var(--text-secondary); margin-bottom: 2rem;">
            Ocorreu um erro ao autenticar com ${error}. Por favor, tenta novamente.
          </p>
          <a href="#feed" class="btn btn-primary">Voltar ao Feed</a>
        </div>
      `;
    }

    if (token) {
      try {
        // Store token
        setToken(token);
        
        // Get user data
        const user = await authAPI.getMe();
        setUser(user);
        
        // Redirect to feed after short delay
        setTimeout(() => {
          window.location.hash = 'feed';
          window.location.reload();
        }, 1000);
        
        return `
          <div class="container" style="max-width: 600px; margin: 2rem auto; padding: 2rem; text-align: center;">
            <h1 style="color: var(--success); margin-bottom: 1rem;">Autenticação Bem-Sucedida!</h1>
            <p style="color: var(--text-secondary); margin-bottom: 2rem;">
              A redirecionar...
            </p>
            <div class="spinner" style="margin: 0 auto;"></div>
          </div>
        `;
      } catch (error) {
        return `
          <div class="container" style="max-width: 600px; margin: 2rem auto; padding: 2rem; text-align: center;">
            <h1 style="color: var(--danger); margin-bottom: 1rem;">Erro na Autenticação</h1>
            <p style="color: var(--text-secondary); margin-bottom: 2rem;">
              ${error.error || error.message || 'Erro desconhecido'}
            </p>
            <a href="#feed" class="btn btn-primary">Voltar ao Feed</a>
          </div>
        `;
      }
    }

    return `
      <div class="container" style="max-width: 600px; margin: 2rem auto; padding: 2rem; text-align: center;">
        <h1 style="margin-bottom: 1rem;">Token não encontrado</h1>
        <p style="color: var(--text-secondary); margin-bottom: 2rem;">
          Por favor, tenta fazer login novamente.
        </p>
        <a href="#feed" class="btn btn-primary">Voltar ao Feed</a>
      </div>
    `;
  }
}

