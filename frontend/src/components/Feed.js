import { postsAPI, adsAPI } from '../utils/api.js';
import { isAuthenticated, getUser } from '../utils/auth.js';
import { PostCard } from './PostCard.js';
import { AdCard } from './AdCard.js';
import { Sidebar } from './Sidebar.js';

export class Feed {
  static render(category = 'all') {
    return `
      <div class="feed-layout">
        <div class="feed-main">
          <div class="container">
            <div class="posts-list" id="posts-list">
              <div class="loading">
                <div class="spinner"></div>
              </div>
            </div>
          </div>
        </div>
        <div class="feed-sidebar desktop-only">
          ${Sidebar.render()}
        </div>
      </div>
    `;
  }

  static init(category = 'all') {
    this.loadPosts(category);
    Sidebar.init();
    
    // Listen for district changes
    window.addEventListener('district:change', () => {
      this.loadPosts(category);
      Sidebar.loadSidebarAds(); // Reload sidebar ads when district changes
    });
  }

  static async loadPosts(category = 'all') {
    const listEl = document.getElementById('posts-list');
    if (!listEl) return;

    try {
      listEl.innerHTML = '<div class="loading"><div class="spinner"></div></div>';

      const params = { limit: 50 };
      if (category !== 'all') {
        params.category = category;
      }
      
      // Add district filter if selected
      const user = getUser();
      const isAuth = isAuthenticated();
      
      let districts = [];
      if (isAuth && user?.preferredDistricts && user.preferredDistricts.length > 0) {
        districts = user.preferredDistricts;
      } else {
        const stored = localStorage.getItem('opstop_districts');
        if (stored) {
          try {
            districts = JSON.parse(stored);
          } catch (e) {
            // Fallback to legacy single district
            const district = localStorage.getItem('opstop_district');
            if (district && district !== 'Todos') {
              districts = [district];
            }
          }
        } else {
          // Fallback to legacy single district
          const district = localStorage.getItem('opstop_district');
          if (district && district !== 'Todos') {
            districts = [district];
          }
        }
      }
      
      if (districts.length > 0) {
        params.district = districts[0]; // Use first district
      }

      const postsResponse = await postsAPI.getAll(params);
      let posts = postsResponse.posts || postsResponse || [];
      
      // Check authentication status (already declared above)
      const isPremium = user?.subscriptionPlan === 'premium';
      
      // For non-authenticated users: hide some posts (30-40%) to incentivize registration
      if (!isAuth && posts && posts.length > 0) {
        // Show about 60-70% of posts
        const visibleCount = Math.floor(posts.length * 0.65);
        posts = posts.slice(0, visibleCount);
      }
      
      if (!posts || posts.length === 0) {
        listEl.innerHTML = `
          <div class="text-center" style="padding: 3rem; color: var(--text-secondary);">
            <p style="margin-bottom: 1rem;">Nenhuma publicação encontrada.</p>
            ${!isAuth ? `
              <p style="font-size: 0.875rem; color: var(--text-tertiary);">
                Regista-te para criar a primeira publicação!
              </p>
            ` : `
              <button class="btn btn-primary" onclick="document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'new-post' } }))" style="margin-top: 1rem;">
                Criar Primeira Publicação
              </button>
            `}
          </div>
        `;
        return;
      }

      // Add login prompt for non-authenticated users (subtle, not too pushy)
      let html = '';
      
      if (!isAuth && posts.length > 0) {
        // Only show prompt occasionally (not on every load) - reduced frequency
        const showPrompt = Math.random() > 0.85; // 15% chance
        
        if (showPrompt) {
          html += `
            <div class="subscription-prompt-card" style="margin-bottom: 1rem; padding: 0.875rem; background: var(--bg-secondary); border-radius: var(--radius-sm); border: 1px solid var(--border);">
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
                <div style="flex: 1; min-width: 200px;">
                  <p style="font-size: 0.875rem; color: var(--text-secondary); margin: 0;">
                    <a href="#" id="feed-auth-btn" style="color: var(--text-primary); text-decoration: none; font-weight: 500;">Regista-te</a> para ver todas as publicações e imagens
                  </p>
                </div>
              </div>
            </div>
          `;
        }
      }
      
      // Add subscription prompt for authenticated free users
      if (isAuth && !isPremium && posts.length > 0) {
        const showSubscriptionPrompt = Math.random() > 0.9; // 10% chance
        
        if (showSubscriptionPrompt) {
          html += `
            <div class="subscription-prompt-card" style="margin-bottom: 1rem; padding: 0.875rem; background: var(--primary-light); border-radius: var(--radius-sm); border-left: 3px solid var(--primary);">
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
                <div style="flex: 1; min-width: 200px;">
                  <p style="font-size: 0.875rem; color: var(--text-primary); margin: 0;">
                    <strong>Subscreve Premium</strong> (€1.99/mês) para remover publicidade e ter acesso ilimitado
                  </p>
                </div>
                <button class="btn btn-primary btn-sm" id="feed-subscribe-btn">
                  Ver Planos
                </button>
              </div>
            </div>
          `;
        }
      }

      html += posts.map(post => PostCard.render(post)).join('');
      listEl.innerHTML = html;
      
      // Initialize feed buttons
      const feedAuthBtn = document.getElementById('feed-auth-btn');
      if (feedAuthBtn) {
        feedAuthBtn.addEventListener('click', (e) => {
          e.preventDefault();
          document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'auth' } }));
        });
      }
      
      const feedSubscribeBtn = document.getElementById('feed-subscribe-btn');
      if (feedSubscribeBtn) {
        feedSubscribeBtn.addEventListener('click', () => {
          document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'subscription' } }));
        });
      }
      
      // Initialize post cards
      posts.forEach(post => {
        PostCard.init(post.id);
      });
      
      // Load and insert ads
      await this.loadAndInsertAds(listEl);
    } catch (error) {
      console.error('Error loading posts:', error);
      listEl.innerHTML = `<div class="text-center" style="padding: 3rem; color: var(--text-secondary);">
        <p style="margin-bottom: 0.5rem;">Não foi possível carregar as publicações.</p>
        <p style="font-size: 0.875rem; color: var(--text-tertiary);">Tenta novamente mais tarde.</p>
      </div>`;
    }
  }

  static async loadAndInsertAds(container) {
    try {
      const user = getUser();
      const isAuth = isAuthenticated();
      
      // Don't show ads to premium users
      if (user?.subscriptionPlan === 'premium') {
        return;
      }
      
      // Get selected districts
      let districts = [];
      if (isAuth && user?.preferredDistricts && user.preferredDistricts.length > 0) {
        districts = user.preferredDistricts;
      } else {
        const stored = localStorage.getItem('opstop_districts');
        if (stored) {
          try {
            districts = JSON.parse(stored);
          } catch (e) {
            const district = localStorage.getItem('opstop_district');
            if (district && district !== 'Todos') {
              districts = [district];
            }
          }
        } else {
          const district = localStorage.getItem('opstop_district');
          if (district && district !== 'Todos') {
            districts = [district];
          }
        }
      }
      
      // Get ads for current context (feed position)
      const params = { limit: 3 };
      if (districts.length > 0) {
        params.targetType = 'district';
        params.district = districts[0]; // Use first district for ads
      } else {
        params.targetType = 'national';
      }
      
      const ads = await adsAPI.getAll(params);
      const removedAds = JSON.parse(localStorage.getItem('opstop_removed_ads') || '[]');
      const filteredAds = ads.filter(ad => !removedAds.includes(ad.id));
      
      if (filteredAds.length === 0) {
        return;
      }
      
      // Insert ads after every 5 posts
      const postCards = container.querySelectorAll('.post-card');
      postCards.forEach((postCard, index) => {
        if ((index + 1) % 5 === 0) {
          const ad = filteredAds[Math.floor(Math.random() * filteredAds.length)];
          const adHtml = AdCard.render(ad, district);
          const adElement = document.createElement('div');
          adElement.innerHTML = adHtml;
          postCard.insertAdjacentElement('afterend', adElement.firstElementChild);
          AdCard.init(ad.id, district);
        }
      });
    } catch (error) {
      console.error('Error loading ads:', error);
    }
  }
}
