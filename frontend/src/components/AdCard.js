import { adsAPI } from '../utils/api.js';
import { getUser } from '../utils/auth.js';

export class AdCard {
  static render(ad, district = null) {
    const user = getUser();
    const isPremium = user?.subscriptionPlan === 'premium';

    // Don't show ads to premium users
    if (isPremium) {
      return '';
    }

    return `
      <div class="ad-card" data-ad-id="${ad.id}" style="margin: 1rem 0; padding: 1rem; background: var(--bg-secondary); border-radius: var(--radius-md); border: 1px solid var(--border);">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.5rem;">
          <span style="font-size: 0.75rem; color: var(--text-tertiary); text-transform: uppercase;">Publicidade</span>
          <button class="btn-icon" style="font-size: 0.875rem; color: var(--text-tertiary);" onclick="AdCard.removeAd('${ad.id}')" title="Remover anúncio">×</button>
        </div>
        ${ad.imageUrl ? `
          <a href="${ad.linkUrl}" target="_blank" rel="noopener noreferrer" onclick="AdCard.trackClick('${ad.id}', '${district || ''}')" style="display: block; margin-bottom: 0.5rem;">
            <img src="${ad.imageUrl}" alt="${ad.title}" style="width: 100%; border-radius: var(--radius-sm); max-height: 200px; object-fit: cover;">
          </a>
        ` : ''}
        <a href="${ad.linkUrl}" target="_blank" rel="noopener noreferrer" onclick="AdCard.trackClick('${ad.id}', '${district || ''}')" style="text-decoration: none; color: inherit;">
          <h3 style="margin-bottom: 0.5rem; color: var(--text-primary);">${ad.title}</h3>
          ${ad.description ? `<p style="color: var(--text-secondary); font-size: 0.875rem; margin-bottom: 0.5rem;">${ad.description}</p>` : ''}
        </a>
        <div style="font-size: 0.75rem; color: var(--text-tertiary);">
          <a href="/subscription" style="color: var(--primary); text-decoration: underline;">Remover publicidade</a>
        </div>
      </div>
    `;
  }

  static init(adId, district = null) {
    // Track impression when ad is rendered
    this.trackImpression(adId, district);
  }

  static async trackImpression(adId, district = null) {
    try {
      // Get user's district if available
      const userDistrict = district || this.getUserDistrict();
      
      await adsAPI.recordImpression(adId, {
        district: userDistrict,
        ipAddress: null, // Will be handled by backend
        userAgent: navigator.userAgent
      });
    } catch (error) {
      console.error('Error tracking impression:', error);
    }
  }

  static async trackClick(adId, district = null) {
    try {
      const userDistrict = district || this.getUserDistrict();
      
      await adsAPI.recordClick(adId, {
        district: userDistrict,
        ipAddress: null,
        userAgent: navigator.userAgent
      });
    } catch (error) {
      console.error('Error tracking click:', error);
    }
  }

  static getUserDistrict() {
    // Try to get district from localStorage or geolocation
    const savedDistrict = localStorage.getItem('opstop_district');
    return savedDistrict || null;
  }

  static removeAd(adId) {
    const adCard = document.querySelector(`[data-ad-id="${adId}"]`);
    if (adCard) {
      adCard.style.display = 'none';
      // Store removed ad ID to not show again in this session
      const removedAds = JSON.parse(localStorage.getItem('opstop_removed_ads') || '[]');
      removedAds.push(adId);
      localStorage.setItem('opstop_removed_ads', JSON.stringify(removedAds));
    }
  }
}

// Make it available globally
window.AdCard = AdCard;

