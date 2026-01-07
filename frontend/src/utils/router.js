// Simple router for handling page navigation
export class Router {
  constructor() {
    this.routes = {};
    this.currentRoute = null;
  }

  register(path, component) {
    this.routes[path] = component;
  }

  navigate(path) {
    if (path.startsWith('/')) {
      path = path.substring(1);
    }
    
    // Update URL without page reload
    window.history.pushState({}, '', `/${path}`);
    
    // Trigger route change
    this.handleRoute();
  }

  handleRoute() {
    const path = window.location.pathname.substring(1) || 'feed';
    
    // Check if route exists
    if (this.routes[path]) {
      this.currentRoute = path;
      document.dispatchEvent(new CustomEvent('route:change', { detail: { route: path } }));
    } else {
      // Check for admin sub-routes
      if (path.startsWith('admin/')) {
        this.currentRoute = path;
        document.dispatchEvent(new CustomEvent('route:change', { detail: { route: path } }));
      } else {
        // Default to feed
        this.navigate('feed');
      }
    }
  }

  init() {
    // Handle initial route
    this.handleRoute();
    
    // Handle browser back/forward
    window.addEventListener('popstate', () => {
      this.handleRoute();
    });
  }

  getCurrentRoute() {
    return this.currentRoute || (window.location.pathname.substring(1) || 'feed');
  }
}

export const router = new Router();

