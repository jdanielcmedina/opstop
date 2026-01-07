import { getUser, isAuthenticated } from '../utils/auth.js';
import { reactionsAPI } from '../utils/api.js';

export class Reactions {
  static reactionIcons = {
    like: '👍',
    love: '❤️',
    haha: '😂',
    wow: '😮',
    sad: '😢',
    angry: '😠'
  };

  static reactionLabels = {
    like: 'Gosto',
    love: 'Amo',
    haha: 'Haha',
    wow: 'Uau',
    sad: 'Triste',
    angry: 'Zangado'
  };

  static render(targetType, targetId, reactions = null) {
    const user = getUser();
    const isAuth = isAuthenticated();
    
    if (!isAuth) {
      const topReactions = reactions ? Object.entries(reactions.counts || {})
        .filter(([_, count]) => count > 0)
        .sort(([_, a], [__, b]) => b - a)
        .slice(0, 3)
        .map(([type]) => ({ type })) : [];
      
      return `
        <div class="reactions-container" data-target-type="${targetType}" data-target-id="${targetId}">
          <div style="font-size: 0.875rem; color: var(--text-secondary);">
            ${reactions && reactions.total > 0 ? 
              `${topReactions.map(r => this.reactionIcons[r.type]).join('')} ${reactions.total > topReactions.length ? `+${reactions.total - topReactions.length}` : ''}` : 
              ''}
          </div>
        </div>
      `;
    }

    const userReaction = reactions?.userReaction;
    const counts = reactions?.counts || { like: 0, love: 0, haha: 0, wow: 0, sad: 0, angry: 0 };
    const total = reactions?.total || 0;

    // Show top 3 reactions for summary
    const topReactions = Object.entries(counts)
      .filter(([_, count]) => count > 0)
      .sort(([_, a], [__, b]) => b - a)
      .slice(0, 3)
      .map(([type, count]) => ({ type, count }));

    // Main button shows current reaction or default "Gosto"
    const mainReaction = userReaction || 'like';
    const mainIcon = this.reactionIcons[mainReaction];
    const mainLabel = this.reactionLabels[mainReaction];

    return `
      <div class="reactions-container" data-target-type="${targetType}" data-target-id="${targetId}">
        <div class="reactions-wrapper" style="position: relative; display: inline-block;">
          <button 
            class="reaction-main-btn ${userReaction ? 'active' : ''}" 
            data-target-type="${targetType}"
            data-target-id="${targetId}"
            style="
              display: flex;
              align-items: center;
              gap: 0.25rem;
              padding: 0.25rem 0.5rem;
              border: none;
              background: transparent;
              cursor: pointer;
              font-size: 0.875rem;
              color: var(--text-secondary);
              border-radius: var(--radius-sm);
              transition: all 0.2s ease;
            "
            onmouseover="this.style.background='var(--bg-secondary)'"
            onmouseout="this.style.background='transparent'"
          >
            <span style="font-size: 1rem;">${mainIcon}</span>
            <span>${mainLabel}</span>
          </button>
          
          <!-- Reaction picker balloon -->
          <div class="reaction-picker hidden" data-target-type="${targetType}" data-target-id="${targetId}">
            ${Object.entries(this.reactionIcons).map(([type, icon]) => `
              <button 
                class="reaction-option ${userReaction === type ? 'selected' : ''}" 
                data-reaction="${type}"
                title="${this.reactionLabels[type]}"
                style="
                  width: 40px;
                  height: 40px;
                  border: none;
                  background: transparent;
                  cursor: pointer;
                  border-radius: 50%;
                  transition: transform 0.2s ease;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                "
                onmouseover="this.style.transform='scale(1.3)'; this.style.background='var(--bg-secondary)'"
                onmouseout="this.style.transform='scale(1)'; this.style.background='transparent'"
              >
                <span style="font-size: 1.5rem;">${icon}</span>
              </button>
            `).join('')}
          </div>
        </div>
        
        ${total > 0 && !userReaction ? `
          <span class="reactions-summary" style="font-size: 0.75rem; color: var(--text-secondary); margin-left: 0.5rem;">
            ${topReactions.map(r => this.reactionIcons[r.type]).join('')}
            ${total > topReactions.reduce((sum, r) => sum + r.count, 0) ? `+${total - topReactions.reduce((sum, r) => sum + r.count, 0)}` : ''}
          </span>
        ` : ''}
      </div>
    `;
  }

