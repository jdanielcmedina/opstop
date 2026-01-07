import { databases, storage, account, ID, Query, APPWRITE_CONFIG } from '../config/appwrite.js';
import { STORAGE_KEYS, LEVELS } from '../config.js';

// Points configuration
const POINTS_CONFIG = {
  POST: 10,        // Points for creating a post
  COMMENT: 5,      // Points for creating a comment
  REACTION: 2      // Points for giving a reaction
};

// Calculate user level based on points
const calculateLevel = (points) => {
  let userLevel = LEVELS[0];
  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (points >= LEVELS[i].minPoints) {
      userLevel = LEVELS[i];
      break;
    }
  }
  return userLevel;
};

// Add points to user and update level
const addPointsToUser = async (userDocId, points) => {
  try {
    const user = await databases.getDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.users,
      userDocId
    );
    
    const oldPoints = user.points || 0;
    const newPoints = oldPoints + points;
    const oldLevel = user.level || 'Novato';
    const newLevel = calculateLevel(newPoints);
    
    await databases.updateDocument(
      APPWRITE_CONFIG.databaseId,
      APPWRITE_CONFIG.collections.users,
      userDocId,
      {
        points: newPoints,
        level: newLevel.name
      }
    );
    
    return {
      points: newPoints,
      level: newLevel.name,
      levelChanged: oldLevel !== newLevel.name
    };
  } catch (error) {
    console.error(`Error adding points to user ${userDocId}:`, error);
    // Don't throw - points are nice to have but shouldn't break the flow
  }
};

// Helper to handle Appwrite errors
const handleError = (error) => {
  if (error.code === 401) {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    window.dispatchEvent(new Event('auth:logout'));
  }
  throw error;
};

// Helper to get current user ID from session
const getCurrentUserId = async () => {
  try {
    const session = await account.get();
    return session.$id;
  } catch (error) {
    throw new Error('Not authenticated');
  }
};

