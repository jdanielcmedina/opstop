import { subscriptionsAPI } from '../utils/api.js';
import { getUser, refreshUser } from '../utils/auth.js';

export class SubscriptionModal {
  static render() {
    return `
      <div class="modal-overlay hidden" id="subscription-modal">
        <div class="modal" style="max-width: 600px;">
          <div class="modal-header">
            <h2 class="modal-title">Planos de Subscrição</h2>
            <button class="modal-close" id="subscription-modal-close">&times;</button>
          </div>
          <div class="subscription-plans" style="grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));">
            <!-- Free Plan -->
            <div class="subscription-plan">
              <div class="plan-header">
                <h3 class="plan-name">Gratuita</h3>
                <div class="plan-price">Grátis</div>
              </div>
              <ul class="plan-features">
                <li>Ver publicações</li>
                <li>Comentar e interagir</li>
                <li>Publicidade exibida</li>
                <li>Publicações expiram após 12h</li>
              </ul>
              <button class="btn btn-secondary" disabled style="width: 100%;">Plano Atual</button>
            </div>

            <!-- Premium Plan -->
            <div class="subscription-plan featured">
              <div class="plan-badge">Recomendado</div>
              <div class="plan-header">
                <h3 class="plan-name">Premium</h3>
                <div class="plan-price">€1.99<span class="plan-period">/mês</span></div>
              </div>
              <ul class="plan-features">
                <li>Sem publicidade</li>
                <li>Notificações habilitadas</li>
                <li>Publicações permanentes</li>
                <li>Acesso completo</li>
              </ul>
              <button class="btn btn-primary" data-plan="premium" style="width: 100%;">Subscrever</button>
            </div>
          </div>
          <div id="subscription-status" style="margin-top: 1rem; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-sm); display: none;">
            <!-- Subscription status will be shown here -->
          </div>
        </div>
      </div>
    `;
  }

  static init() {
    const modal = document.getElementById('subscription-modal');
    const closeBtn = document.getElementById('subscription-modal-close');
    const statusEl = document.getElementById('subscription-status');

    // Open modal event
    document.addEventListener('modal:open', (e) => {
      if (e.detail.modal === 'subscription') {
        modal.classList.remove('hidden');
        this.loadCurrentSubscription();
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

    // Subscribe buttons
    document.querySelectorAll('[data-plan]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const planType = btn.dataset.plan;
        btn.disabled = true;
        const originalText = btn.textContent;
        btn.textContent = 'A processar...';
        try {
          await this.subscribe(planType);
        } catch (error) {
          btn.disabled = false;
          btn.textContent = originalText;
        }
      });
    });
  }

  static async loadCurrentSubscription() {
    try {
      // Only load subscription if user is authenticated
      const { isAuthenticated } = await import('../utils/auth.js');
      if (!isAuthenticated()) {
        return; // Don't show error, just skip
      }

      const subscription = await subscriptionsAPI.getMe();
      const statusEl = document.getElementById('subscription-status');
      
      if (subscription) {
        statusEl.style.display = 'block';
        statusEl.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <div>
              <strong>Plano Atual: ${subscription.planType === 'premium' ? 'Premium' : 'Gratuita'}</strong>
              ${subscription.expiresAt ? `<div style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 0.25rem;">Expira em: ${new Date(subscription.expiresAt).toLocaleDateString('pt-PT')}</div>` : subscription.planType === 'premium' ? '<div style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 0.25rem;">Renovação automática</div>' : ''}
            </div>
            <button class="btn btn-secondary btn-sm" id="btn-cancel-subscription">Cancelar</button>
          </div>
        `;

        const cancelBtn = document.getElementById('btn-cancel-subscription');
        if (cancelBtn) {
          cancelBtn.addEventListener('click', async () => {
            if (confirm('Tens a certeza que queres cancelar a subscrição?')) {
              await this.cancelSubscription();
            }
          });
        }
      } else {
        statusEl.style.display = 'none';
      }
    } catch (error) {
      console.error('Error loading subscription:', error);
    }
  }

  static async subscribe(planType) {
    try {
      if (planType === 'premium') {
        const confirmMsg = 'Subscrever Premium por €1.99/mês?\n\nBenefícios:\n• Sem publicidade\n• Notificações habilitadas\n• Publicações permanentes';
        if (!confirm(confirmMsg)) {
          throw new Error('Subscrição cancelada');
        }
      }
      
      await subscriptionsAPI.create({ planType });
      alert(planType === 'premium' 
        ? 'Subscrição Premium ativada com sucesso! 🎉' 
        : 'Plano alterado para Gratuita.');
      await refreshUser();
      window.location.reload();
    } catch (error) {
      if (error.message !== 'Subscrição cancelada') {
        alert('Erro ao subscrever: ' + (error.error || error.message));
      }
      throw error;
    }
  }

  static async cancelSubscription() {
    try {
      await subscriptionsAPI.cancel();
      alert('Subscrição cancelada.');
      await refreshUser();
      this.loadCurrentSubscription();
    } catch (error) {
      alert('Erro ao cancelar: ' + (error.error || error.message));
    }
  }
}

