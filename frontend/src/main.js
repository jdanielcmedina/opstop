import './styles/main.css';
import { App } from './app.js';
import { account } from './config/appwrite.js';
import { refreshUser } from './utils/auth.js';

// Initialize app
document.addEventListener('DOMContentLoaded', async () => {
  // Try to restore session on page load
  // Appwrite SDK automatically handles session cookies
  // We just need to verify if user is authenticated
  try {
    // This will throw if no session exists
    const userAccount = await account.get();
    // If we get here, user is authenticated
    // Refresh user data from database
    await refreshUser().catch(() => {
      // If refresh fails, user is not authenticated - that's ok
    });
  } catch (error) {
    // No active session - that's ok, user will need to login
    // This is expected for unauthenticated users
  }
  
  // Initialize app
  new App();
});