  static async init(targetType, targetId) {
    const container = document.querySelector(`[data-target-type="${targetType}"][data-target-id="${targetId}"]`);
    if (!container) return;

    try {
      // Load reactions
      const reactions = await reactionsAPI.get(targetType, targetId);
      
      // Update main button
      const mainBtn = container.querySelector('.reaction-main-btn');
      if (mainBtn) {
        const mainReaction = reactions.userReaction || 'like';
        const mainIcon = this.reactionIcons[mainReaction];
        const mainLabel = this.reactionLabels[mainReaction];
        
        mainBtn.innerHTML = `
          <span style="font-size: 1rem;">${mainIcon}</span>
          <span>${mainLabel}</span>
        `;
        
        if (reactions.userReaction) {
          mainBtn.classList.add('active');
          mainBtn.dataset.currentReaction = reactions.userReaction;
        } else {
          mainBtn.classList.remove('active');
          delete mainBtn.dataset.currentReaction;
        }
      }

      // Update reaction picker options
      const picker = container.querySelector('.reaction-picker');
      if (picker) {
        picker.querySelectorAll('.reaction-option').forEach(btn => {
          const reactionType = btn.dataset.reaction;
          if (reactions.userReaction === reactionType) {
            btn.classList.add('selected');
          } else {
            btn.classList.remove('selected');
          }
        });
      }

      // Update summary
      const counts = reactions.counts || {};
      const total = reactions.total || 0;
      const topReactions = Object.entries(counts)
        .filter(([_, count]) => count > 0)
        .sort(([_, a], [__, b]) => b - a)
        .slice(0, 3)
        .map(([type, count]) => ({ type, count }));

      const summaryEl = container.querySelector('.reactions-summary');
      if (total > 0) {
        const summaryText = topReactions.map(r => this.reactionIcons[r.type]).join('') + 
          (total > topReactions.reduce((sum, r) => sum + r.count, 0) ? 
            `+${total - topReactions.reduce((sum, r) => sum + r.count, 0)}` : '');
        
        if (summaryEl) {
          summaryEl.textContent = summaryText;
        } else {
          const newSpan = document.createElement('span');
          newSpan.className = 'reactions-summary';
          newSpan.style.cssText = 'font-size: 0.75rem; color: var(--text-secondary); margin-left: 0.5rem;';
          newSpan.textContent = summaryText;
          container.appendChild(newSpan);
        }
      } else {
        if (summaryEl) {
          summaryEl.remove();
        }
      }

      // Setup event handlers
      this.setupHandlers(targetType, targetId);
    } catch (error) {
      console.error('Error loading reactions:', error);
    }
  }

  static updateReactionUI(targetType, targetId, reactions) {
    const container = document.querySelector(`[data-target-type="${targetType}"][data-target-id="${targetId}"]`);
    if (!container) return;

    // Update main button
    const mainBtn = container.querySelector('.reaction-main-btn');
    if (mainBtn) {
      const mainReaction = reactions.userReaction || 'like';
      const mainIcon = this.reactionIcons[mainReaction];
      const mainLabel = this.reactionLabels[mainReaction];
      
      mainBtn.innerHTML = `
        <span style="font-size: 1rem;">${mainIcon}</span>
        <span>${mainLabel}</span>
      `;
      
      if (reactions.userReaction) {
        mainBtn.classList.add('active');
        mainBtn.dataset.currentReaction = reactions.userReaction;
      } else {
        mainBtn.classList.remove('active');
        delete mainBtn.dataset.currentReaction;
      }
    }

    // Update reaction picker options
    const picker = container.querySelector('.reaction-picker');
    if (picker) {
      picker.querySelectorAll('.reaction-option').forEach(btn => {
        const reactionType = btn.dataset.reaction;
        if (reactions.userReaction === reactionType) {
          btn.classList.add('selected');
        } else {
          btn.classList.remove('selected');
        }
      });
    }

    // Update summary
    const counts = reactions.counts || {};
    const total = reactions.total || 0;
    const topReactions = Object.entries(counts)
      .filter(([_, count]) => count > 0)
      .sort(([_, a], [__, b]) => b - a)
      .slice(0, 3)
      .map(([type, count]) => ({ type, count }));

    const summaryEl = container.querySelector('.reactions-summary');
    if (total > 0 && !reactions.userReaction) {
      const summaryText = topReactions.map(r => this.reactionIcons[r.type]).join('') + 
        (total > topReactions.reduce((sum, r) => sum + r.count, 0) ? 
          `+${total - topReactions.reduce((sum, r) => sum + r.count, 0)}` : '');
      
      if (summaryEl) {
        summaryEl.textContent = summaryText;
      } else {
        const newSpan = document.createElement('span');
        newSpan.className = 'reactions-summary';
        newSpan.style.cssText = 'font-size: 0.75rem; color: var(--text-secondary); margin-left: 0.5rem;';
        newSpan.textContent = summaryText;
        container.appendChild(newSpan);
      }
    } else {
      if (summaryEl) {
        summaryEl.remove();
      }
    }
  }

