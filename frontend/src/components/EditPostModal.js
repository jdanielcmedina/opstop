import { postsAPI, mediaAPI } from '../utils/api.js';
import { getUser } from '../utils/auth.js';
import { CATEGORIES } from '../config.js';

export class EditPostModal {
  static render() {
    return `
      <div class="modal-overlay hidden" id="edit-post-modal">
        <div class="modal" style="max-width: 600px;">
          <div class="modal-header">
            <h2 class="modal-title">Editar Publicação</h2>
            <button class="modal-close" id="edit-post-modal-close">&times;</button>
          </div>
          <form id="edit-post-form">
            <div class="form-group">
              <label class="form-label">Categoria</label>
              <select class="input" id="edit-post-category" required>
                ${Object.entries(CATEGORIES).filter(([key]) => key !== 'all').map(([key, cat]) => `
                  <option value="${key}">${cat.label}</option>
                `).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Descrição</label>
              <textarea class="form-textarea" id="edit-post-description" required 
                        placeholder="Descreve a situação..." rows="4"></textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Fotos/Vídeos</label>
              <input type="file" class="input" id="edit-post-media" multiple accept="image/*,video/*">
              <small style="color: var(--text-secondary); font-size: 0.75rem; display: block; margin-top: 0.25rem;">
                Adiciona novas fotos/vídeos ou mantém os existentes
              </small>
              <div id="edit-post-media-preview" style="margin-top: 0.5rem; display: flex; gap: 0.5rem; flex-wrap: wrap;"></div>
              <div id="edit-post-existing-media" style="margin-top: 0.5rem; display: flex; gap: 0.5rem; flex-wrap: wrap;"></div>
            </div>
            <div class="form-group">
              <button type="submit" class="btn btn-primary" style="width: 100%;">Guardar Alterações</button>
            </div>
          </form>
        </div>
      </div>
    `;
  }

