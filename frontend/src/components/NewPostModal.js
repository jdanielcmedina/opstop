import { postsAPI, mediaAPI } from '../utils/api.js';
import { getUser, isAuthenticated } from '../utils/auth.js';
import { CATEGORIES } from '../config.js';
import { Icons } from '../utils/icons.js';

export class NewPostModal {
  static render() {
    return `
      <div class="modal-overlay hidden" id="new-post-modal">
        <div class="modal">
          <div class="modal-header">
            <h2 class="modal-title">Nova Publicação</h2>
            <button class="modal-close" id="new-post-modal-close">&times;</button>
          </div>
          <form id="new-post-form">
            <div class="form-group">
              <label class="form-label">Categoria</label>
              <select class="input" id="post-category" required>
                ${Object.entries(CATEGORIES).filter(([key]) => key !== 'all').map(([key, cat]) => `
                  <option value="${key}">${cat.label}</option>
                `).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Descrição</label>
              <textarea class="form-textarea" id="post-description" required 
                        placeholder="Descreve a situação..." rows="4"></textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Localização (opcional)</label>
              <input type="text" class="input" id="post-address" placeholder="Endereço ou localização">
              <small style="color: var(--text-secondary); font-size: 0.75rem; display: block; margin-top: 0.25rem;">
                Ou permite acesso à localização do dispositivo
              </small>
            </div>
            <div class="form-group">
              <label class="form-label">Fotos/Vídeos (opcional)</label>
              <input type="file" id="post-media" multiple accept="image/*,video/*" style="display: none;">
              <button type="button" id="post-media-btn" class="btn btn-secondary" style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 0.5rem;">
                <span style="display: inline-flex; align-items: center; width: 18px; height: 18px;">${Icons.camera}</span>
                Adicionar Fotos/Vídeos
              </button>
              <div id="media-preview" style="margin-top: 0.5rem;"></div>
            </div>
          <div class="form-group">
            <div id="post-limit-info" style="margin-bottom: 0.5rem;"></div>
            <button type="submit" class="btn btn-primary" style="width: 100%;">Publicar</button>
          </div>
          </form>
        </div>
      </div>
    `;
  }

  static init() {
    const modal = document.getElementById('new-post-modal');
    const closeBtn = document.getElementById('new-post-modal-close');
    const form = document.getElementById('new-post-form');
    const mediaInput = document.getElementById('post-media');
    const mediaBtn = document.getElementById('post-media-btn');
    const mediaPreview = document.getElementById('media-preview');
    let selectedFiles = [];

    // Camera button click handler
    if (mediaBtn && mediaInput) {
      mediaBtn.addEventListener('click', () => {
        mediaInput.click();
      });
    }

    // Update post limit info
    const updatePostLimitInfo = () => {
      const limitInfo = document.getElementById('post-limit-info');
      if (!limitInfo) return;
      
      const user = getUser();
      const isPremium = user?.subscriptionPlan === 'premium';
      
      if (!isAuthenticated() || isPremium) {
        limitInfo.innerHTML = '';
        return;
      }
      
      const today = new Date().toDateString();
      const postsKey = `user_posts_${today}`;
      const todayPosts = JSON.parse(localStorage.getItem(postsKey) || '[]');
      const userPostCount = todayPosts.filter(p => p.userId === user?.id).length;
      
      limitInfo.innerHTML = `
        <div style="padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm); font-size: 0.875rem; color: var(--text-secondary);">
          Publicações hoje: <strong>${userPostCount}/5</strong>
          ${userPostCount >= 5 ? ' (Limite atingido)' : ''}
          ${userPostCount < 5 ? ' | <a href="/subscription" style="color: var(--primary); text-decoration: underline;">Subscreve Premium</a> para publicar sem limites' : ''}
        </div>
      `;
    };

    // Open modal event
    document.addEventListener('modal:open', (e) => {
      if (e.detail.modal === 'new-post') {
        modal.classList.remove('hidden');
        this.getLocation();
        updatePostLimitInfo();
      }
    });

    // Close modal
    closeBtn.addEventListener('click', () => {
      modal.classList.add('hidden');
      form.reset();
      selectedFiles = [];
      mediaPreview.innerHTML = '';
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.add('hidden');
        form.reset();
        selectedFiles = [];
        mediaPreview.innerHTML = '';
      }
    });

    // Media preview
    mediaInput.addEventListener('change', (e) => {
      selectedFiles = Array.from(e.target.files);
      mediaPreview.innerHTML = selectedFiles.map((file, i) => `
        <div style="display: inline-block; margin: 0.25rem;">
          ${file.type.startsWith('image/') ? `
            <img src="${URL.createObjectURL(file)}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 4px;">
          ` : `
            <video src="${URL.createObjectURL(file)}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 4px;" controls></video>
          `}
        </div>
      `).join('');
    });

    // Form submit
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      // Check post limit for free users
      const user = getUser();
      const isPremium = user?.subscriptionPlan === 'premium';
      
      if (!isPremium && isAuthenticated()) {
        const today = new Date().toDateString();
        const postsKey = `user_posts_${today}`;
        const todayPosts = JSON.parse(localStorage.getItem(postsKey) || '[]');
        const userPostCount = todayPosts.filter(p => p.userId === user?.id).length;
        
        if (userPostCount >= 5) {
          alert('Limite de 5 publicações por dia atingido para contas gratuitas. Subscreve Premium para publicar sem limites.');
          return;
        }
      }
      
      const category = document.getElementById('post-category').value;
      const description = document.getElementById('post-description').value;
      const address = document.getElementById('post-address').value;

      // Get location
      let latitude = 0;
      let longitude = 0;

      if (navigator.geolocation) {
        try {
          const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject);
          });
          latitude = position.coords.latitude;
          longitude = position.coords.longitude;
        } catch (error) {
          console.warn('Location not available:', error);
        }
      }

      try {
        // Upload media files
        const mediaUrls = [];
        for (const file of selectedFiles) {
          const result = await mediaAPI.upload(file);
          mediaUrls.push(result.fileId);
        }

        // Create post
        await postsAPI.create({
          category,
          description,
          latitude,
          longitude,
          address,
          mediaUrls: mediaUrls
        });

        // Track post for free users
        if (!isPremium && isAuthenticated()) {
          const today = new Date().toDateString();
          const postsKey = `user_posts_${today}`;
          const todayPosts = JSON.parse(localStorage.getItem(postsKey) || '[]');
          todayPosts.push({ userId: user?.id, timestamp: Date.now() });
          localStorage.setItem(postsKey, JSON.stringify(todayPosts));
        }

        modal.classList.add('hidden');
        form.reset();
        selectedFiles = [];
        mediaPreview.innerHTML = '';
        
        // Reload feed
        document.dispatchEvent(new CustomEvent('category:select', { 
          detail: { category: 'all' } 
        }));
      } catch (error) {
        alert(error.error || 'Erro ao criar publicação');
      }
    });
  }

  static getLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          // Could use reverse geocoding here to fill address
          console.log('Location:', position.coords);
        },
        (error) => {
          console.warn('Location error:', error);
        }
      );
    }
  }
}

