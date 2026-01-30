import { Client, Account, Databases, Storage, ID, Query } from 'appwrite';

// Appwrite configuration
const APPWRITE_ENDPOINT = import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://appwrite.wiot.network/v1';
const APPWRITE_PROJECT_ID = import.meta.env.VITE_APPWRITE_PROJECT_ID || 'opstop';
const APPWRITE_DATABASE_ID = 'opstop';

// Storage buckets - use specific buckets for different content types
const APPWRITE_STORAGE_BUCKET_AVATARS = import.meta.env.VITE_APPWRITE_STORAGE_BUCKET_AVATARS || 'avatars';
const APPWRITE_STORAGE_BUCKET_POSTS = import.meta.env.VITE_APPWRITE_STORAGE_BUCKET_POSTS || 'posts';
const APPWRITE_STORAGE_BUCKET_COMMENTS = import.meta.env.VITE_APPWRITE_STORAGE_BUCKET_COMMENTS || 'posts';

// Legacy support - default to avatars bucket
const APPWRITE_STORAGE_BUCKET_ID = import.meta.env.VITE_APPWRITE_STORAGE_BUCKET_ID || APPWRITE_STORAGE_BUCKET_AVATARS;

// Initialize Appwrite client
const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

// Initialize services
export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);

// Collection IDs
export const COLLECTIONS = {
  USERS: 'users',
  POSTS: 'posts',
  COMMENTS: 'comments',
  REACTIONS: 'reactions',
  REPORTS: 'reports',
  ADS: 'ads',
  SUBSCRIPTIONS: 'subscriptions',
  MODERATOR_APPLICATIONS: 'moderatorApplications',
  AD_IMPRESSIONS: 'adImpressions',
  POST_VIEWS: 'postViews',
  SITE_ANALYTICS: 'siteAnalytics',
  AD_REQUESTS: 'adRequests',
  VALIDATIONS: 'validations',
  MESSAGES: 'messages',
  MAGIC_LINKS: 'magicLinks',
  ACTIVITY_LOGS: 'activityLogs',
  DELETED_CONVERSATIONS: 'deletedConversations',
  MODERATORS: 'moderators',
  MODERATION_ACTIONS: 'moderationActions',
  PINNED_MESSAGES: 'pinnedMessages'
};

// Export constants
export const DATABASE_ID = APPWRITE_DATABASE_ID;
export const STORAGE_BUCKET_ID = APPWRITE_STORAGE_BUCKET_ID; // Legacy support
export const STORAGE_BUCKET_AVATARS = APPWRITE_STORAGE_BUCKET_AVATARS;
export const STORAGE_BUCKET_POSTS = APPWRITE_STORAGE_BUCKET_POSTS;
export const STORAGE_BUCKET_COMMENTS = APPWRITE_STORAGE_BUCKET_COMMENTS;
export { ID, Query };

// Helper to get file URL - accepts optional bucket parameter
export const getFileUrl = (fileId, bucketId = null) => {
  if (!fileId) return null;
  const bucket = bucketId || STORAGE_BUCKET_ID;
  return `${APPWRITE_ENDPOINT}/storage/buckets/${bucket}/files/${fileId}/view?project=${APPWRITE_PROJECT_ID}`;
};

// Helper to get file URL for avatars
export const getAvatarUrl = (fileId) => {
  return getFileUrl(fileId, STORAGE_BUCKET_AVATARS);
};

// Helper to get file URL for posts
export const getPostFileUrl = (fileId) => {
  return getFileUrl(fileId, STORAGE_BUCKET_POSTS);
};

// Helper to get file URL for comments
export const getCommentFileUrl = (fileId) => {
  return getFileUrl(fileId, STORAGE_BUCKET_POSTS);
};

// Helper to set session (after login)
export const setSession = (sessionId) => {
  client.setSession(sessionId);
};

// Helper to clear session (logout)
export const clearSession = () => {
  client.setSession(null);
};

// Helper to get the correct site URL (production or development)
export const getSiteUrl = () => {
  // Check if we have an explicit site URL in env
  if (import.meta.env.VITE_SITE_URL) {
    return import.meta.env.VITE_SITE_URL;
  }
  
  // In production, use opstop.org
  if (window.location.hostname === 'opstop.org' || window.location.hostname === 'www.opstop.org') {
    return 'https://opstop.org';
  }
  
  // In development, use current origin
  return window.location.origin;
};

export default client;