  static async loadPost(postId) {
    try {
      const post = await postsAPI.getOne(postId);
      const modal = document.getElementById('edit-post-modal');
      const categorySelect = document.getElementById('edit-post-category');
      const descriptionTextarea = document.getElementById('edit-post-description');
      const existingMediaContainer = document.getElementById('edit-post-existing-media');

      if (categorySelect) categorySelect.value = post.category;
      if (descriptionTextarea) descriptionTextarea.value = post.description;

      // Show existing media
      if (existingMediaContainer && post.mediaUrls && post.mediaUrls.length > 0) {
        existingMediaContainer.innerHTML = post.mediaUrls.map((fileId, index) => {
          const url = mediaAPI.getUrl(fileId);
          return `
            <div style="position: relative; display: inline-block;" data-file-id="${fileId}">
              <img src="${url}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 4px;" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
              <div style="width: 100px; height: 100px; background: var(--bg-secondary); border-radius: 4px; display: none; align-items: center; justify-content: center; font-size: 0.75rem; color: var(--text-secondary);">Vídeo</div>
              <button type="button" class="remove-media-btn" data-file-id="${fileId}" style="position: absolute; top: -8px; right: -8px; width: 24px; height: 24px; border-radius: 50%; background: var(--danger); color: white; border: none; cursor: pointer; font-size: 14px; display: flex; align-items: center; justify-content: center;">×</button>
            </div>
          `;
        }).join('');

        // Handle remove buttons
        existingMediaContainer.querySelectorAll('.remove-media-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const fileId = btn.dataset.fileId;
            const mediaItem = btn.closest('[data-file-id]');
            if (mediaItem) {
              mediaItem.remove();
            }
          });
        });
      }

      if (modal) {
        modal.dataset.postId = postId;
        modal.dataset.existingMedia = JSON.stringify(post.mediaUrls || []);
      }
    } catch (error) {
      console.error('Error loading post:', error);
      alert('Erro ao carregar publicação: ' + (error.error || error.message));
    }
  }

  static init() {
    const modal = document.getElementById('edit-post-modal');
    const closeBtn = document.getElementById('edit-post-modal-close');
    const form = document.getElementById('edit-post-form');
    const mediaInput = document.getElementById('edit-post-media');
    const mediaPreview = document.getElementById('edit-post-media-preview');
    let selectedFiles = [];

    // Open modal event
    document.addEventListener('post:edit', async (e) => {
      const postId = e.detail.postId;
      if (postId && modal) {
        modal.classList.remove('hidden');
        await this.loadPost(postId);
      }
    });

    // Close modal
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        if (modal) modal.classList.add('hidden');
        if (form) form.reset();
        selectedFiles = [];
        if (mediaPreview) mediaPreview.innerHTML = '';
      });
    }

    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          modal.classList.add('hidden');
          if (form) form.reset();
          selectedFiles = [];
          if (mediaPreview) mediaPreview.innerHTML = '';
        }
      });
    }

    // Media preview
    if (mediaInput && mediaPreview) {
      mediaInput.addEventListener('change', (e) => {
        selectedFiles = Array.from(e.target.files);
        mediaPreview.innerHTML = selectedFiles.map((file, i) => `
          <div style="position: relative; display: inline-block;">
            ${file.type.startsWith('image/') ? `
              <img src="${URL.createObjectURL(file)}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 4px;">
            ` : `
              <video src="${URL.createObjectURL(file)}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 4px;" muted></video>
            `}
            <button type="button" onclick="this.parentElement.remove(); const input = document.getElementById('edit-post-media'); const dt = new DataTransfer(); Array.from(input.files).filter((f, idx) => idx !== ${i}).forEach(f => dt.items.add(f)); input.files = dt.files;" style="position: absolute; top: -8px; right: -8px; width: 24px; height: 24px; border-radius: 50%; background: var(--danger); color: white; border: none; cursor: pointer; font-size: 14px;">×</button>
          </div>
        `).join('');
      });
    }

    // Form submit
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const postId = modal?.dataset.postId;
        if (!postId) return;

        const category = document.getElementById('edit-post-category')?.value;
        const description = document.getElementById('edit-post-description')?.value;
        const existingMediaContainer = document.getElementById('edit-post-existing-media');
        
        // Get existing media that wasn't removed
        const existingMedia = [];
        if (existingMediaContainer) {
          existingMediaContainer.querySelectorAll('[data-file-id]').forEach(item => {
            existingMedia.push(item.dataset.fileId);
          });
        }

        // Upload new media files
        const newMediaUrls = [];
        if (selectedFiles.length > 0) {
          for (const file of selectedFiles) {
            try {
              const result = await mediaAPI.upload(file);
              newMediaUrls.push(result.fileId);
            } catch (error) {
              console.error('Error uploading media:', error);
            }
          }
        }

        // Combine existing and new media
        const allMediaUrls = [...existingMedia, ...newMediaUrls];

        try {
          await postsAPI.update(postId, {
            category,
            description,
            mediaUrls: allMediaUrls
          });

          modal.classList.add('hidden');
          form.reset();
          selectedFiles = [];
          if (mediaPreview) mediaPreview.innerHTML = '';
          if (existingMediaContainer) existingMediaContainer.innerHTML = '';

          // Reload post card
          const postCard = document.querySelector(`[data-post-id="${postId}"]`);
          if (postCard) {
            const updatedPost = await postsAPI.getOne(postId);
            const PostCard = (await import('./PostCard.js')).PostCard;
            const newContent = PostCard.render(updatedPost);
            postCard.outerHTML = newContent;
            PostCard.init(postId);
          }

          // Reload feed
          document.dispatchEvent(new CustomEvent('category:select', { 
            detail: { category: 'all' } 
          }));
        } catch (error) {
          alert('Erro ao atualizar publicação: ' + (error.error || error.message));
        }
      });
    }
  }
}

