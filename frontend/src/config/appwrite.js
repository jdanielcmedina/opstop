import { Client, Account, Databases, Storage, ID, Query } from 'appwrite';

// Appwrite Configuration
export const APPWRITE_CONFIG = {
  endpoint: import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://appwrite.wiot.network/v1',
  projectId: import.meta.env.VITE_APPWRITE_PROJECT_ID || 'opstop',
  databaseId: import.meta.env.VITE_APPWRITE_DATABASE_ID || 'opstop',
  storage: {
    avatars: import.meta.env.VITE_APPWRITE_STORAGE_AVATARS || 'avatars',
    posts: import.meta.env.VITE_APPWRITE_STORAGE_POSTS || 'posts',
    ads: import.meta.env.VITE_APPWRITE_STORAGE_ADS || 'ads'
  },
  // Keep for backward compatibility
  storageId: import.meta.env.VITE_APPWRITE_STORAGE_ID || 'posts',
  // Legacy bucket for old files
  legacyStorageId: 'media',
  collections: {
    users: 'users',
    posts: 'posts',
    comments: 'comments',
    ads: 'ads',
    reactions: 'reactions',
    reports: 'reports',
    subscriptions: 'subscriptions',
    moderatorApplications: 'moderatorApplications',
    adImpressions: 'adImpressions',
    postViews: 'postViews',
    siteAnalytics: 'siteAnalytics'
  }
};

// Initialize Appwrite Client
export const client = new Client()
  .setEndpoint(APPWRITE_CONFIG.endpoint)
  .setProject(APPWRITE_CONFIG.projectId);

// Initialize Services
export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);

// Export helpers
export { ID, Query };

