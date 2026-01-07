import { usersAPI } from '../utils/api.js';
import { PostCard } from '../components/PostCard.js';
import { LEVELS } from '../config.js';

export class ProfilePage {
  static async render() {
    const userId = new URLSearchParams(window.location.search).get('id') || 
                   window.location.hash.split('?')[1]?.split('=')[1];
    
    if (!userId) {
      return `
        <div class="container" style="max-width: 900px; margin: 2rem auto; padding: 2rem;">
          <div class="text-center" style="padding: 3rem;">
            <p style="color: var(--text-secondary);">Utilizador não encontrado.</p>
          </div>
        </div>
      `;
    }

    try {
      const user = await usersAPI.getById(userId);
      
      const levelInfo = LEVELS.find(l => l.name === user.level) || LEVELS[0];
      const nextLevel = LEVELS.find(l => l.minPoints > user.points) || LEVELS[LEVELS.length - 1];
      const progressToNext = nextLevel ? ((user.points / nextLevel.minPoints) * 100) : 100;

      return `
        <div class="container" style="max-width: 900px; margin: 2rem auto; padding: 2rem;">
          <!-- Profile Header -->
          <div style="background: var(--bg-primary); border-radius: var(--radius); border: 1px solid var(--border); padding: 2rem; margin-bottom: 2rem;">
            <div style="display: flex; align-items: start; gap: 2rem; flex-wrap: wrap;">
              <!-- Avatar -->
              <div style="flex-shrink: 0;">
                ${user.avatarUrl ? `
                  <img src="${user.avatarUrl}" alt="${user.username}" style="width: 120px; height: 120px; border-radius: 50%; object-fit: cover; border: 3px solid var(--border);">
                ` : `
                  <div style="width: 120px; height: 120px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-size: 3rem; font-weight: 700; border: 3px solid var(--border);">
                    ${user.username?.charAt(0).toUpperCase() || 'U'}
                  </div>
                `}
              </div>
              
              <!-- User Info -->
              <div style="flex: 1; min-width: 200px;">
                <h1 style="margin-bottom: 0.5rem; font-size: 2rem;">${user.username || 'Utilizador'}</h1>
                
                <!-- Level Badge -->
                <div style="display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.5rem 1rem; background: ${levelInfo.color}20; border: 1px solid ${levelInfo.color}; border-radius: 20px; margin-bottom: 1rem;">
                  <span style="font-weight: 600; color: ${levelInfo.color}; font-size: 0.875rem;">
                    ${user.level || 'Novato'}
                  </span>
                  <span style="color: var(--text-secondary); font-size: 0.875rem;">
                    ${user.points || 0} pontos
                  </span>
                </div>
                
                <!-- Progress to next level -->
                ${nextLevel && nextLevel.minPoints > user.points ? `
                  <div style="margin-bottom: 1rem;">
                    <div style="display: flex; justify-content: space-between; font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.25rem;">
                      <span>Progresso para ${nextLevel.name}</span>
                      <span>${user.points}/${nextLevel.minPoints} pontos</span>
                    </div>
                    <div style="width: 100%; height: 8px; background: var(--bg-secondary); border-radius: 4px; overflow: hidden;">
                      <div style="width: ${Math.min(progressToNext, 100)}%; height: 100%; background: ${nextLevel.color}; transition: width 0.3s;"></div>
                    </div>
                  </div>
                ` : ''}
                
                <!-- Stats -->
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(100px, 1fr)); gap: 1rem; margin-top: 1.5rem;">
                  <div style="text-align: center; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${user.stats?.postsCount || 0}</div>
                    <div style="font-size: 0.875rem; color: var(--text-secondary);">Publicações</div>
                  </div>
                  <div style="text-align: center; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${user.stats?.commentsCount || 0}</div>
                    <div style="font-size: 0.875rem; color: var(--text-secondary);">Comentários</div>
                  </div>
                  <div style="text-align: center; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-sm);">
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary);">${user.stats?.reactionsGiven || 0}</div>
                    <div style="font-size: 0.875rem; color: var(--text-secondary);">Reações</div>
                  </div>
                </div>
                
                <!-- Additional Info -->
                ${user.vehicleType ? `
                  <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border);">
                    <div style="font-size: 0.875rem; color: var(--text-secondary);">
                      <strong>Veículo:</strong> ${user.vehicleType}
                    </div>
                  </div>
                ` : ''}
                
                ${user.isAuthorityAgent ? `
                  <div style="margin-top: 0.5rem; font-size: 0.875rem; color: var(--text-secondary);">
                    <strong>Agente da Autoridade:</strong> ${user.authorityType || 'Outro'}
                  </div>
                ` : ''}
              </div>
            </div>
          </div>
          
          <!-- Tabs -->
          <div style="display: flex; gap: 1rem; margin-bottom: 1.5rem; border-bottom: 2px solid var(--border);">
            <button class="profile-tab active" data-tab="posts" style="padding: 0.75rem 1.5rem; background: none; border: none; border-bottom: 2px solid var(--primary); color: var(--primary); font-weight: 600; cursor: pointer;">
              Publicações (${user.posts?.length || 0})
            </button>
            <button class="profile-tab" data-tab="comments" style="padding: 0.75rem 1.5rem; background: none; border: none; color: var(--text-secondary); cursor: pointer;">
              Comentários (${user.comments?.length || 0})
            </button>
          </div>
          
          <!-- Content -->
          <div id="profile-content">
            <!-- Posts Tab -->
            <div id="profile-posts" class="profile-tab-content">
              ${user.posts && user.posts.length > 0 ? `
                <div id="profile-posts-list">
                  ${user.posts.map(post => PostCard.render(post)).join('')}
                </div>
              ` : `
                <div class="text-center" style="padding: 3rem; color: var(--text-secondary);">
                  <p>Este utilizador ainda não criou publicações.</p>
                </div>
              `}
            </div>
            
            <!-- Comments Tab -->
            <div id="profile-comments" class="profile-tab-content" style="display: none;">
              ${user.comments && user.comments.length > 0 ? `
                <div style="display: flex; flex-direction: column; gap: 1rem;">
                  ${user.comments.map(comment => `
                    <div style="background: var(--bg-primary); border: 1px solid var(--border); border-radius: var(--radius); padding: 1.5rem;">
                      <div style="display: flex; align-items: start; gap: 1rem; margin-bottom: 1rem;">
                        ${comment.userId?.avatarUrl ? `
                          <img src="${comment.userId.avatarUrl}" alt="${comment.userId.username}" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover;">
                        ` : `
                          <div style="width: 40px; height: 40px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-weight: 700;">
                            ${comment.userId?.username?.charAt(0).toUpperCase() || 'U'}
                          </div>
                        `}
                        <div style="flex: 1;">
                          <div style="font-weight: 600; margin-bottom: 0.25rem;">${comment.userId?.username || 'Anónimo'}</div>
                          <div style="font-size: 0.875rem; color: var(--text-secondary);">
                            ${new Date(comment.createdAt).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      </div>
                      <div style="color: var(--text-primary); line-height: 1.6; margin-bottom: 1rem;">
                        ${comment.content}
                      </div>
                      ${comment.postId ? `
                        <div style="padding: 0.75rem; background: var(--bg-secondary); border-radius: var(--radius-sm); border-left: 3px solid var(--primary);">
                          <div style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.25rem;">Em:</div>
                          <div style="font-weight: 600; color: var(--text-primary);">
                            ${comment.postId.description?.substring(0, 100)}${comment.postId.description?.length > 100 ? '...' : ''}
                          </div>
                          <a href="#feed?post=${comment.postId._id || comment.postId}" style="color: var(--primary); font-size: 0.875rem; text-decoration: none; margin-top: 0.5rem; display: inline-block;">
                            Ver publicação →
                          </a>
                        </div>
                      ` : ''}
                    </div>
                  `).join('')}
                </div>
              ` : `
                <div class="text-center" style="padding: 3rem; color: var(--text-secondary);">
                  <p>Este utilizador ainda não fez comentários.</p>
                </div>
              `}
            </div>
          </div>
        </div>
      `;
    } catch (error) {
      console.error('Error loading profile:', error);
      return `
        <div class="container" style="max-width: 900px; margin: 2rem auto; padding: 2rem;">
          <div class="text-center" style="padding: 3rem;">
            <p style="color: var(--danger);">Erro ao carregar perfil.</p>
            <p style="color: var(--text-secondary); font-size: 0.875rem; margin-top: 0.5rem;">
              ${error.error || error.message || 'Tenta novamente mais tarde.'}
            </p>
          </div>
        </div>
      `;
    }
  }

  static init() {
    // Tab switching
    const tabs = document.querySelectorAll('.profile-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const tabName = tab.dataset.tab;
        
        // Update active tab
        tabs.forEach(t => {
          t.classList.remove('active');
          t.style.borderBottom = 'none';
          t.style.color = 'var(--text-secondary)';
        });
        tab.classList.add('active');
        tab.style.borderBottom = '2px solid var(--primary)';
        tab.style.color = 'var(--primary)';
        
        // Show/hide content
        document.querySelectorAll('.profile-tab-content').forEach(content => {
          content.style.display = 'none';
        });
        const contentEl = document.getElementById(`profile-${tabName}`);
        if (contentEl) {
          contentEl.style.display = 'block';
        }
      });
    });
    
    // Initialize post cards
    const postsList = document.getElementById('profile-posts-list');
    if (postsList) {
      const postCards = postsList.querySelectorAll('.post-card');
      postCards.forEach(card => {
        const postId = card.dataset.postId;
        if (postId) {
          PostCard.init(postId);
        }
      });
    }
  }
}

