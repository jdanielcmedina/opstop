import { usersAPI } from '../utils/api.js';
import { getUser, isAuthenticated } from '../utils/auth.js';
import { LEVELS } from '../config.js';
import { Icons } from '../utils/icons.js';

export class ProfileModal {
  static render() {
    return `
      <div class="modal-overlay hidden" id="profile-modal">
        <div class="modal" style="max-width: 450px; max-height: 85vh; overflow-y: auto;">
          <div class="modal-header">
            <h2 class="modal-title">Perfil</h2>
            <button class="modal-close" id="profile-modal-close">&times;</button>
          </div>
          <div id="profile-modal-content" style="padding: 1.5rem;">
            <div style="text-align: center; padding: 2rem;">
              <div class="spinner"></div>
              <p style="color: var(--text-secondary); margin-top: 1rem;">A carregar perfil...</p>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  static async loadProfile(userId) {
    const modal = document.getElementById('profile-modal');
    const content = document.getElementById('profile-modal-content');
    
    if (!modal || !content) return;

    try {
      const user = await usersAPI.getById(userId);
      const currentUser = getUser();
      const isOwnProfile = isAuthenticated() && currentUser?.id === userId;
      
      const levelInfo = LEVELS.find(l => l.name === user.level) || LEVELS[0];
      const nextLevel = LEVELS.find(l => l.minPoints > user.points) || LEVELS[LEVELS.length - 1];
      const progressToNext = nextLevel ? ((user.points / nextLevel.minPoints) * 100) : 100;

      content.innerHTML = `
        <!-- Profile Header -->
        <div style="text-align: center; margin-bottom: 2rem;">
          <!-- Avatar -->
          <div style="margin-bottom: 1rem;">
            ${user.avatarUrl ? `
              <img src="${user.avatarUrl}" alt="${user.username}" style="width: 120px; height: 120px; border-radius: 50%; object-fit: cover; border: 3px solid var(--border);">
            ` : `
              <div style="width: 120px; height: 120px; border-radius: 50%; background: var(--primary); color: white; display: flex; align-items: center; justify-content: center; font-size: 3rem; font-weight: 700; border: 3px solid var(--border); margin: 0 auto;">
                ${user.username?.charAt(0).toUpperCase() || 'U'}
              </div>
            `}
          </div>
          
          <!-- Username -->
          <h2 style="margin-bottom: 0.5rem; font-size: 1.75rem;">${user.username || 'Utilizador'}</h2>
          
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
            <div style="margin-bottom: 1rem; max-width: 300px; margin-left: auto; margin-right: auto;">
              <div style="display: flex; justify-content: space-between; font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.25rem;">
                <span>Progresso para ${nextLevel.name}</span>
                <span>${user.points}/${nextLevel.minPoints} pontos</span>
              </div>
              <div style="width: 100%; height: 8px; background: var(--bg-secondary); border-radius: 4px; overflow: hidden;">
                <div style="width: ${Math.min(progressToNext, 100)}%; height: 100%; background: ${nextLevel.color}; transition: width 0.3s;"></div>
              </div>
            </div>
          ` : ''}
        </div>
        
        <!-- Stats -->
        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin-bottom: 2rem;">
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
          <div style="padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-sm); margin-bottom: 1rem;">
            <div style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.25rem;">Veículo</div>
            <div style="font-weight: 600; color: var(--text-primary);">${user.vehicleType}</div>
          </div>
        ` : ''}
        
        ${user.isAuthorityAgent ? `
          <div style="padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-sm); margin-bottom: 1rem;">
            <div style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.25rem;">Agente da Autoridade</div>
            <div style="font-weight: 600; color: var(--text-primary);">${user.authorityType || 'Outro'}</div>
          </div>
        ` : ''}
        
        <!-- Member Since -->
        <div style="padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-sm); text-align: center; color: var(--text-secondary); font-size: 0.875rem;">
          Membro desde ${user.$createdAt ? new Date(user.$createdAt).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' }) : 'N/A'}
        </div>
      `;
    } catch (error) {
      console.error('Error loading profile:', error);
      content.innerHTML = `
        <div style="text-align: center; padding: 2rem;">
          <p style="color: var(--danger);">Erro ao carregar perfil.</p>
          <p style="color: var(--text-secondary); font-size: 0.875rem; margin-top: 0.5rem;">
            ${error.error || error.message || 'Tenta novamente mais tarde.'}
          </p>
        </div>
      `;
    }
  }

  static init() {
    const modal = document.getElementById('profile-modal');
    const closeBtn = document.getElementById('profile-modal-close');
    
    if (!modal || !closeBtn) return;

    // Open modal event
    document.addEventListener('profile:open', async (e) => {
      const userId = e.detail.userId;
      if (userId) {
        modal.classList.remove('hidden');
        await this.loadProfile(userId);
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
  }
}

