import { reportsAPI } from '../utils/api.js';
import { Icons } from '../utils/icons.js';

export class ReportModal {
  static render() {
    return `
      <div class="modal-overlay hidden" id="report-modal">
        <div class="modal" style="max-width: 400px;">
          <div class="modal-header">
            <h2 class="modal-title">Reportar Publicação</h2>
            <button class="modal-close" id="report-modal-close">&times;</button>
          </div>
          
          <form id="report-form">
            <div class="form-group">
              <label class="form-label">Motivo do reporte *</label>
              <select class="input" id="report-reason" required>
                <option value="">Seleciona um motivo</option>
                <option value="spam">Spam</option>
                <option value="offensive">Ofensivo</option>
                <option value="inappropriate">Inapropriado</option>
                <option value="fake">Falso</option>
                <option value="other">Outro</option>
              </select>
            </div>
            
            <div class="form-group">
              <label class="form-label">Descrição (opcional)</label>
              <textarea 
                class="input" 
                id="report-description" 
                rows="4" 
                placeholder="Adiciona mais detalhes sobre o motivo do reporte..."
                style="resize: vertical;"
              ></textarea>
            </div>
            
            <div class="form-group" style="display: flex; gap: 0.5rem; justify-content: flex-end; margin-top: 1.5rem;">
              <button type="button" class="btn btn-secondary" id="report-cancel-btn">Cancelar</button>
              <button type="submit" class="btn btn-primary" id="report-submit-btn">Enviar Reporte</button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  static init() {
    const modal = document.getElementById('report-modal');
    const closeBtn = document.getElementById('report-modal-close');
    const cancelBtn = document.getElementById('report-cancel-btn');
    const form = document.getElementById('report-form');
    const submitBtn = document.getElementById('report-submit-btn');

    let currentReportType = null;
    let currentReportedItemId = null;

    // Open modal event
    document.addEventListener('modal:open', (e) => {
      if (e.detail.modal === 'report') {
        currentReportType = e.detail.reportType || 'post';
        currentReportedItemId = e.detail.reportedItemId;
        modal.classList.remove('hidden');
        form.reset();
      }
    });

    // Close modal
    const closeModal = () => {
      modal.classList.add('hidden');
      form.reset();
      currentReportType = null;
      currentReportedItemId = null;
    };

    closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) {
      cancelBtn.addEventListener('click', closeModal);
    }

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });

    // Form submit
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const reason = document.getElementById('report-reason').value;
      const description = document.getElementById('report-description').value.trim();

      if (!reason) {
        alert('Por favor, seleciona um motivo para o reporte.');
        return;
      }

      if (!currentReportType || !currentReportedItemId) {
        alert('Erro: Informações do reporte não encontradas.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'A enviar...';

      try {
        await reportsAPI.create({
          reportType: currentReportType,
          reportedItemId: currentReportedItemId,
          reason,
          description: description || undefined
        });

        // Show success message
        submitBtn.textContent = '✓ Enviado';
        submitBtn.style.background = 'var(--success)';
        
        setTimeout(() => {
          closeModal();
          submitBtn.disabled = false;
          submitBtn.textContent = 'Enviar Reporte';
          submitBtn.style.background = '';
        }, 1000);
      } catch (error) {
        alert('Erro ao enviar reporte: ' + (error.error || error.message));
        submitBtn.disabled = false;
        submitBtn.textContent = 'Enviar Reporte';
      }
    });
  }
}

