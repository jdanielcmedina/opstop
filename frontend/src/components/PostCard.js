import { getUser, isAuthenticated } from '../utils/auth.js';
import { commentsAPI, reportsAPI, mediaAPI, postsAPI, adminAPI } from '../utils/api.js';
import { CATEGORIES, LEVELS } from '../config.js';
import { Reactions } from './Reactions.js';
import { Icons } from '../utils/icons.js';
import { showConfirmModal } from '../utils/confirmModal.js';

export class PostCard {
  static render(post) {
    const user = getUser();
    const isAuth = isAuthenticated();
    
    // Store comments in data attribute for quick access
    const commentsJson = post.comments ? JSON.stringify(post.comments) : '[]';
    const isAuthor = isAuth && user?.id === post.userId;
    const category = CATEGORIES[post.category] || CATEGORIES.other;
    const mediaUrls = post.mediaUrls || [];
    
    // For non-authenticated users: truncate description
    const description = isAuth 
      ? this.escapeHtml(post.description)
      : this.truncateText(this.escapeHtml(post.description), 150);

    return `
      <article class="post-card" data-post-id="${post.id}" data-comments='${commentsJson}'>
        
        <div class="post-header" style="display: flex; align-items: center; justify-content: space-between; gap: 0.75rem;">
          <a href="#" data-action="open-profile" data-user-id="${post.userId}" style="text-decoration: none; display: flex; align-items: center; gap: 0.75rem; cursor: pointer; flex: 1; min-width: 0;">
            ${post.profiles?.avatarUrl ? `
              <img src="${post.profiles.avatarUrl}" 
                   alt="${post.profiles?.username || 'User'}" 
                   class="post-avatar"
                   style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover; border: 2px solid var(--border);"
                   onerror="this.onerror=null; this.style.display='none'; this.nextElementSibling.style.display='flex';">
              <div style="width: 40px; height: 40px; border-radius: 50%; background: var(--primary); color: white; display: none; align-items: center; justify-content: center; font-weight: 700; font-size: 1rem; border: 2px solid var(--border);">
                ${(post.profiles?.username || 'U').charAt(0).toUpperCase()}
              </div>
            ` : `
              <div style="width: 40px; height: 40px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 1rem; border: 2px solid var(--border);">
                ${(post.profiles?.username || 'U').charAt(0).toUpperCase()}
              </div>
            `}
            <div class="post-author-info">
              <div style="display: flex; align-items: center; gap: 0.5rem;">
                <span class="post-author">${post.profiles?.username || 'Anónimo'}</span>
                ${post.profiles?.level ? (() => {
                  const levelInfo = LEVELS.find(l => l.name === post.profiles.level) || LEVELS[0];
                  return `<span style="font-size: 0.75rem; padding: 0.125rem 0.5rem; background: ${levelInfo.color}20; color: ${levelInfo.color}; border-radius: 12px; font-weight: 600;">${post.profiles.level}</span>`;
                })() : ''}
              </div>
              <div class="post-time">
                ${this.formatTime(post.createdAt || post.$createdAt)}
                ${post.isEdited ? ' <span style="color: var(--text-secondary); font-size: 0.7rem;">(editado)</span>' : ''}
              </div>
            </div>
          </a>
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-left: auto;">
            <div class="post-category">
              <span class="badge" style="background: ${category.color}; color: white;">${category.label}</span>
            </div>
            ${isAuth && !isAuthor ? `
              <button 
                class="post-report-btn" 
                data-action="report" 
                data-post-id="${post.id}"
                title="Reportar publicação"
                style="
                  width: 32px;
                  height: 32px;
                  border: none;
                  background: transparent;
                  cursor: pointer;
                  color: var(--text-secondary);
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  border-radius: 50%;
                  transition: all 0.2s ease;
                  flex-shrink: 0;
                "
                onmouseover="this.style.background='var(--bg-secondary)'; this.style.color='var(--danger)'"
                onmouseout="this.style.background='transparent'; this.style.color='var(--text-secondary)'"
              >
                ${Icons.flag}
              </button>
            ` : ''}
          </div>
        </div>
        
        <div class="post-content">
          ${description}
          ${!isAuth && post.description.length > 150 ? `
            <span class="text-muted" style="color: var(--text-secondary); font-size: 0.875rem;">
              ... <a href="#" data-action="description-auth" data-post-id="${post.id}" style="color: var(--text-secondary); text-decoration: none; cursor: pointer; border-bottom: 1px dotted var(--text-tertiary);">ver mais</a>
            </span>
          ` : ''}
        </div>
        
        ${mediaUrls.length > 0 ? `
          ${isAuth ? `
            <div class="post-media" data-post-id="${post.id}">
              ${mediaUrls.map((fileId, index) => {
                const url = mediaAPI.getUrl(fileId);
                return `<div class="media-item" data-file-id="${fileId}" data-index="${index}" style="position: relative;">
                  <div class="media-placeholder" style="width: 100%; aspect-ratio: 16/9; background: var(--bg-secondary); border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center;">
                    <div class="spinner" style="width: 32px; height: 32px;"></div>
                  </div>
                </div>`;
              }).join('')}
            </div>
          ` : `
            <div class="post-media-locked">
              <div class="media-locked-overlay">
                <div class="media-locked-content">
                  <div class="media-locked-icon">🔒</div>
                  <strong>Regista-te para ver imagens</strong>
                  <p>Vê todas as fotos e vídeos desta publicação</p>
                  <button class="btn btn-primary" data-action="media-auth" data-post-id="${post.id}">
                    Criar Conta Grátis
                  </button>
                </div>
              </div>
              <div class="media-locked-placeholder"></div>
            </div>
          `}
        ` : ''}
        
        ${isAuth ? `
          <div class="post-reactions" id="post-reactions-${post.id}">
            ${Reactions.render('post', post.id, post.reactions)}
          </div>
        ` : ''}
        
        <div class="post-actions">
          <button class="post-action" data-action="comment" data-post-id="${post.id}">
            Comentar
          </button>
          <button class="post-action" data-action="share" data-post-id="${post.id}">
            Partilhar
          </button>
          ${isAuth ? (
            isAuthor ? `
              <button class="post-action" data-action="edit" data-post-id="${post.id}">
                Editar
              </button>
              <button class="post-action" data-action="delete" data-post-id="${post.id}">
                Eliminar
              </button>
            ` : (user?.role === 'moderator' || user?.role === 'admin') ? `
              <button class="post-action" data-action="remove" data-post-id="${post.id}" style="color: var(--danger);">
                Remover
              </button>
            ` : ''
          ) : `
            <button class="post-action" data-action="login" data-post-id="${post.id}">
              Entrar
            </button>
          `}
        </div>
        
        <div class="comments-summary" id="comments-summary-${post.id}" style="padding: 0.5rem 0; border-top: 1px solid var(--border); margin-top: 0.5rem;">
          <button class="btn-link" data-action="toggle-comments" data-post-id="${post.id}" style="font-size: 0.875rem; color: var(--text-secondary); background: none; border: none; cursor: pointer; padding: 0; font-weight: 500;">
            <span id="comments-count-${post.id}">Carregar comentários...</span>
          </button>
        </div>
        
        ${isAuth ? `
          <div class="comments-section hidden" id="comments-${post.id}">
            <div class="comments-list" id="comments-list-${post.id}">
              <!-- Comments will be loaded here -->
            </div>
            <div class="comment-form-container" id="comment-form-${post.id}">
              <!-- Comment form will be rendered here -->
            </div>
          </div>
        ` : `
          <div class="comments-preview" style="padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm); margin-top: 0.5rem;">
            <p style="color: var(--text-secondary); font-size: 0.875rem; margin: 0; text-align: center;">
              <a href="#" data-action="comments-auth" data-post-id="${post.id}" style="color: var(--text-secondary); text-decoration: none; border-bottom: 1px dotted var(--text-tertiary);">Regista-te</a> para ver e comentar
            </p>
          </div>
        `}
      </article>
    `;
  }
  
