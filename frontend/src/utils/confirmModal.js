/**
 * Custom confirmation modal utility
 * Replaces browser confirm() dialogs with a styled modal
 */
export function showConfirmModal(options = {}) {
  const {
    title = 'Confirmar Ação',
    message = 'Tens a certeza que queres continuar?',
    confirmText = 'Confirmar',
    cancelText = 'Cancelar',
    confirmButtonClass = 'btn-primary',
    cancelButtonClass = 'btn-secondary',
    danger = false
  } = options;

  return new Promise((resolve) => {
    // Create overlay
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.id = 'confirm-modal-overlay';
    overlay.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 1rem;';

    // Create modal
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.cssText = 'max-width: 450px; width: 100%;';
    modal.onclick = (e) => e.stopPropagation();

    modal.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">${title}</h2>
        <button class="modal-close" id="confirm-modal-close">&times;</button>
      </div>
      <div class="modal-body" style="padding: 1.5rem;">
        <p style="margin: 0; color: var(--text-primary); line-height: 1.6;">${message}</p>
      </div>
      <div class="modal-actions" style="display: flex; gap: 0.75rem; justify-content: flex-end; padding: 1rem 1.5rem; border-top: 1px solid var(--border);">
        <button class="btn ${cancelButtonClass}" id="confirm-modal-cancel">${cancelText}</button>
        <button class="btn ${danger ? 'btn-danger' : confirmButtonClass}" id="confirm-modal-confirm">${confirmText}</button>
      </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    // Close function
    const close = (result) => {
      overlay.remove();
      resolve(result);
    };

    // Event listeners
    const closeBtn = document.getElementById('confirm-modal-close');
    const cancelBtn = document.getElementById('confirm-modal-cancel');
    const confirmBtn = document.getElementById('confirm-modal-confirm');

    closeBtn.addEventListener('click', () => close(false));
    cancelBtn.addEventListener('click', () => close(false));
    confirmBtn.addEventListener('click', () => close(true));

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        close(false);
      }
    });

    // ESC key to close
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        close(false);
        document.removeEventListener('keydown', handleEsc);
      }
    };
    document.addEventListener('keydown', handleEsc);
  });
}