  static setupHandlers(targetType, targetId) {
    const container = document.querySelector(`[data-target-type="${targetType}"][data-target-id="${targetId}"]`);
    if (!container) return;

    const mainBtn = container.querySelector('.reaction-main-btn');
    const picker = container.querySelector('.reaction-picker');
    
    if (!mainBtn || !picker) return;

    // Show/hide picker on main button hover/click
    let hideTimeout;
    const showPicker = () => {
      clearTimeout(hideTimeout);
      picker.classList.remove('hidden');
    };
    
    const hidePicker = () => {
      hideTimeout = setTimeout(() => {
        picker.classList.add('hidden');
      }, 200);
    };

    mainBtn.addEventListener('mouseenter', showPicker);
    mainBtn.addEventListener('mouseleave', hidePicker);
    picker.addEventListener('mouseenter', showPicker);
    picker.addEventListener('mouseleave', hidePicker);

    // Click on main button - toggle current reaction
    mainBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      // If user has a reaction, remove it. Otherwise add default "like"
      if (mainBtn.classList.contains('active') && mainBtn.dataset.currentReaction) {
        // Remove current reaction
        await this.toggleReaction(targetType, targetId, mainBtn.dataset.currentReaction);
      } else {
        // Add default "like" reaction
        await this.toggleReaction(targetType, targetId, 'like');
      }
    });

    // Click on reaction option
    picker.querySelectorAll('.reaction-option').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await this.toggleReaction(targetType, targetId, btn.dataset.reaction);
        picker.classList.add('hidden');
      });
    });

  }

  static async toggleReaction(targetType, targetId, reactionType) {
    if (!isAuthenticated()) {
      document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'auth' } }));
      return;
    }

    // Prevent multiple simultaneous clicks
    const container = document.querySelector(`[data-target-type="${targetType}"][data-target-id="${targetId}"]`);
    if (container && container.dataset.processing === 'true') {
      return; // Already processing
    }

    if (container) {
      container.dataset.processing = 'true';
      // Disable all reaction buttons temporarily
      container.querySelectorAll('.reaction-btn').forEach(btn => {
        btn.style.pointerEvents = 'none';
        btn.style.opacity = '0.5';
      });
    }

    try {
      await reactionsAPI.add(targetType, targetId, reactionType);
      
      // Reload reactions - fetch fresh data from API
      const reactions = await reactionsAPI.get(targetType, targetId);
      this.updateReactionUI(targetType, targetId, reactions);
    } catch (error) {
      console.error('Error toggling reaction:', error);
      // Don't show alert for duplicate key errors (handled gracefully by backend)
      if (!error.error?.includes('duplicate') && !error.message?.includes('duplicate')) {
        alert('Erro ao reagir: ' + (error.error || error.message));
      } else {
        // Silently reload to sync state
        const reactions = await reactionsAPI.get(targetType, targetId);
        this.updateReactionUI(targetType, targetId, reactions);
      }
    } finally {
      // Re-enable buttons
      if (container) {
        container.dataset.processing = 'false';
        container.querySelectorAll('.reaction-btn').forEach(btn => {
          btn.style.pointerEvents = 'auto';
          btn.style.opacity = '';
        });
      }
    }
  }
}