  static truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength).trim() + '...';
  }

  static init(postId) {
    // Initialize reactions for post (reactions already included in post data)
    if (isAuthenticated()) {
      // Reactions are already rendered with post data, just setup handlers
      Reactions.setupHandlers('post', postId);
    }
    
    // Load comment count
    this.loadCommentCount(postId);
    
    // Comment button
    const commentBtn = document.querySelector(`[data-action="comment"][data-post-id="${postId}"]`);
    if (commentBtn) {
      commentBtn.addEventListener('click', () => {
        this.toggleComments(postId);
      });
    }
    
    // Toggle comments button
    const toggleCommentsBtn = document.querySelector(`[data-action="toggle-comments"][data-post-id="${postId}"]`);
    if (toggleCommentsBtn) {
      toggleCommentsBtn.addEventListener('click', () => {
        this.toggleComments(postId);
      });
    }

    // Report button (flag icon in header)
    const reportBtn = document.querySelector(`[data-action="report"][data-post-id="${postId}"]`);
    if (reportBtn) {
      reportBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        document.dispatchEvent(new CustomEvent('modal:open', { 
          detail: { 
            modal: 'report',
            reportType: 'post',
            reportedItemId: postId
          } 
        }));
      });
    }
    
    // Login button (for non-auth users)
    const loginBtn = document.querySelector(`[data-action="login"][data-post-id="${postId}"]`);
    if (loginBtn) {
      loginBtn.addEventListener('click', (e) => {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'auth' } }));
      });
    }

    // Share button
    const shareBtn = document.querySelector(`[data-action="share"][data-post-id="${postId}"]`);
    if (shareBtn) {
      shareBtn.addEventListener('click', () => {
        this.sharePost(postId);
      });
    }

    // Edit button
    const editBtn = document.querySelector(`[data-action="edit"][data-post-id="${postId}"]`);
    if (editBtn) {
      editBtn.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('post:edit', { detail: { postId } }));
      });
    }

    // Delete button
    const deleteBtn = document.querySelector(`[data-action="delete"][data-post-id="${postId}"]`);
    if (deleteBtn) {
      deleteBtn.addEventListener('click', async () => {
        const confirmed = await showConfirmModal({
          title: 'Eliminar Publicação',
          message: 'Tens a certeza que queres eliminar esta publicação? Esta ação não pode ser desfeita.',
          confirmText: 'Eliminar',
          cancelText: 'Cancelar',
          danger: true
        });
        if (confirmed) {
          this.deletePost(postId);
        }
      });
    }

    // Remove button (admin/moderator)
    const removeBtn = document.querySelector(`[data-action="remove"][data-post-id="${postId}"]`);
    if (removeBtn) {
      removeBtn.addEventListener('click', async () => {
        const reason = prompt('Motivo da remoção (opcional):');
        if (reason === null) return;
        
        try {
          await adminAPI.removePost(postId, reason || '');
          alert('Publicação removida com sucesso!');
          // Reload feed
          window.location.reload();
        } catch (error) {
          alert('Erro ao remover publicação: ' + (error.error || error.message));
        }
      });
    }
    
    // Auth prompt buttons (subtle links)
    const mediaAuthBtn = document.querySelector(`[data-action="media-auth"][data-post-id="${postId}"]`);
    if (mediaAuthBtn) {
      mediaAuthBtn.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'auth' } }));
      });
    }
    
    const commentsAuthBtn = document.querySelector(`[data-action="comments-auth"][data-post-id="${postId}"]`);
    if (commentsAuthBtn) {
      commentsAuthBtn.addEventListener('click', (e) => {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'auth' } }));
      });
    }
    
    const descriptionAuthLink = document.querySelector(`[data-action="description-auth"][data-post-id="${postId}"]`);
    if (descriptionAuthLink) {
      descriptionAuthLink.addEventListener('click', (e) => {
        e.preventDefault();
        document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'auth' } }));
      });
    }

    // Load and render media with protection
    this.loadMedia(postId);

    // Profile link
    const profileLink = document.querySelector(`[data-action="open-profile"][data-user-id]`);
    if (profileLink) {
      profileLink.addEventListener('click', (e) => {
        e.preventDefault();
        const userId = profileLink.dataset.userId;
        if (userId) {
          document.dispatchEvent(new CustomEvent('profile:open', { detail: { userId } }));
        }
      });
    }
  }

  static async loadMedia(postId) {
    const postCard = document.querySelector(`[data-post-id="${postId}"]`);
    if (!postCard) return;

    const mediaContainer = postCard.querySelector('.post-media');
    if (!mediaContainer) return;

    const mediaItems = mediaContainer.querySelectorAll('.media-item');
    const isAuth = isAuthenticated();

    for (const item of mediaItems) {
      const fileId = item.dataset.fileId;
      if (!fileId) continue;

      try {
        // Try to find file in any bucket and get URL
        let url = null;
        let fileInfo = null;
        
        try {
          // Use findFileUrl to locate file in any bucket
          url = await mediaAPI.findFileUrl(fileId);
          // Try to get file info (will use same bucket logic)
          try {
            fileInfo = await mediaAPI.getInfo(fileId);
          } catch (e) {
            // File exists but can't get info, continue with URL
          }
        } catch (error) {
          console.warn('Could not find file in any bucket, using fallback URL:', error);
          // Fallback: try legacy bucket URL
          url = mediaAPI.getUrl(fileId);
        }
        const mimetype = fileInfo?.mimetype || '';
        const isVideo = mimetype.startsWith('video/') || /\.(mp4|mov|avi|webm)$/i.test(url);

        if (isVideo) {
          // Render video with protection
          const videoId = `video-${postId}-${fileId}`;
          item.innerHTML = `
            <video 
              id="${videoId}"
              src="${url}" 
              controls 
              ${!isAuth ? 'data-limit="10"' : ''}
              style="width: 100%; max-height: 500px; border-radius: var(--radius-sm);"
              oncontextmenu="return false;"
              onselectstart="return false;"
              ondragstart="return false;"
              controlsList="nodownload noplaybackrate"
              disablePictureInPicture
            ></video>
          `;

          const video = document.getElementById(videoId);
          if (video) {
            // Limit to 10 seconds for non-authenticated users
            if (!isAuth) {
              video.addEventListener('loadedmetadata', () => {
                video.addEventListener('timeupdate', () => {
                  if (video.currentTime >= 10) {
                    video.pause();
                    video.currentTime = 0;
                    const overlay = document.createElement('div');
                    overlay.style.cssText = `
                      position: absolute;
                      top: 0;
                      left: 0;
                      right: 0;
                      bottom: 0;
                      background: rgba(0,0,0,0.8);
                      display: flex;
                      align-items: center;
                      justify-content: center;
                      flex-direction: column;
                      gap: 1rem;
                      border-radius: var(--radius-sm);
                      z-index: 10;
                    `;
                    overlay.innerHTML = `
                      <div style="color: white; font-size: 1.25rem; font-weight: 600;">Limite de 10 segundos</div>
                      <p style="color: rgba(255,255,255,0.8); text-align: center; max-width: 300px;">
                        Regista-te para ver vídeos completos
                      </p>
                      <button class="btn btn-primary" onclick="document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'auth' } }))">
                        Criar Conta Grátis
                      </button>
                    `;
                    item.style.position = 'relative';
                    item.appendChild(overlay);
                  }
                });
              });
            }

            // Prevent right-click, drag, and copy
            video.addEventListener('contextmenu', (e) => e.preventDefault());
            video.addEventListener('dragstart', (e) => e.preventDefault());
            video.addEventListener('selectstart', (e) => e.preventDefault());
            
            // Disable keyboard shortcuts
            video.addEventListener('keydown', (e) => {
              if (e.key === 's' || (e.ctrlKey && e.key === 's')) {
                e.preventDefault();
              }
            });
          }
        } else {
          // Render image with protection and click handler
          const index = parseInt(item.dataset.index || '0');
          item.innerHTML = `
            <img 
              src="${url}" 
              alt="Media" 
              loading="lazy"
              style="width: 100%; max-height: 600px; object-fit: cover; display: block; cursor: pointer;"
              oncontextmenu="return false;"
              onselectstart="return false;"
              ondragstart="return false;"
              data-media-index="${index}"
              data-post-id="${postId}"
            >
          `;

          const img = item.querySelector('img');
          if (img) {
            // Prevent right-click, drag, and copy
            img.addEventListener('contextmenu', (e) => e.preventDefault());
            img.addEventListener('dragstart', (e) => e.preventDefault());
            img.addEventListener('selectstart', (e) => e.preventDefault());
            
            // Disable image saving via keyboard
            img.addEventListener('keydown', (e) => {
              if (e.key === 's' || (e.ctrlKey && e.key === 's')) {
                e.preventDefault();
              }
            });

            // Open carousel on click
            img.style.cursor = 'pointer';
            img.addEventListener('click', () => {
              this.openMediaCarousel(postId, index);
            });
          }
        }
      } catch (error) {
        console.error('Error loading media:', error);
        item.innerHTML = `
          <div style="padding: 2rem; text-align: center; color: var(--text-secondary);">
            Erro ao carregar media
          </div>
        `;
      }
    }
  }

  static async loadCommentCount(postId) {
    try {
      const comments = await commentsAPI.getByPost(postId);
      const totalComments = this.countAllComments(comments);
      const countEl = document.getElementById(`comments-count-${postId}`);
      if (countEl) {
        if (totalComments === 0) {
          countEl.textContent = 'Sem comentários';
        } else if (totalComments === 1) {
          countEl.textContent = '1 comentário';
        } else {
          countEl.textContent = `${totalComments} comentários`;
        }
      }
    } catch (error) {
      const countEl = document.getElementById(`comments-count-${postId}`);
      if (countEl) {
        countEl.textContent = 'Ver comentários';
      }
    }
  }

  static countAllComments(comments) {
    let count = 0;
    const traverse = (comment) => {
      count++;
      if (comment.replies && comment.replies.length > 0) {
        comment.replies.forEach(reply => traverse(reply));
      }
    };
    comments.forEach(comment => traverse(comment));
    return count;
  }

  static async toggleComments(postId) {
    if (!isAuthenticated()) {
      document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'auth' } }));
      return;
    }

    const section = document.getElementById(`comments-${postId}`);
    if (!section) return;

    if (section.classList.contains('hidden')) {
      section.classList.remove('hidden');
    } else {
      section.classList.add('hidden');
      return;
    }

    const commentsList = document.getElementById(`comments-list-${postId}`);
    const commentForm = document.getElementById(`comment-form-${postId}`);
    
    if (!commentsList || !commentForm) return;

    // Load comments
    if (section.dataset.loaded !== 'true') {
      try {
        commentsList.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
        const comments = await commentsAPI.getByPost(postId);
        
      if (comments.length === 0) {
        commentsList.innerHTML = '<div class="text-center" style="padding: 1rem; color: var(--text-secondary); font-size: 0.875rem;">Sem comentários ainda.</div>';
      } else {
        // Comments come from backend already organized in tree structure
        commentsList.innerHTML = comments.map(comment => this.renderCommentTree(comment, 0)).join('');
        
        // Initialize reactions and reply handlers
        const allComments = this.flattenCommentTree(comments);
        allComments.forEach(comment => {
          if (isAuthenticated()) {
            // Reactions are already rendered with comment data, just setup handlers
            Reactions.setupHandlers('comment', comment.id || comment.$id);
          }
        });
        this.initReplyHandlers(postId);
      }
      
      // Update comment count
      await this.loadCommentCount(postId);
      
      section.dataset.loaded = 'true';
      } catch (error) {
        commentsList.innerHTML = '<div class="text-center" style="padding: 1rem; color: var(--text-secondary); font-size: 0.875rem;">Não foi possível carregar os comentários.</div>';
      }
    }

    // Render comment form
    this.renderCommentForm(postId, commentForm);
  }

  static renderCommentForm(postId, container) {
    const user = getUser();
    const isPremium = user?.subscriptionPlan === 'premium';
    
    // Check user's comment count for this post (free users limited to 2)
    const userCommentsKey = `user_comments_${postId}`;
    const userComments = JSON.parse(localStorage.getItem(userCommentsKey) || '[]');
    const userCommentCount = userComments.filter(c => c.userId === user?.id).length;
    const canComment = isPremium || userCommentCount < 2;

    container.innerHTML = `
      <form class="comment-form" id="comment-form-submit-${postId}">
        <div class="form-group" style="margin-bottom: 0.5rem;">
          <textarea 
            class="input" 
            id="comment-content-${postId}" 
            placeholder="${canComment ? 'Escreve um comentário... (usa @ para mencionar)' : 'Limite de comentários atingido (2 para conta gratuita)'}"
            rows="2"
            ${!canComment ? 'disabled' : ''}
            required
            data-mention-input="true"
          ></textarea>
        </div>
        ${canComment ? `
          <div class="form-group" style="margin-bottom: 0.5rem;">
            <input type="file" id="comment-media-${postId}" multiple accept="image/*,video/*" style="display: none;">
            <button type="button" id="comment-media-btn-${postId}" class="btn btn-secondary" style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.875rem;">
              <span style="display: inline-flex; align-items: center; width: 16px; height: 16px;">${Icons.paperclip}</span>
              Anexar Fotos/Vídeos
            </button>
            <div id="comment-media-preview-${postId}" style="margin-top: 0.5rem; display: flex; gap: 0.5rem; flex-wrap: wrap;"></div>
          </div>
        ` : ''}
        ${!canComment ? `
          <div style="padding: 0.75rem; background: var(--warning-bg); border-radius: var(--radius-sm); margin-bottom: 0.5rem; font-size: 0.875rem; color: var(--warning);">
            <strong>Limite atingido!</strong> Contas gratuitas podem comentar até 2 vezes por publicação. 
            <a href="/subscription" style="color: var(--primary); text-decoration: underline;">Subscreve Premium</a> para comentar sem limites.
          </div>
        ` : ''}
        <div style="display: flex; justify-content: space-between; align-items: center;">
          ${!isPremium ? `
            <span style="font-size: 0.75rem; color: var(--text-secondary);">
              Comentários: ${userCommentCount}/2
            </span>
          ` : '<span></span>'}
          <button type="submit" class="btn btn-primary btn-sm" ${!canComment ? 'disabled' : ''}>
            Comentar
          </button>
        </div>
      </form>
    `;

    // Handle media preview
    if (canComment) {
      const mediaInput = document.getElementById(`comment-media-${postId}`);
      const mediaBtn = document.getElementById(`comment-media-btn-${postId}`);
      const mediaPreview = document.getElementById(`comment-media-preview-${postId}`);
      
      if (mediaBtn && mediaInput) {
        mediaBtn.addEventListener('click', () => {
          mediaInput.click();
        });
      }
      
      if (mediaInput && mediaPreview) {
        mediaInput.addEventListener('change', (e) => {
          const files = Array.from(e.target.files);
          mediaPreview.innerHTML = files.map((file, i) => `
            <div style="position: relative; display: inline-block;">
              ${file.type.startsWith('image/') ? `
                <img src="${URL.createObjectURL(file)}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 4px;">
              ` : `
                <video src="${URL.createObjectURL(file)}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 4px;" muted></video>
              `}
              <button type="button" onclick="this.parentElement.remove(); const input = document.getElementById('comment-media-${postId}'); const dt = new DataTransfer(); Array.from(input.files).filter((f, idx) => idx !== ${i}).forEach(f => dt.items.add(f)); input.files = dt.files;" style="position: absolute; top: -8px; right: -8px; width: 20px; height: 20px; border-radius: 50%; background: var(--danger); color: white; border: none; cursor: pointer; font-size: 12px;">×</button>
            </div>
          `).join('');
        });
      }
    }

    // Setup mention functionality
    this.setupMentionInput(postId);

    // Handle form submission
    const form = document.getElementById(`comment-form-submit-${postId}`);
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.submitComment(postId);
      });
    }
  }

  static async setupMentionInput(postId, textareaElement = null) {
    const textarea = textareaElement || document.getElementById(`comment-content-${postId}`);
    if (!textarea) return;

    // Get usernames from post and comments
    const postCard = document.querySelector(`[data-post-id="${postId}"]`);
    if (!postCard) return;

    const postAuthor = postCard.querySelector('.post-author')?.textContent?.trim();
    const commentsData = postCard.dataset.comments ? JSON.parse(postCard.dataset.comments) : [];
    
    // Extract all usernames
    const usernames = new Set();
    if (postAuthor) usernames.add(postAuthor);
    
    const extractUsernames = (comments) => {
      comments.forEach(comment => {
        if (comment.profiles?.username) {
          usernames.add(comment.profiles.username);
        }
        if (comment.replies) {
          extractUsernames(comment.replies);
        }
      });
    };
    extractUsernames(commentsData);

    const usernameList = Array.from(usernames);

    // Create mention dropdown
    let mentionDropdown = null;
    let currentMentionStart = -1;
    let filteredUsernames = [];

    const createMentionDropdown = () => {
      if (mentionDropdown) mentionDropdown.remove();
      
      mentionDropdown = document.createElement('div');
      mentionDropdown.id = `mention-dropdown-${postId}`;
      mentionDropdown.style.cssText = `
        position: absolute;
        background: var(--bg-primary);
        border: 1px solid var(--border);
        border-radius: var(--radius-sm);
        box-shadow: var(--shadow-lg);
        max-height: 200px;
        overflow-y: auto;
        z-index: 1000;
        display: none;
        min-width: 200px;
      `;
      
      const container = textarea.parentElement;
      if (container) {
        container.style.position = 'relative';
        container.appendChild(mentionDropdown);
      }
    };

    const showMentionDropdown = (filter = '') => {
      if (!mentionDropdown) createMentionDropdown();
      
      filteredUsernames = usernameList.filter(u => 
        u.toLowerCase().includes(filter.toLowerCase())
      ).slice(0, 5);

      if (filteredUsernames.length === 0) {
        mentionDropdown.style.display = 'none';
        return;
      }

      mentionDropdown.innerHTML = filteredUsernames.map((username, index) => `
        <div class="mention-option" data-username="${username}" data-index="${index}" style="
          padding: 0.5rem;
          cursor: pointer;
          border-bottom: 1px solid var(--border);
          transition: background 0.2s;
          ${index === 0 ? 'background: var(--bg-secondary);' : ''}
        " onmouseover="this.style.background='var(--bg-secondary)'" onmouseout="this.style.background='${index === 0 ? 'var(--bg-secondary)' : 'transparent'}'">
          <strong>@${username}</strong>
        </div>
      `).join('');

      // Position dropdown
      const rect = textarea.getBoundingClientRect();
      mentionDropdown.style.top = `${rect.bottom + window.scrollY + 5}px`;
      mentionDropdown.style.left = `${rect.left + window.scrollX}px`;
      mentionDropdown.style.display = 'block';

      // Handle selection
      let selectedIndex = 0;
      const updateSelection = () => {
        mentionDropdown.querySelectorAll('.mention-option').forEach((opt, idx) => {
          opt.style.background = idx === selectedIndex ? 'var(--bg-secondary)' : 'transparent';
        });
      };

      mentionDropdown.querySelectorAll('.mention-option').forEach((opt, idx) => {
        opt.addEventListener('click', () => {
          insertMention(opt.dataset.username);
        });
        opt.addEventListener('mouseenter', () => {
          selectedIndex = idx;
          updateSelection();
        });
      });

      // Keyboard navigation
      const handleKeyDown = (e) => {
        if (mentionDropdown.style.display === 'none') return;
        
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          selectedIndex = Math.min(selectedIndex + 1, filteredUsernames.length - 1);
          updateSelection();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          selectedIndex = Math.max(selectedIndex - 1, 0);
          updateSelection();
        } else if (e.key === 'Enter' || e.key === 'Tab') {
          e.preventDefault();
          if (filteredUsernames[selectedIndex]) {
            insertMention(filteredUsernames[selectedIndex]);
          }
        } else if (e.key === 'Escape') {
          mentionDropdown.style.display = 'none';
        }
      };

      textarea.addEventListener('keydown', handleKeyDown);
      setTimeout(() => {
        textarea.removeEventListener('keydown', handleKeyDown);
      }, 1000);
    };

    const insertMention = (username) => {
      if (currentMentionStart === -1) return;
      
      const before = textarea.value.substring(0, currentMentionStart);
      const after = textarea.value.substring(textarea.selectionStart);
      textarea.value = `${before}@${username} ${after}`;
      
      const newCursorPos = currentMentionStart + username.length + 2;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
      textarea.focus();
      
      mentionDropdown.style.display = 'none';
      currentMentionStart = -1;
    };

    const hideMentionDropdown = () => {
      if (mentionDropdown) {
        mentionDropdown.style.display = 'none';
      }
      currentMentionStart = -1;
    };

    textarea.addEventListener('input', (e) => {
      const value = textarea.value;
      const cursorPos = textarea.selectionStart;
      
      // Find @ symbol before cursor
      const textBeforeCursor = value.substring(0, cursorPos);
      const lastAtIndex = textBeforeCursor.lastIndexOf('@');
      
      if (lastAtIndex !== -1) {
        const textAfterAt = textBeforeCursor.substring(lastAtIndex + 1);
        // Check if there's a space after @ (meaning mention is complete)
        if (!textAfterAt.includes(' ') && !textAfterAt.includes('\n')) {
          currentMentionStart = lastAtIndex;
          const filter = textAfterAt;
          showMentionDropdown(filter);
          return;
        }
      }
      
      hideMentionDropdown();
    });

    // Hide on blur (with delay to allow click)
    textarea.addEventListener('blur', () => {
      setTimeout(hideMentionDropdown, 200);
    });
  }

  static async submitComment(postId) {
    const user = getUser();
    const isPremium = user?.subscriptionPlan === 'premium';
    const contentInput = document.getElementById(`comment-content-${postId}`);
    const content = contentInput?.value.trim();
    const mediaInput = document.getElementById(`comment-media-${postId}`);

    if (!content) return;

    // Check limit for free users
    if (!isPremium) {
      const userCommentsKey = `user_comments_${postId}`;
      const userComments = JSON.parse(localStorage.getItem(userCommentsKey) || '[]');
      const userCommentCount = userComments.filter(c => c.userId === user?.id).length;
      
      if (userCommentCount >= 2) {
        alert('Limite de 2 comentários por publicação atingido para contas gratuitas. Subscreve Premium para comentar sem limites.');
        return;
      }
    }

    try {
      // Upload media files if any
      const mediaUrls = [];
      if (mediaInput && mediaInput.files && mediaInput.files.length > 0) {
        for (const file of Array.from(mediaInput.files)) {
          const result = await mediaAPI.upload(file);
          mediaUrls.push(result.fileId);
        }
      }

      await commentsAPI.create({
        postId,
        content,
        mediaUrls
      });

      // Track comment for free users
      if (!isPremium) {
        const userCommentsKey = `user_comments_${postId}`;
        const userComments = JSON.parse(localStorage.getItem(userCommentsKey) || '[]');
        userComments.push({ userId: user?.id, timestamp: Date.now() });
        localStorage.setItem(userCommentsKey, JSON.stringify(userComments));
      }

      // Clear form
      if (contentInput) contentInput.value = '';

      // Reload comments
      const section = document.getElementById(`comments-${postId}`);
      if (section) {
        section.dataset.loaded = 'false';
        await this.loadCommentCount(postId);
        // If comments section is open, refresh it
        if (!section.classList.contains('hidden')) {
          await this.toggleComments(postId);
          await this.toggleComments(postId); // Toggle to refresh
        }
      } else {
        await this.loadCommentCount(postId);
      }
    } catch (error) {
      alert('Erro ao criar comentário: ' + (error.error || error.message));
    }
  }

  static renderComment(comment, depth = 0) {
    const isReply = !!comment.parentCommentId;
    const user = getUser();
    const isAuth = isAuthenticated();
    const canReply = isAuth && depth < 2; // Max 3 levels: main comment (0), reply (1), reply to reply (2)
    
    return `
      <div class="comment ${isReply ? 'reply' : ''}" data-comment-id="${comment.id || comment.$id}" data-depth="${depth}" style="padding: ${depth > 0 ? '0.5rem 0' : '0.75rem 0'}; border-bottom: ${depth === 0 ? '1px solid var(--border)' : 'none'};">
        <div style="display: flex; gap: 0.75rem;">
          <a href="#profile?id=${comment.userId}" style="text-decoration: none; flex-shrink: 0;">
            <img src="${comment.profiles?.avatarUrl || '/default-avatar.png'}" 
                 alt="${comment.profiles?.username || 'User'}" 
                 class="comment-avatar"
                 style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;"
                 onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2232%22 height=%2232%22%3E%3Ccircle cx=%2216%22 cy=%2216%22 r=%2216%22 fill=%22%23e5e7eb%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 text-anchor=%22middle%22 dy=%22.3em%22 font-size=%2212%22 fill=%22%236b7280%22%3E${(comment.profiles?.username || 'U').charAt(0).toUpperCase()}%3C/text%3E%3C/svg%3E'">
          </a>
          <div style="flex: 1; min-width: 0;">
            <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.25rem;">
              <a href="#profile?id=${comment.userId}" style="text-decoration: none;">
                <span class="comment-author" style="font-weight: 600; color: var(--text-primary); font-size: 0.875rem;">${comment.profiles?.username || 'Anónimo'}</span>
              </a>
              ${comment.profiles?.level ? (() => {
                const levelInfo = LEVELS.find(l => l.name === comment.profiles.level) || LEVELS[0];
                return `<span style="font-size: 0.65rem; padding: 0.125rem 0.375rem; background: ${levelInfo.color}20; color: ${levelInfo.color}; border-radius: 10px; font-weight: 600;">${comment.profiles.level}</span>`;
              })() : ''}
              <span class="comment-time" style="font-size: 0.75rem; color: var(--text-secondary);">${this.formatTime(comment.createdAt)}</span>
            </div>
            <div class="comment-content" style="font-size: 0.875rem; color: var(--text-primary); line-height: 1.5; margin-bottom: 0.5rem; word-wrap: break-word;">${this.escapeHtml(comment.content)}</div>
            ${comment.mediaUrls && comment.mediaUrls.length > 0 ? `
              <div class="comment-media" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(100px, 1fr)); gap: 0.5rem; margin-bottom: 0.5rem;">
                ${comment.mediaUrls.map(fileId => {
                  const url = mediaAPI.getUrl(fileId);
                  return `<div class="comment-media-item" data-file-id="${fileId}" style="position: relative;">
                    <div class="media-placeholder" style="width: 100%; aspect-ratio: 16/9; background: var(--bg-secondary); border-radius: var(--radius-sm); display: flex; align-items: center; justify-content: center;">
                      <div class="spinner" style="width: 24px; height: 24px;"></div>
                    </div>
                  </div>`;
                }).join('')}
              </div>
            ` : ''}
            ${isAuth ? `
              <div class="comment-reactions" id="comment-reactions-${comment.id || comment.$id}" style="margin-bottom: 0.5rem;">
                ${Reactions.render('comment', comment.id || comment.$id)}
              </div>
            ` : ''}
            <div class="comment-actions" style="display: flex; gap: 1rem; margin-top: 0.25rem;">
              ${canReply ? `
                <button class="btn-link" data-action="reply-comment" data-comment-id="${comment.id || comment.$id}" style="font-size: 0.875rem; color: var(--text-secondary); background: none; border: none; cursor: pointer; padding: 0; font-weight: 500;">
                  Responder
                </button>
              ` : ''}
              ${isAuth && (user?.role === 'moderator' || user?.role === 'admin') ? `
                <button 
                  class="btn-link" 
                  data-action="remove-comment" 
                  data-comment-id="${comment.id || comment.$id}"
                  title="Remover comentário"
                  style="font-size: 0.875rem; color: var(--danger); background: none; border: none; cursor: pointer; padding: 0; font-weight: 500;"
                >
                  Remover
                </button>
              ` : ''}
              ${isAuth && comment.userId !== user?.id && user?.role !== 'moderator' && user?.role !== 'admin' ? `
                <button 
                  class="btn-link" 
                  data-action="report-comment" 
                  data-comment-id="${comment.id || comment.$id}"
                  title="Reportar comentário"
                  style="font-size: 0.875rem; color: var(--text-secondary); background: none; border: none; cursor: pointer; padding: 0; font-weight: 500; display: flex; align-items: center; gap: 0.25rem;"
                >
                  <span style="font-size: 0.75rem;">${Icons.flag}</span>
                  Reportar
                </button>
              ` : ''}
            </div>
            ${canReply ? `
              <div class="comment-reply-form hidden" id="reply-form-${comment.id || comment.$id}" style="margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--border);">
                <form class="reply-form" id="reply-form-submit-${comment.id || comment.$id}">
                  <textarea class="input" id="reply-content-${comment.id || comment.$id}" placeholder="Escreve uma resposta... (usa @ para mencionar)" rows="2" required style="margin-bottom: 0.5rem; font-size: 0.875rem;" data-mention-input="true"></textarea>
                  <div class="form-group" style="margin-bottom: 0.5rem;">
                    <input type="file" id="reply-media-${comment.id || comment.$id}" multiple accept="image/*,video/*" style="display: none;">
                    <button type="button" id="reply-media-btn-${comment.id || comment.$id}" class="btn btn-secondary" style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.75rem;">
                      <span style="display: inline-flex; align-items: center; width: 14px; height: 14px;">${Icons.paperclip}</span>
                      Anexar
                    </button>
                    <div id="reply-media-preview-${comment.id || comment.$id}" style="margin-top: 0.5rem; display: flex; gap: 0.5rem; flex-wrap: wrap;"></div>
                  </div>
                  <div style="display: flex; gap: 0.5rem; justify-content: flex-end;">
                    <button type="button" class="btn btn-ghost btn-sm" data-action="cancel-reply" data-comment-id="${comment.id || comment.$id}">Cancelar</button>
                    <button type="submit" class="btn btn-primary btn-sm">Responder</button>
                  </div>
                </form>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }


  static async deletePost(postId) {
    try {
      await postsAPI.delete(postId);
      document.querySelector(`[data-post-id="${postId}"]`)?.remove();
    } catch (error) {
      alert('Erro ao eliminar publicação.');
    }
  }

  static openMediaCarousel(postId, startIndex = 0) {
    const postCard = document.querySelector(`[data-post-id="${postId}"]`);
    if (!postCard) return;

    const mediaItems = postCard.querySelectorAll('.media-item');
    if (mediaItems.length === 0) return;

    // Get all media URLs
    const mediaData = [];
    mediaItems.forEach((item, index) => {
      const img = item.querySelector('img');
      const video = item.querySelector('video');
      if (img) {
        mediaData.push({
          type: 'image',
          url: img.src,
          index
        });
      } else if (video) {
        mediaData.push({
          type: 'video',
          url: video.src,
          index
        });
      }
    });

    if (mediaData.length === 0) return;

    // Create or get carousel modal
    let carousel = document.getElementById('media-carousel-modal');
    if (!carousel) {
      carousel = document.createElement('div');
      carousel.id = 'media-carousel-modal';
      carousel.className = 'media-carousel-modal';
      document.body.appendChild(carousel);
    }

    // Render carousel
    carousel.innerHTML = `
      <button class="media-carousel-close" id="media-carousel-close">&times;</button>
      <div class="media-carousel-container">
        ${mediaData.map((media, index) => `
          <div class="media-carousel-slide ${index === startIndex ? 'active' : ''}" data-index="${index}">
            ${media.type === 'image' ? `
              <img src="${media.url}" alt="Media ${index + 1}" oncontextmenu="return false;" onselectstart="return false;" ondragstart="return false;">
            ` : `
              <video src="${media.url}" controls oncontextmenu="return false;" onselectstart="return false;" ondragstart="return false;" controlsList="nodownload noplaybackrate" disablePictureInPicture></video>
            `}
          </div>
        `).join('')}
        ${mediaData.length > 1 ? `
          <button class="media-carousel-nav prev" id="media-carousel-prev">‹</button>
          <button class="media-carousel-nav next" id="media-carousel-next">›</button>
          <div class="media-carousel-counter">
            <span id="media-carousel-current">${startIndex + 1}</span> / ${mediaData.length}
          </div>
        ` : ''}
      </div>
    `;

    // Show carousel
    carousel.classList.add('active');

    // Close button
    const closeBtn = document.getElementById('media-carousel-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        carousel.classList.remove('active');
        document.body.style.overflow = '';
      });
    }

    // Close on background click
    carousel.addEventListener('click', (e) => {
      if (e.target === carousel || e.target.classList.contains('media-carousel-container')) {
        carousel.classList.remove('active');
        document.body.style.overflow = '';
      }
    });

    // Navigation
    if (mediaData.length > 1) {
      let currentIndex = startIndex;
      
      const updateSlide = () => {
        document.querySelectorAll('.media-carousel-slide').forEach((slide, index) => {
          slide.classList.toggle('active', index === currentIndex);
        });
        const counter = document.getElementById('media-carousel-current');
        if (counter) {
          counter.textContent = currentIndex + 1;
        }
      };

      const prevBtn = document.getElementById('media-carousel-prev');
      const nextBtn = document.getElementById('media-carousel-next');

      if (prevBtn) {
        prevBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          currentIndex = (currentIndex - 1 + mediaData.length) % mediaData.length;
          updateSlide();
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          currentIndex = (currentIndex + 1) % mediaData.length;
          updateSlide();
        });
      }

      // Keyboard navigation
      const handleKeyPress = (e) => {
        if (!carousel.classList.contains('active')) return;
        
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          currentIndex = (currentIndex - 1 + mediaData.length) % mediaData.length;
          updateSlide();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          currentIndex = (currentIndex + 1) % mediaData.length;
          updateSlide();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          carousel.classList.remove('active');
          document.body.style.overflow = '';
        }
      };

      document.addEventListener('keydown', handleKeyPress);
      
      // Cleanup on close
      const observer = new MutationObserver(() => {
        if (!carousel.classList.contains('active')) {
          document.removeEventListener('keydown', handleKeyPress);
          observer.disconnect();
        }
      });
      observer.observe(carousel, { attributes: true, attributeFilter: ['class'] });
    }

    // Prevent body scroll when carousel is open
    document.body.style.overflow = 'hidden';
  }

  static formatTime(dateString) {
    if (!dateString) return 'Data inválida';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Data inválida';
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Agora';
    if (minutes < 60) return `${minutes}m`;
    if (hours < 24) return `${hours}h`;
    if (days < 7) return `${days}d`;
    return date.toLocaleDateString('pt-PT');
  }

  static escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  static flattenCommentTree(comments) {
    const all = [];
    const traverse = (comment) => {
      all.push(comment);
      if (comment.replies && comment.replies.length > 0) {
        comment.replies.forEach(reply => traverse(reply));
      }
    };
    comments.forEach(comment => traverse(comment));
    return all;
  }

  static renderCommentTree(comment, depth) {
    let html = this.renderComment(comment, depth);
    
    if (comment.replies && comment.replies.length > 0) {
      html += '<div class="comment-replies" style="margin-left: 2.5rem; margin-top: 0.5rem; padding-left: 0.75rem; border-left: 2px solid var(--border);">';
      html += comment.replies.map(reply => this.renderCommentTree(reply, depth + 1)).join('');
      html += '</div>';
    }
    
    return html;
  }

  static initReplyHandlers(postId) {
    // Remove comment handlers (moderators/admins)
    document.querySelectorAll('[data-action="remove-comment"]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const commentId = btn.dataset.commentId;
        const reason = prompt('Justifica a remoção deste comentário (mínimo 10 caracteres):');
        if (!reason || reason.trim().length < 10) {
          if (reason !== null) {
            alert('A justificação deve ter pelo menos 10 caracteres.');
          }
          return;
        }
        
        const confirmed = await showConfirmModal({
          title: 'Remover Comentário',
          message: 'Tens a certeza que queres remover este comentário?',
          confirmText: 'Remover',
          cancelText: 'Cancelar',
          danger: true
        });
        
        if (!confirmed) {
          return;
        }
        
        try {
          await adminAPI.removeComment(commentId, reason.trim());
          alert('Comentário removido com sucesso!');
          // Reload comments
          const postCard = btn.closest('[data-post-id]');
          if (postCard) {
            const postId = postCard.dataset.postId;
            await this.toggleComments(postId);
          }
        } catch (error) {
          alert('Erro ao remover comentário: ' + (error.error || error.message));
        }
      });
    });

    // Report comment handlers
    document.querySelectorAll('[data-action="report-comment"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const commentId = btn.dataset.commentId;
        document.dispatchEvent(new CustomEvent('modal:open', { 
          detail: { 
            modal: 'report',
            reportType: 'comment',
            reportedItemId: commentId
          } 
        }));
      });
    });
    
    // Reply button handlers
    document.querySelectorAll('[data-action="reply-comment"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const commentId = btn.dataset.commentId;
        const replyForm = document.getElementById(`reply-form-${commentId}`);
        const replyTextarea = document.getElementById(`reply-content-${commentId}`);
        if (replyForm) {
          replyForm.classList.remove('hidden');
        }
        // Auto-mention the user being replied to
        if (replyTextarea) {
          const commentEl = document.querySelector(`[data-comment-id="${commentId}"]`);
          if (commentEl) {
            const username = commentEl.querySelector('.comment-author')?.textContent?.trim();
            if (username && !replyTextarea.value.includes(`@${username}`)) {
              replyTextarea.value = `@${username} `;
              replyTextarea.focus();
              replyTextarea.setSelectionRange(replyTextarea.value.length, replyTextarea.value.length);
            }
          }
          // Setup mention functionality for reply textarea
          setTimeout(() => {
            PostCard.setupMentionInput(postId, replyTextarea);
          }, 100);
        }
      });
    });

    // Cancel reply handlers
    document.querySelectorAll('[data-action="cancel-reply"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const commentId = btn.dataset.commentId;
        const replyForm = document.getElementById(`reply-form-${commentId}`);
        const textarea = document.getElementById(`reply-content-${commentId}`);
        if (replyForm) {
          replyForm.classList.add('hidden');
        }
        if (textarea) {
          textarea.value = '';
        }
      });
    });

    // Setup reply media buttons
    document.querySelectorAll('[id^="reply-media-btn-"]').forEach(btn => {
      const commentId = btn.id.replace('reply-media-btn-', '');
      const mediaInput = document.getElementById(`reply-media-${commentId}`);
      const mediaPreview = document.getElementById(`reply-media-preview-${commentId}`);
      
      if (btn && mediaInput) {
        btn.addEventListener('click', () => {
          mediaInput.click();
        });
      }
      
      if (mediaInput && mediaPreview) {
        mediaInput.addEventListener('change', (e) => {
          const files = Array.from(e.target.files);
          mediaPreview.innerHTML = files.map((file, i) => `
            <div style="position: relative; display: inline-block;">
              ${file.type.startsWith('image/') ? `
                <img src="${URL.createObjectURL(file)}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px;">
              ` : `
                <video src="${URL.createObjectURL(file)}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px;" muted></video>
              `}
              <button type="button" onclick="this.parentElement.remove(); const input = document.getElementById('reply-media-${commentId}'); const dt = new DataTransfer(); Array.from(input.files).filter((f, idx) => idx !== ${i}).forEach(f => dt.items.add(f)); input.files = dt.files;" style="position: absolute; top: -8px; right: -8px; width: 18px; height: 18px; border-radius: 50%; background: var(--danger); color: white; border: none; cursor: pointer; font-size: 11px;">×</button>
            </div>
          `).join('');
        });
      }
    });

    // Submit reply handlers
    document.querySelectorAll('.reply-form').forEach(form => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const commentId = form.id.replace('reply-form-submit-', '');
        const content = document.getElementById(`reply-content-${commentId}`)?.value.trim();
        const mediaInput = document.getElementById(`reply-media-${commentId}`);
        
        if (!content) return;

        // Check comment limit for free users
        const user = getUser();
        const isPremium = user?.subscriptionPlan === 'premium';
        
        if (!isPremium) {
          const userCommentsKey = `user_comments_${postId}`;
          const userComments = JSON.parse(localStorage.getItem(userCommentsKey) || '[]');
          const userCommentCount = userComments.filter(c => c.userId === user?.id).length;
          
          if (userCommentCount >= 2) {
            alert('Limite de 2 comentários por publicação atingido para contas gratuitas. Subscreve Premium para comentar sem limites.');
            return;
          }
        }

        try {
          // Find parent comment to get depth
          const parentComment = document.querySelector(`[data-comment-id="${commentId}"]`);
          const parentDepth = parentComment ? parseInt(parentComment.dataset.depth || '0') : 0;
          
          if (parentDepth >= 2) {
            alert('Não podes responder a mais de 2 níveis de profundidade.');
            return;
          }

          // Upload media files if any
          const mediaUrls = [];
          if (mediaInput && mediaInput.files && mediaInput.files.length > 0) {
            for (const file of Array.from(mediaInput.files)) {
              const result = await mediaAPI.upload(file);
              mediaUrls.push(result.fileId);
            }
          }

          await commentsAPI.create({
            postId,
            content,
            parentCommentId: commentId,
            mediaUrls
          });

          // Track comment for free users
          if (!isPremium) {
            const userCommentsKey = `user_comments_${actualPostId}`;
            const userComments = JSON.parse(localStorage.getItem(userCommentsKey) || '[]');
            userComments.push({ userId: user?.id, timestamp: Date.now() });
            localStorage.setItem(userCommentsKey, JSON.stringify(userComments));
          }

          // Reload comments
          const section = document.getElementById(`comments-${actualPostId}`);
          if (section) {
            section.dataset.loaded = 'false';
            await this.toggleComments(actualPostId);
            await this.toggleComments(actualPostId); // Toggle to refresh
          }
        } catch (error) {
          alert('Erro ao criar resposta: ' + (error.error || error.message));
        }
      });
    });
  }

  static async sharePost(postId) {
    try {
      const post = await postsAPI.getOne(postId);
      if (!post) {
        alert('Publicação não encontrada.');
        return;
      }

      const shareUrl = `${window.location.origin}/#feed?post=${postId}`;
      const shareText = post.description.substring(0, 100) + (post.description.length > 100 ? '...' : '');
      
      // Get first image for sharing (or generate screenshot from video)
      let shareImage = null;
      if (post.mediaUrls && post.mediaUrls.length > 0) {
        const firstMedia = post.mediaUrls[0];
        const mediaUrl = mediaAPI.getUrl(firstMedia);
        
        // Check if it's a video - generate screenshot
        try {
          const fileInfo = await mediaAPI.getInfo(firstMedia);
          if (fileInfo?.mimetype?.startsWith('video/')) {
            // For videos, we'll use a placeholder or generate screenshot client-side
            shareImage = await this.generateVideoThumbnail(mediaUrl);
          } else {
            shareImage = mediaUrl;
          }
        } catch (error) {
          shareImage = mediaUrl; // Fallback to URL
        }
      }

      // Update meta tags for social sharing
      this.updateMetaTags({
        title: `OPSTOP - ${CATEGORIES[post.category]?.label || 'Publicação'}`,
        description: shareText,
        image: shareImage,
        url: shareUrl
      });

      // Show share options
      this.showShareOptions(shareUrl, shareText, shareImage);
    } catch (error) {
      console.error('Error sharing post:', error);
      alert('Erro ao partilhar publicação.');
    }
  }

  static async generateVideoThumbnail(videoUrl) {
    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.src = videoUrl;
      video.currentTime = 1; // Get frame at 1 second
      
      video.addEventListener('loadeddata', () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0);
        
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            resolve(url);
          } else {
            resolve(null);
          }
        }, 'image/jpeg', 0.8);
      });
      
      video.addEventListener('error', () => {
        resolve(null);
      });
      
      video.load();
    });
  }

  static updateMetaTags(data) {
    // Update or create meta tags for Open Graph
    const updateMeta = (property, content) => {
      let meta = document.querySelector(`meta[property="${property}"]`) || 
                 document.querySelector(`meta[name="${property}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('property', property);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };

    if (data.title) {
      updateMeta('og:title', data.title);
      document.title = data.title;
    }
    if (data.description) {
      updateMeta('og:description', data.description);
      updateMeta('description', data.description);
    }
    if (data.image) {
      updateMeta('og:image', data.image);
      updateMeta('og:image:width', '1200');
      updateMeta('og:image:height', '630');
      updateMeta('twitter:image', data.image);
    }
    if (data.url) {
      updateMeta('og:url', data.url);
      updateMeta('twitter:url', data.url);
    }
    updateMeta('og:type', 'article');
    updateMeta('og:site_name', 'OPSTOP');
    updateMeta('twitter:card', 'summary_large_image');
    updateMeta('twitter:title', data.title || 'OPSTOP');
    updateMeta('twitter:description', data.description || '');
  }

  static showShareOptions(url, text, image) {
    const shareModal = document.createElement('div');
    shareModal.className = 'modal-overlay';
    shareModal.style.zIndex = '1001';
    shareModal.innerHTML = `
      <div class="modal" style="max-width: 400px;">
        <div class="modal-header">
          <h2 class="modal-title">Partilhar Publicação</h2>
          <button class="modal-close" id="share-modal-close">&times;</button>
        </div>
        <div style="padding: 1.5rem;">
          <div style="margin-bottom: 1rem;">
            <input type="text" id="share-url-input" value="${url}" readonly style="width: 100%; padding: 0.5rem; border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: 0.875rem;">
            <button onclick="navigator.clipboard.writeText('${url}'); alert('URL copiada!');" style="margin-top: 0.5rem; padding: 0.5rem 1rem; background: var(--bg-secondary); border: 1px solid var(--border); border-radius: var(--radius-sm); cursor: pointer; font-size: 0.875rem;">Copiar URL</button>
          </div>
          <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; justify-content: center;">
            <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}" target="_blank" rel="noopener" style="width: 48px; height: 48px; padding: 0; background: #1877f2; color: white; border-radius: var(--radius-sm); text-decoration: none; display: flex; align-items: center; justify-content: center; transition: transform 0.2s;" title="Partilhar no Facebook" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">
              ${Icons.facebook}
            </a>
            <a href="https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}" target="_blank" rel="noopener" style="width: 48px; height: 48px; padding: 0; background: #000000; color: white; border-radius: var(--radius-sm); text-decoration: none; display: flex; align-items: center; justify-content: center; transition: transform 0.2s;" title="Partilhar no X" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">
              ${Icons.x}
            </a>
            <a href="https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}" target="_blank" rel="noopener" style="width: 48px; height: 48px; padding: 0; background: #25d366; color: white; border-radius: var(--radius-sm); text-decoration: none; display: flex; align-items: center; justify-content: center; transition: transform 0.2s;" title="Partilhar no WhatsApp" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">
              ${Icons.whatsapp}
            </a>
            ${navigator.share ? `
              <button onclick="navigator.share({title: 'OPSTOP', text: '${text}', url: '${url}'}); document.getElementById('share-modal').remove();" style="width: 48px; height: 48px; padding: 0; background: var(--primary); color: white; border: none; border-radius: var(--radius-sm); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: transform 0.2s;" title="Partilhar" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">
                ${Icons.share}
              </button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
    shareModal.id = 'share-modal';
    document.body.appendChild(shareModal);

    const closeBtn = shareModal.querySelector('#share-modal-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        shareModal.remove();
      });
    }

    shareModal.addEventListener('click', (e) => {
      if (e.target === shareModal) {
        shareModal.remove();
      }
    });
  }
}