// Auth API - Using Appwrite Authentication
export const authAPI = {
  register: async (data) => {
    try {
      // Create account in Appwrite
      await account.create(ID.unique(), data.email, data.password, data.username);
      
      // Create session
      const session = await account.createEmailPasswordSession(data.email, data.password);
      
      // Get user account info
      const userAccount = await account.get();
      
      // Create user document in database
      const userDoc = await databases.createDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        ID.unique(),
        {
          username: data.username,
          email: data.email,
          role: 'user',
          points: 0,
          level: 'Novato',
          subscriptionPlan: 'free',
          preferredDistricts: [],
          notifications: []
        }
      );
      
      return {
        token: session.secret || session.$id,
        user: {
          ...userDoc,
          $id: userDoc.$id,
          id: userDoc.$id
        }
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  login: async (data) => {
    try {
      const session = await account.createEmailPasswordSession(data.email, data.password);
      const userAccount = await account.get();
      
      // Get user document from database
      const users = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        [Query.equal('email', data.email)]
      );
      
      let userDoc = users.documents[0];
      if (!userDoc) {
        // Create user document if it doesn't exist (for existing accounts)
        userDoc = await databases.createDocument(
          APPWRITE_CONFIG.databaseId,
          APPWRITE_CONFIG.collections.users,
          ID.unique(),
          {
            username: userAccount.name || data.email.split('@')[0],
            email: data.email,
            role: 'user',
            points: 0,
            level: 'Novato',
            subscriptionPlan: 'free',
            preferredDistricts: []
          }
        );
      }
      
      return {
        token: session.secret || session.$id,
        user: {
          ...userDoc,
          $id: userDoc.$id,
          id: userDoc.$id
        }
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  getMe: async () => {
    try {
      const userAccount = await account.get();
      const users = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        [Query.equal('email', userAccount.email)]
      );
      
      if (users.documents.length === 0) {
        throw new Error('User not found');
      }
      
      return {
        ...users.documents[0],
        $id: users.documents[0].$id,
        id: users.documents[0].$id
      };
    } catch (error) {
      handleError(error);
    }
  }
};

// Posts API
export const postsAPI = {
  getAll: async (params = {}) => {
    try {
      const queries = [];
      
      if (params.category && params.category !== 'all') {
        queries.push(Query.equal('category', params.category));
      }
      
      if (params.district) {
        queries.push(Query.equal('district', params.district));
      }
      
      queries.push(Query.equal('isActive', true));
      queries.push(Query.orderDesc('$createdAt'));
      
      if (params.limit) {
        queries.push(Query.limit(params.limit));
      }
      
      if (params.offset) {
        queries.push(Query.offset(params.offset));
      }
      
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.posts,
        queries
      );
      
      // Fetch user data for each post
      const postsWithUsers = await Promise.all(
        response.documents.map(async (post) => {
          try {
            // Get user data from users collection using userId (document ID)
            const userData = await databases.getDocument(
              APPWRITE_CONFIG.databaseId,
              APPWRITE_CONFIG.collections.users,
              post.userId
            ).catch(() => null);
            
            return {
              ...post,
              id: post.$id,
              createdAt: post.$createdAt,
              profiles: userData ? {
                username: userData.username,
                avatarUrl: userData.avatarUrl,
                level: userData.level,
                points: userData.points
              } : null
            };
          } catch (error) {
            // If user not found, return post without user data
            return {
              ...post,
              id: post.$id,
              createdAt: post.$createdAt,
              profiles: null
            };
          }
        })
      );
      
      return {
        posts: postsWithUsers,
        total: response.total
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  getOne: async (id) => {
    try {
      const post = await databases.getDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.posts,
        id
      );
      
      // Get user data
      let userData = null;
      try {
        userData = await databases.getDocument(
          APPWRITE_CONFIG.databaseId,
          APPWRITE_CONFIG.collections.users,
          post.userId
        );
      } catch (e) {
        // User not found
      }
      
      // Increment view count
      await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.posts,
        id,
        {
          viewCount: (post.viewCount || 0) + 1
        }
      );
      
      return {
        ...post,
        id: post.$id,
        createdAt: post.$createdAt,
        profiles: userData ? {
          username: userData.username,
          avatarUrl: userData.avatarUrl,
          level: userData.level,
          points: userData.points
        } : null
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  create: async (data) => {
    try {
      const accountId = await getCurrentUserId();
      
      // Get user document ID from users collection
      const accountInfo = await account.get();
      const users = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        [Query.equal('email', accountInfo.email)]
      );
      
      if (users.documents.length === 0) {
        throw new Error('User document not found');
      }
      
      const userDocId = users.documents[0].$id;
      
      const post = await databases.createDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.posts,
        ID.unique(),
        {
          userId: userDocId,  // Use document ID, not account ID
          category: data.category,
          description: data.description,
          latitude: data.latitude,
          longitude: data.longitude,
          address: data.address || '',
          district: data.district || '',
          mediaUrls: data.mediaUrls || [],
          isActive: true,
          viewCount: 0
        },
        [
          'read("any")',  // Anyone can read
          'update("user:' + accountId + '")',  // Only creator can update
          'delete("user:' + accountId + '")'   // Only creator can delete
        ]
      );
      
      // Add points for creating a post
      addPointsToUser(userDocId, POINTS_CONFIG.POST).catch(err => {
        console.error('Error adding points for post:', err);
      });
      
      return post;
    } catch (error) {
      handleError(error);
    }
  },
  
  update: async (id, data) => {
    try {
      const updateData = { ...data };
      updateData.isEdited = true;
      updateData.editedAt = new Date().toISOString();
      
      return await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.posts,
        id,
        updateData
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  delete: async (id) => {
    try {
      await databases.deleteDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.posts,
        id
      );
      return { success: true };
    } catch (error) {
      handleError(error);
    }
  }
};

// Comments API
export const commentsAPI = {
  getByPost: async (postId) => {
    try {
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.comments,
        [
          Query.equal('postId', postId),
          Query.equal('isActive', true),
          Query.orderAsc('$createdAt')
        ]
      );
      
      // Map $id to id and $createdAt to createdAt for compatibility
      return response.documents.map(comment => ({
        ...comment,
        id: comment.$id,
        createdAt: comment.$createdAt
      }));
    } catch (error) {
      handleError(error);
    }
  },
  
  create: async (data) => {
    try {
      const accountId = await getCurrentUserId();
      
      // Get user document ID from users collection
      const accountInfo = await account.get();
      const users = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        [Query.equal('email', accountInfo.email)]
      );
      
      if (users.documents.length === 0) {
        throw new Error('User document not found');
      }
      
      const userDocId = users.documents[0].$id;
      
      const comment = await databases.createDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.comments,
        ID.unique(),
        {
          postId: data.postId,
          userId: userDocId,  // Use document ID, not account ID
          parentCommentId: data.parentCommentId || null,
          content: data.content,
          mediaUrls: data.mediaUrls || [],
          isActive: true
        }
      );
      
      // Add points for creating a comment
      addPointsToUser(userDocId, POINTS_CONFIG.COMMENT).catch(err => {
        console.error('Error adding points for comment:', err);
      });
      
      return comment;
    } catch (error) {
      handleError(error);
    }
  },
  
  delete: async (id) => {
    try {
      await databases.deleteDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.comments,
        id
      );
      return { success: true };
    } catch (error) {
      handleError(error);
    }
  }
};

// Media API - Using Appwrite Storage
export const mediaAPI = {
  upload: async (file, onProgress, bucketType = 'posts') => {
    try {
      const fileId = ID.unique();
      // Determine which bucket to use
      const bucketId = bucketType === 'ads' 
        ? APPWRITE_CONFIG.storage.ads 
        : bucketType === 'avatars'
        ? APPWRITE_CONFIG.storage.avatars
        : APPWRITE_CONFIG.storage.posts;
      
      const response = await storage.createFile(
        bucketId,
        fileId,
        file,
        undefined,
        onProgress ? (progress) => {
          onProgress(Math.round((progress.chunksUploaded / progress.chunksTotal) * 100));
        } : undefined
      );
      
      return {
        fileId: response.$id,
        url: storage.getFileView(bucketId, response.$id).href
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  getFilePreview: (fileId, bucketType = 'posts') => {
    if (!fileId) return null;
    
    // Determine which bucket to use
    let bucketId;
    if (bucketType === 'ads') {
      bucketId = APPWRITE_CONFIG.storage.ads;
    } else if (bucketType === 'avatars') {
      bucketId = APPWRITE_CONFIG.storage.avatars;
    } else {
      bucketId = APPWRITE_CONFIG.storage.posts;
    }
    
    // For posts, try legacy 'media' bucket first (for old files)
    // New files will be in 'posts' bucket
    if (bucketType === 'posts' && APPWRITE_CONFIG.legacyStorageId) {
      // Return URL for legacy bucket first, browser will handle 404 if not found
      return storage.getFileView(APPWRITE_CONFIG.legacyStorageId, fileId).href;
    }
    
    return storage.getFileView(bucketId, fileId).href;
  },
  
  // Async function to find file in any bucket
  findFileUrl: async (fileId, bucketType = 'posts') => {
    if (!fileId) return null;
    
    // Determine primary bucket
    let primaryBucket;
    if (bucketType === 'ads') {
      primaryBucket = APPWRITE_CONFIG.storage.ads;
    } else if (bucketType === 'avatars') {
      primaryBucket = APPWRITE_CONFIG.storage.avatars;
    } else {
      primaryBucket = APPWRITE_CONFIG.storage.posts;
    }
    
    // List of buckets to try in order
    const bucketsToTry = [primaryBucket];
    if (bucketType === 'posts' && APPWRITE_CONFIG.legacyStorageId) {
      bucketsToTry.push(APPWRITE_CONFIG.legacyStorageId);
    }
    if (APPWRITE_CONFIG.storageId && !bucketsToTry.includes(APPWRITE_CONFIG.storageId)) {
      bucketsToTry.push(APPWRITE_CONFIG.storageId);
    }
    
    // Try each bucket
    for (const bucketId of bucketsToTry) {
      try {
        await storage.getFile(bucketId, fileId);
        // File exists, return URL
        return storage.getFileView(bucketId, fileId).href;
      } catch (error) {
        // File not in this bucket, try next
        continue;
      }
    }
    
    // File not found in any bucket, return primary bucket URL anyway (browser will show 404)
    return storage.getFileView(primaryBucket, fileId).href;
  },
  
  getUrl: (fileId, bucketType = 'posts') => {
    if (!fileId) return '';
    
    // Determine which bucket to use
    let bucketId;
    if (bucketType === 'ads') {
      bucketId = APPWRITE_CONFIG.storage.ads;
    } else if (bucketType === 'avatars') {
      bucketId = APPWRITE_CONFIG.storage.avatars;
    } else {
      bucketId = APPWRITE_CONFIG.storage.posts;
    }
    
    // For posts, try legacy 'media' bucket first (for old files)
    // New files will be in 'posts' bucket
    if (bucketType === 'posts' && APPWRITE_CONFIG.legacyStorageId) {
      // Return URL for legacy bucket first, browser will handle 404 if not found
      return storage.getFileView(APPWRITE_CONFIG.legacyStorageId, fileId).href;
    }
    
    return storage.getFileView(bucketId, fileId).href;
  },
  
  getInfo: async (fileId, bucketType = 'posts') => {
    if (!fileId) return null;
    
    // Determine primary bucket
    let primaryBucket;
    if (bucketType === 'ads') {
      primaryBucket = APPWRITE_CONFIG.storage.ads;
    } else if (bucketType === 'avatars') {
      primaryBucket = APPWRITE_CONFIG.storage.avatars;
    } else {
      primaryBucket = APPWRITE_CONFIG.storage.posts;
    }
    
    // List of buckets to try in order
    const bucketsToTry = [primaryBucket];
    if (bucketType === 'posts' && APPWRITE_CONFIG.legacyStorageId) {
      bucketsToTry.push(APPWRITE_CONFIG.legacyStorageId);
    }
    if (APPWRITE_CONFIG.storageId && !bucketsToTry.includes(APPWRITE_CONFIG.storageId)) {
      bucketsToTry.push(APPWRITE_CONFIG.storageId);
    }
    
    // Try each bucket
    for (const bucketId of bucketsToTry) {
      try {
        const file = await storage.getFile(bucketId, fileId);
        return file;
      } catch (error) {
        // File not in this bucket, try next
        continue;
      }
    }
    
    // File not found in any bucket
    throw new Error(`File ${fileId} not found in any bucket`);
  }
};

// Ads API
export const adsAPI = {
  getAll: async (params = {}) => {
    try {
      const queries = [Query.equal('isActive', true), Query.equal('status', 'approved')];
      
      if (params.district) {
        queries.push(
          Query.or([
            Query.equal('targetType', 'national'),
            Query.and([
              Query.equal('targetType', 'district'),
              Query.equal('targetDistrict', params.district)
            ])
          ])
        );
      } else {
        queries.push(Query.equal('targetType', 'national'));
      }
      
      queries.push(Query.orderDesc('$createdAt'));
      
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        queries
      );
      
      return response.documents;
    } catch (error) {
      handleError(error);
    }
  },
  
  create: async (data) => {
    try {
      const userId = await getCurrentUserId();
      
      return await databases.createDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        ID.unique(),
        {
          userId,
          title: data.title,
          description: data.description || '',
          imageUrl: data.imageUrl || '',
          linkUrl: data.linkUrl,
          advertiserName: data.advertiserName,
          advertiserEmail: data.advertiserEmail,
          targetType: data.targetType || 'national',
          targetDistrict: data.targetDistrict || '',
          status: 'pending',
          isActive: false,
          totalImpressions: 0,
          totalClicks: 0,
          spentBudget: 0
        }
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  getMyAds: async () => {
    try {
      const userId = await getCurrentUserId();
      
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        [
          Query.equal('userId', userId),
          Query.orderDesc('$createdAt')
        ]
      );
      
      return response.documents;
    } catch (error) {
      handleError(error);
    }
  },
  
  getStats: async (id) => {
    try {
      const ad = await databases.getDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        id
      );
      
      return {
        totalImpressions: ad.totalImpressions || 0,
        totalClicks: ad.totalClicks || 0
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  recordImpression: async (id, data) => {
    try {
      // Create impression record
      await databases.createDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.adImpressions,
        ID.unique(),
        {
          adId: id,
          ...data
        }
      );
      
      // Update ad impression count
      const ad = await databases.getDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        id
      );
      
      await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        id,
        {
          totalImpressions: (ad.totalImpressions || 0) + 1
        }
      );
      
      return { success: true };
    } catch (error) {
      handleError(error);
    }
  },
  
  recordClick: async (id, data) => {
    try {
      // Update ad click count
      const ad = await databases.getDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        id
      );
      
      await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        id,
        {
          totalClicks: (ad.totalClicks || 0) + 1
        }
      );
      
      return { success: true };
    } catch (error) {
      handleError(error);
    }
  }
};

// Users API
export const usersAPI = {
  getMe: async () => {
    try {
      return await authAPI.getMe();
    } catch (error) {
      handleError(error);
    }
  },
  
  getById: async (id) => {
    try {
      const user = await databases.getDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        id
      );
      
      // Get user statistics
      const [posts, comments, reactions] = await Promise.all([
        databases.listDocuments(
          APPWRITE_CONFIG.databaseId,
          APPWRITE_CONFIG.collections.posts,
          [Query.equal('userId', id)]
        ).catch(() => ({ total: 0 })),
        databases.listDocuments(
          APPWRITE_CONFIG.databaseId,
          APPWRITE_CONFIG.collections.comments,
          [Query.equal('userId', id)]
        ).catch(() => ({ total: 0 })),
        databases.listDocuments(
          APPWRITE_CONFIG.databaseId,
          APPWRITE_CONFIG.collections.reactions,
          [Query.equal('userId', id)]
        ).catch(() => ({ total: 0 }))
      ]);
      
      return {
        ...user,
        $id: user.$id,
        id: user.$id,
        stats: {
          postsCount: posts.total || 0,
          commentsCount: comments.total || 0,
          reactionsGiven: reactions.total || 0
        }
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  update: async (data) => {
    try {
      const userId = await getCurrentUserId();
      
      const users = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        [Query.equal('email', (await account.get()).email)]
      );
      
      if (users.documents.length === 0) {
        throw new Error('User not found');
      }
      
      return await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        users.documents[0].$id,
        data
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  updateProfile: async (data) => {
    return usersAPI.update(data);
  },
  
  uploadAvatar: async (file) => {
    try {
      const fileId = ID.unique();
      
      // Upload file to avatars bucket
      await storage.createFile(
        APPWRITE_CONFIG.storage.avatars,
        fileId,
        file
      );
      
      // Get file preview URL
      const avatarUrl = storage.getFilePreview(
        APPWRITE_CONFIG.storage.avatars,
        fileId
      );
      
      // Update user document with avatar URL
      await usersAPI.update({ avatarUrl });
      
      return { avatarUrl };
    } catch (error) {
      handleError(error);
    }
  },
  
  applyModerator: async (data) => {
    try {
      const userId = await getCurrentUserId();
      
      return await databases.createDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.moderatorApplications,
        ID.unique(),
        {
          userId,
          ...data,
          status: 'pending'
        }
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  getModeratorApplication: async () => {
    try {
      const userId = await getCurrentUserId();
      
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.moderatorApplications,
        [Query.equal('userId', userId)]
      );
      
      return response.documents[0] || null;
    } catch (error) {
      handleError(error);
    }
  }
};

// Subscriptions API
export const subscriptionsAPI = {
  getMe: async () => {
    try {
      const userId = await getCurrentUserId();
      
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.subscriptions,
        [Query.equal('userId', userId)]
      );
      
      return response.documents[0] || null;
    } catch (error) {
      handleError(error);
    }
  },
  
  create: async (data) => {
    try {
      const userId = await getCurrentUserId();
      
      return await databases.createDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.subscriptions,
        ID.unique(),
        {
          userId,
          planType: data.planType || 'premium',
          status: 'active',
          startedAt: new Date().toISOString(),
          expiresAt: data.expiresAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          autoRenew: data.autoRenew || false
        }
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  cancel: async () => {
    try {
      const subscription = await subscriptionsAPI.getMe();
      if (!subscription) {
        throw new Error('No subscription found');
      }
      
      return await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.subscriptions,
        subscription.$id,
        {
          status: 'cancelled',
          cancelledAt: new Date().toISOString()
        }
      );
    } catch (error) {
      handleError(error);
    }
  }
};

// Reports API
export const reportsAPI = {
  create: async (data) => {
    try {
      const userId = await getCurrentUserId();
      
      return await databases.createDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.reports,
        ID.unique(),
        {
          reportedBy: userId,
          reportType: data.reportType,
          reportedItemId: data.reportedItemId,
          reason: data.reason,
          description: data.description || '',
          status: 'pending'
        }
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  getPending: async () => {
    try {
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.reports,
        [
          Query.equal('status', 'pending'),
          Query.orderDesc('$createdAt')
        ]
      );
      
      // Fetch user data for each report
      const reportsWithUsers = await Promise.all(
        response.documents.map(async (report) => {
          try {
            const reportedByUser = await databases.getDocument(
              APPWRITE_CONFIG.databaseId,
              APPWRITE_CONFIG.collections.users,
              report.reportedBy
            );
            return {
              ...report,
              id: report.$id,
              createdAt: report.$createdAt,
              reportedBy: {
                id: reportedByUser.$id,
                username: reportedByUser.username,
                email: reportedByUser.email
              }
            };
          } catch (e) {
            return {
              ...report,
              id: report.$id,
              createdAt: report.$createdAt,
              reportedBy: { id: report.reportedBy, username: 'Anónimo', email: 'N/A' }
            };
          }
        })
      );
      
      return reportsWithUsers;
    } catch (error) {
      handleError(error);
    }
  }
};

// Reactions API
export const reactionsAPI = {
  get: async (targetType, targetId) => {
    try {
      // Validate parameters
      if (!targetType || !targetId) {
        return [];
      }
      
      const queries = [
        Query.equal('targetType', targetType),
        Query.equal('targetId', targetId)
      ];
      
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.reactions,
        queries
      );
      
      return response.documents;
    } catch (error) {
      handleError(error);
    }
  },
  
  add: async (targetType, targetId, reactionType) => {
    try {
      const accountId = await getCurrentUserId();
      
      // Get user document ID from users collection
      const accountInfo = await account.get();
      const users = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        [Query.equal('email', accountInfo.email)]
      );
      
      if (users.documents.length === 0) {
        throw new Error('User document not found');
      }
      
      const userDocId = users.documents[0].$id;
      
      // Check if reaction already exists (using account ID for backward compatibility)
      const existing = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.reactions,
        [
          Query.equal('userId', userDocId),
          Query.equal('targetType', targetType),
          Query.equal('targetId', targetId)
        ]
      );
      
      if (existing.documents.length > 0) {
        // Update existing reaction (no points for update)
        return await databases.updateDocument(
          APPWRITE_CONFIG.databaseId,
          APPWRITE_CONFIG.collections.reactions,
          existing.documents[0].$id,
          { reactionType }
        );
      }
      
      // Create new reaction
      const reaction = await databases.createDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.reactions,
        ID.unique(),
        {
          userId: userDocId,  // Use document ID, not account ID
          targetType,
          targetId,
          reactionType
        }
      );
      
      // Add points for creating a reaction (only for new reactions)
      addPointsToUser(userDocId, POINTS_CONFIG.REACTION).catch(err => {
        console.error('Error adding points for reaction:', err);
      });
      
      return reaction;
    } catch (error) {
      handleError(error);
    }
  },
  
  remove: async (targetType, targetId) => {
    try {
      const userId = await getCurrentUserId();
      
      const existing = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.reactions,
        [
          Query.equal('userId', userId),
          Query.equal('targetType', targetType),
          Query.equal('targetId', targetId)
        ]
      );
      
      if (existing.documents.length > 0) {
        await databases.deleteDocument(
          APPWRITE_CONFIG.databaseId,
          APPWRITE_CONFIG.collections.reactions,
          existing.documents[0].$id
        );
      }
      
      return { success: true };
    } catch (error) {
      handleError(error);
    }
  }
};

// Admin API
export const adminAPI = {
  getStats: async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayISO = today.toISOString();
      
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      weekAgo.setHours(0, 0, 0, 0);
      const weekAgoISO = weekAgo.toISOString();
      
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      monthAgo.setHours(0, 0, 0, 0);
      const monthAgoISO = monthAgo.toISOString();
      
      const [posts, users, ads, reports, comments, reactions, moderators] = await Promise.all([
        databases.listDocuments(APPWRITE_CONFIG.databaseId, APPWRITE_CONFIG.collections.posts),
        databases.listDocuments(APPWRITE_CONFIG.databaseId, APPWRITE_CONFIG.collections.users),
        databases.listDocuments(APPWRITE_CONFIG.databaseId, APPWRITE_CONFIG.collections.ads),
        databases.listDocuments(APPWRITE_CONFIG.databaseId, APPWRITE_CONFIG.collections.reports, [
          Query.equal('status', 'pending')
        ]),
        databases.listDocuments(APPWRITE_CONFIG.databaseId, APPWRITE_CONFIG.collections.comments),
        databases.listDocuments(APPWRITE_CONFIG.databaseId, APPWRITE_CONFIG.collections.reactions),
        databases.listDocuments(APPWRITE_CONFIG.databaseId, APPWRITE_CONFIG.collections.users, [
          Query.equal('role', 'moderator')
        ])
      ]);
      
      // Calculate today's stats
      const postsToday = posts.documents.filter(p => {
        const createdAt = new Date(p.$createdAt);
        return createdAt >= today;
      }).length;
      
      const commentsToday = comments.documents.filter(c => {
        const createdAt = new Date(c.$createdAt);
        return createdAt >= today;
      }).length;
      
      const reactionsToday = reactions.documents.filter(r => {
        const createdAt = new Date(r.$createdAt);
        return createdAt >= today;
      }).length;
      
      // Calculate this week's stats
      const postsThisWeek = posts.documents.filter(p => {
        const createdAt = new Date(p.$createdAt);
        return createdAt >= weekAgo;
      }).length;
      
      // Calculate this month's stats
      const postsThisMonth = posts.documents.filter(p => {
        const createdAt = new Date(p.$createdAt);
        return createdAt >= monthAgo;
      }).length;
      
      // Active users in last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const activeUsers30d = users.documents.filter(u => {
        if (!u.lastLogin) return false;
        const lastLogin = new Date(u.lastLogin);
        return lastLogin >= thirtyDaysAgo;
      }).length;
      
      // Premium users
      const premiumUsers = users.documents.filter(u => u.subscriptionPlan === 'premium').length;
      
      // Pending ads
      const pendingAds = ads.documents.filter(a => a.status === 'pending').length;
      
      return {
        totalPosts: posts.total,
        totalUsers: users.total,
        totalAds: ads.total,
        totalComments: comments.total,
        totalReactions: reactions.total,
        pendingReports: reports.total,
        pendingAds: pendingAds,
        postsToday: postsToday,
        postsThisWeek: postsThisWeek,
        postsThisMonth: postsThisMonth,
        commentsToday: commentsToday,
        reactionsToday: reactionsToday,
        activeUsers30d: activeUsers30d,
        premiumUsers: premiumUsers,
        moderatorsCount: moderators.total
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  getModerators: async (params = {}) => {
    try {
      const queries = [Query.equal('role', 'moderator')];
      
      if (params.limit) {
        queries.push(Query.limit(params.limit));
      }
      
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        queries
      );
      
      return {
        moderators: response.documents,
        total: response.total
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  getModeratorApplications: async () => {
    try {
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.moderatorApplications,
        [Query.equal('status', 'pending'), Query.orderDesc('$createdAt')]
      );
      
      // Fetch user data for each application
      const applicationsWithUsers = await Promise.all(
        response.documents.map(async (app) => {
          try {
            const user = await databases.getDocument(
              APPWRITE_CONFIG.databaseId,
              APPWRITE_CONFIG.collections.users,
              app.userId
            );
            return {
              ...app,
              id: app.$id,
              _id: app.$id,
              createdAt: app.$createdAt,
              userId: {
                id: user.$id,
                username: user.username,
                email: user.email
              }
            };
          } catch (e) {
            return {
              ...app,
              id: app.$id,
              _id: app.$id,
              createdAt: app.$createdAt,
              userId: { id: app.userId, username: 'Anónimo', email: 'N/A' }
            };
          }
        })
      );
      
      return applicationsWithUsers;
    } catch (error) {
      handleError(error);
    }
  },
  
  approveModeratorApplication: async (id) => {
    try {
      const application = await databases.getDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.moderatorApplications,
        id
      );
      
      // Update application status
      await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.moderatorApplications,
        id,
        { status: 'approved' }
      );
      
      // Update user role and districtModerator
      await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        application.userId,
        { 
          role: 'moderator',
          districtModerator: application.district || null
        }
      );
      
      return { success: true };
    } catch (error) {
      handleError(error);
    }
  },
  
  rejectModeratorApplication: async (id, reason) => {
    try {
      return await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.moderatorApplications,
        id,
        {
          status: 'rejected',
          rejectionReason: reason
        }
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  getPendingAds: async () => {
    try {
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        [Query.equal('status', 'pending'), Query.orderDesc('$createdAt')]
      );
      
      return response.documents;
    } catch (error) {
      handleError(error);
    }
  },
  
  getAds: async (params = {}) => {
    try {
      const queries = [];
      
      if (params.status) {
        queries.push(Query.equal('status', params.status));
      }
      
      if (params.district) {
        queries.push(Query.equal('targetDistrict', params.district));
      }
      
      queries.push(Query.orderDesc('$createdAt'));
      
      if (params.limit) {
        queries.push(Query.limit(params.limit));
      }
      
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        queries
      );
      
      return {
        ads: response.documents,
        total: response.total
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  getAd: async (id) => {
    try {
      return await databases.getDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        id
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  approveAd: async (id) => {
    try {
      const userId = await getCurrentUserId();
      
      return await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        id,
        {
          status: 'approved',
          isActive: true,
          approvedBy: userId,
          approvedAt: new Date().toISOString()
        }
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  rejectAd: async (id, reason) => {
    try {
      return await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        id,
        {
          status: 'rejected',
          rejectionReason: reason
        }
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  updateAd: async (id, data) => {
    try {
      return await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        id,
        data
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  deleteAd: async (id) => {
    try {
      await databases.deleteDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.ads,
        id
      );
      return { success: true };
    } catch (error) {
      handleError(error);
    }
  },
  
  getReportedPosts: async () => {
    try {
      const reports = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.reports,
        [
          Query.equal('reportType', 'post'),
          Query.orderDesc('$createdAt')
        ]
      );
      
      // Fetch user data for each report
      const reportsWithUsers = await Promise.all(
        reports.documents.map(async (report) => {
          try {
            const reportedByUser = await databases.getDocument(
              APPWRITE_CONFIG.databaseId,
              APPWRITE_CONFIG.collections.users,
              report.reportedBy
            );
            return {
              ...report,
              id: report.$id,
              _id: report.$id,
              createdAt: report.$createdAt,
              reportedBy: {
                id: reportedByUser.$id,
                username: reportedByUser.username,
                email: reportedByUser.email
              }
            };
          } catch (e) {
            return {
              ...report,
              id: report.$id,
              _id: report.$id,
              createdAt: report.$createdAt,
              reportedBy: { id: report.reportedBy, username: 'Anónimo', email: 'N/A' }
            };
          }
        })
      );
      
      return reportsWithUsers;
    } catch (error) {
      handleError(error);
    }
  },
  
  getPosts: async (params = {}) => {
    try {
      const queries = [];
      
      if (params.category && params.category !== 'all') {
        queries.push(Query.equal('category', params.category));
      }
      
      if (params.isActive !== undefined && params.isActive !== '') {
        queries.push(Query.equal('isActive', params.isActive === 'true'));
      }
      
      if (params.district) {
        queries.push(Query.equal('district', params.district));
      }
      
      const sortBy = params.sortBy || '$createdAt';
      const sortOrder = params.sortOrder || 'DESC';
      queries.push(sortOrder === 'DESC' ? Query.orderDesc(sortBy) : Query.orderAsc(sortBy));
      
      if (params.limit) {
        queries.push(Query.limit(params.limit));
      }
      
      if (params.offset) {
        queries.push(Query.offset(params.offset));
      }
      
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.posts,
        queries
      );
      
      // Filter by search if provided (client-side filtering)
      let filteredPosts = response.documents;
      if (params.search) {
        const searchLower = params.search.toLowerCase();
        filteredPosts = filteredPosts.filter(post => 
          (post.description && post.description.toLowerCase().includes(searchLower)) ||
          (post.title && post.title.toLowerCase().includes(searchLower))
        );
      }
      
      // Fetch user data for each post
      const postsWithUsers = await Promise.all(
        filteredPosts.map(async (post) => {
          try {
            const user = await databases.getDocument(
              APPWRITE_CONFIG.databaseId,
              APPWRITE_CONFIG.collections.users,
              post.userId
            );
            return {
              ...post,
              id: post.$id,
              _id: post.$id,
              userId: {
                id: user.$id,
                username: user.username,
                email: user.email
              }
            };
          } catch (e) {
            return {
              ...post,
              id: post.$id,
              _id: post.$id,
              userId: { id: post.userId, username: 'Anónimo', email: 'N/A' }
            };
          }
        })
      );
      
      return {
        posts: postsWithUsers,
        total: filteredPosts.length
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  getPost: async (id) => {
    try {
      return await databases.getDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.posts,
        id
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  updatePost: async (id, data) => {
    try {
      const userId = await getCurrentUserId();
      
      return await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.posts,
        id,
        {
          ...data,
          isEdited: true,
          editedBy: userId,
          editedAt: new Date().toISOString()
        }
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  reviewReport: async (id, status) => {
    try {
      const userId = await getCurrentUserId();
      
      return await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.reports,
        id,
        {
          status,
          reviewedBy: userId,
          reviewedAt: new Date().toISOString()
        }
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  deletePost: async (id) => {
    try {
      await databases.deleteDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.posts,
        id
      );
      return { success: true };
    } catch (error) {
      handleError(error);
    }
  },
  
  removePost: async (id, reason) => {
    try {
      const userId = await getCurrentUserId();
      
      return await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.posts,
        id,
        {
          isActive: false,
          removedBy: userId,
          removalReason: reason,
          removedAt: new Date().toISOString()
        }
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  getComments: async (params = {}) => {
    try {
      const queries = [];
      
      if (params.postId) {
        queries.push(Query.equal('postId', params.postId));
      }
      
      if (params.isActive !== undefined) {
        queries.push(Query.equal('isActive', params.isActive));
      }
      
      queries.push(Query.orderDesc('$createdAt'));
      
      if (params.limit) {
        queries.push(Query.limit(params.limit));
      }
      
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.comments,
        queries
      );
      
      return response.documents;
    } catch (error) {
      handleError(error);
    }
  },
  
  getComment: async (id) => {
    try {
      return await databases.getDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.comments,
        id
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  updateComment: async (id, data) => {
    try {
      const userId = await getCurrentUserId();
      
      return await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.comments,
        id,
        {
          ...data,
          isEdited: true,
          editedBy: userId,
          editedAt: new Date().toISOString()
        }
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  removeComment: async (id, reason) => {
    try {
      const userId = await getCurrentUserId();
      
      return await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.comments,
        id,
        {
          isActive: false,
          removedBy: userId,
          removalReason: reason,
          removedAt: new Date().toISOString()
        }
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  getUsers: async (params = {}) => {
    try {
      const queries = [];
      
      if (params.role) {
        queries.push(Query.equal('role', params.role));
      }
      
      queries.push(Query.orderDesc('$createdAt'));
      
      if (params.limit) {
        queries.push(Query.limit(params.limit));
      }
      
      if (params.offset) {
        queries.push(Query.offset(params.offset));
      }
      
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        queries
      );
      
      // Filter by search if provided (client-side filtering for now)
      let filteredUsers = response.documents;
      if (params.search) {
        const searchLower = params.search.toLowerCase();
        filteredUsers = filteredUsers.filter(user => 
          (user.username && user.username.toLowerCase().includes(searchLower)) ||
          (user.email && user.email.toLowerCase().includes(searchLower))
        );
      }
      
      // Map documents to include id and createdAt for compatibility
      const users = filteredUsers.map(user => ({
        ...user,
        id: user.$id,
        createdAt: user.$createdAt
      }));
      
      return {
        users: users,
        total: filteredUsers.length,
        totalPages: Math.ceil(filteredUsers.length / (params.limit || 50))
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  getUser: async (id) => {
    try {
      const user = await databases.getDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        id
      );
      
      // Get user statistics
      const [posts, comments, reactions] = await Promise.all([
        databases.listDocuments(
          APPWRITE_CONFIG.databaseId,
          APPWRITE_CONFIG.collections.posts,
          [Query.equal('userId', user.$id)]
        ).catch(() => ({ total: 0 })),
        databases.listDocuments(
          APPWRITE_CONFIG.databaseId,
          APPWRITE_CONFIG.collections.comments,
          [Query.equal('userId', user.$id)]
        ).catch(() => ({ total: 0 })),
        databases.listDocuments(
          APPWRITE_CONFIG.databaseId,
          APPWRITE_CONFIG.collections.reactions,
          [Query.equal('userId', user.$id)]
        ).catch(() => ({ total: 0 }))
      ]);
      
      return {
        ...user,
        id: user.$id,
        createdAt: user.$createdAt,
        stats: {
          postsCount: posts.total || 0,
          commentsCount: comments.total || 0,
          reactionsGiven: reactions.total || 0
        }
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  updateUser: async (id, data) => {
    try {
      return await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        id,
        data
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  removeUserAvatar: async (userId) => {
    try {
      // Get user to find avatar file ID
      const user = await databases.getDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        userId
      );
      
      if (user.avatarUrl) {
        // Extract file ID from avatar URL
        // URL format: https://appwrite.wiot.network/v1/storage/buckets/avatars/files/{fileId}/preview?project=opstop
        const urlMatch = user.avatarUrl.match(/\/files\/([^\/]+)\//);
        if (urlMatch && urlMatch[1]) {
          const fileId = urlMatch[1];
          
          // Try to delete from avatars bucket
          try {
            await storage.deleteFile(APPWRITE_CONFIG.storage.avatars, fileId);
          } catch (deleteError) {
            // If file doesn't exist or is in legacy bucket, continue
            console.warn('Could not delete avatar file:', deleteError);
          }
        }
      }
      
      // Update user to remove avatarUrl
      await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        userId,
        { avatarUrl: null }
      );
      
      return { success: true };
    } catch (error) {
      handleError(error);
    }
  },
  
  deleteUser: async (id) => {
    try {
      await databases.deleteDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.users,
        id
      );
      return { success: true };
    } catch (error) {
      handleError(error);
    }
  },
  
  getSubscriptions: async (params = {}) => {
    try {
      const queries = [];
      
      if (params.status) {
        queries.push(Query.equal('status', params.status));
      }
      
      queries.push(Query.orderDesc('$createdAt'));
      
      if (params.limit) {
        queries.push(Query.limit(params.limit));
      }
      
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.subscriptions,
        queries
      );
      
      // Fetch user data for each subscription
      const subscriptionsWithUsers = await Promise.all(
        response.documents.map(async (sub) => {
          try {
            const user = await databases.getDocument(
              APPWRITE_CONFIG.databaseId,
              APPWRITE_CONFIG.collections.users,
              sub.userId
            );
            return {
              ...sub,
              id: sub.$id,
              createdAt: sub.$createdAt,
              userId: {
                id: user.$id,
                username: user.username,
                email: user.email
              },
              planType: sub.planType || 'free'
            };
          } catch (e) {
            return {
              ...sub,
              id: sub.$id,
              createdAt: sub.$createdAt,
              userId: { id: sub.userId, username: 'N/A', email: 'N/A' },
              planType: sub.planType || 'free'
            };
          }
        })
      );
      
      return {
        subscriptions: subscriptionsWithUsers,
        total: response.total
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  updateSubscription: async (id, data) => {
    try {
      return await databases.updateDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.subscriptions,
        id,
        data
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  createSubscription: async (data) => {
    try {
      return await databases.createDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.subscriptions,
        ID.unique(),
        data
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  getVisitsStats: async (params = {}) => {
    try {
      const queries = [];
      
      if (params.startDate) {
        queries.push(Query.greaterThanEqual('$createdAt', params.startDate));
      }
      
      if (params.endDate) {
        queries.push(Query.lessThanEqual('$createdAt', params.endDate));
      }
      
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.siteAnalytics,
        queries
      );
      
      return {
        totalVisits: response.total,
        visits: response.documents
      };
    } catch (error) {
      handleError(error);
    }
  },
  
  createTestReports: async () => {
    // This is a test function, can be implemented if needed
    return { success: true };
  },
  
  // Helper methods for AdminPostModal
  getPostReactions: async (postId) => {
    try {
      const reactions = await reactionsAPI.get('post', postId);
      
      // Group by reaction type
      const counts = {};
      reactions.forEach(r => {
        counts[r.reactionType] = (counts[r.reactionType] || 0) + 1;
      });
      
      return {
        counts,
        total: reactions.length,
        users: reactions
      };
    } catch (error) {
      return { counts: {}, total: 0, users: [] };
    }
  },
  
  getPostComments: async (postId) => {
    try {
      return await commentsAPI.getByPost(postId);
    } catch (error) {
      return [];
    }
  },
  
  getPostStats: async (postId) => {
    try {
      const post = await databases.getDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.posts,
        postId
      );
      
      // Get post views
      const views = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.postViews,
        [Query.equal('postId', postId)]
      );
      
      // Get reactions
      const reactions = await reactionsAPI.get('post', postId);
      
      // Group views by user
      const viewedByUsers = [];
      const viewsByDistrict = {};
      const uniqueUserIds = new Set();
      
      // Get unique user IDs
      views.documents.forEach(view => {
        if (view.userId) {
          uniqueUserIds.add(view.userId);
        }
      });
      
      // Fetch user info for all unique users
      const userPromises = Array.from(uniqueUserIds).map(async (userId) => {
        try {
          const user = await databases.getDocument(
            APPWRITE_CONFIG.databaseId,
            APPWRITE_CONFIG.collections.users,
            userId
          );
          const view = views.documents.find(v => v.userId === userId);
          return {
            username: user.username,
            viewedAt: view?.timestamp || view?.createdAt
          };
        } catch (e) {
          return null;
        }
      });
      
      const userResults = await Promise.all(userPromises);
      viewedByUsers.push(...userResults.filter(u => u !== null));
      
      // Group reactions by type and user
      const reactedByUsers = {};
      const reactionUserPromises = reactions.map(async (r) => {
        try {
          const user = await databases.getDocument(
            APPWRITE_CONFIG.databaseId,
            APPWRITE_CONFIG.collections.users,
            r.userId
          );
          return {
            reactionType: r.reactionType,
            username: user.username
          };
        } catch (e) {
          return null;
        }
      });
      
      const reactionUsers = await Promise.all(reactionUserPromises);
      reactionUsers.forEach(ru => {
        if (ru) {
          if (!reactedByUsers[ru.reactionType]) {
            reactedByUsers[ru.reactionType] = [];
          }
          reactedByUsers[ru.reactionType].push({
            username: ru.username
          });
        }
      });
      
      return {
        viewCount: post.viewCount || 0,
        uniqueViewers: uniqueUserIds.size,
        viewsByDistrict: viewsByDistrict,
        viewedByUsers: viewedByUsers,
        reactedByUsers: reactedByUsers
      };
    } catch (error) {
      return {
        viewCount: 0,
        uniqueViewers: 0,
        viewsByDistrict: {},
        viewedByUsers: [],
        reactedByUsers: {}
      };
    }
  }
};

// Analytics API
export const analyticsAPI = {
  track: async (data) => {
    try {
      return await databases.createDocument(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.siteAnalytics,
        ID.unique(),
        {
          ...data,
          timestamp: new Date().toISOString()
        }
      );
    } catch (error) {
      handleError(error);
    }
  },
  
  getStats: async (params = {}) => {
    try {
      const days = params.days || 30;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      startDate.setHours(0, 0, 0, 0);
      
      const queries = [
        Query.greaterThanEqual('$createdAt', startDate.toISOString())
      ];
      
      const response = await databases.listDocuments(
        APPWRITE_CONFIG.databaseId,
        APPWRITE_CONFIG.collections.siteAnalytics,
        queries
      );
      
      // Group by date
      const visitsByDate = {};
      const uniqueVisits = new Set();
      const visitsByDistrict = {};
      
      response.documents.forEach(visit => {
        const date = new Date(visit.timestamp || visit.$createdAt);
        const dateStr = date.toISOString().split('T')[0];
        
        visitsByDate[dateStr] = (visitsByDate[dateStr] || 0) + 1;
        
        if (visit.userId) {
          uniqueVisits.add(visit.userId);
        }
        
        if (visit.district) {
          visitsByDistrict[visit.district] = (visitsByDistrict[visit.district] || 0) + 1;
        }
      });
      
      // Convert to array format
      const dailyVisits = Object.entries(visitsByDate).map(([date, count]) => ({
        _id: date,
        count: count
      })).sort((a, b) => a._id.localeCompare(b._id));
      
      const visitsByDistrictArray = Object.entries(visitsByDistrict).map(([district, count]) => ({
        _id: district,
        count: count
      })).sort((a, b) => b.count - a.count);
      
      return {
        totalVisits: response.total,
        uniqueVisits: uniqueVisits.size,
        dailyVisits: dailyVisits,
        visitsByDistrict: visitsByDistrictArray,
        visits: response.documents
      };
    } catch (error) {
      handleError(error);
    }
  }
};
