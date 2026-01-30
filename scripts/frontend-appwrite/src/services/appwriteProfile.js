import { databases, COLLECTIONS, DATABASE_ID, storage, STORAGE_BUCKET_AVATARS, ID, account, getAvatarUrl, clearSession, Query } from '@/config/appwrite';
import { storage as localStorage } from '@/utils/storage';

const ADMIN_EMAILS = ['daniel@bluestage.net', 'jdanielcmedina@gmail.com'];

/**
 * Calculate user level based on points
 */
export function calculateLevel(points) {
  if (points >= 5000) return 'mestre';
  if (points >= 2000) return 'expert';
  if (points >= 1000) return 'experiente';
  if (points >= 500) return 'avançado';
  if (points >= 200) return 'intermédio';
  if (points >= 100) return 'iniciante';
  return 'novato';
}

/**
 * Get user statistics (total posts, comments, total likes received)
 */
export async function getUserStats(userId) {
  try {
    // Get user document ID (might be different from Appwrite Auth ID)
    let userDocId = userId;
    
    // Try to find user by email if userId is Appwrite Auth ID
    try {
      const currentUser = await account.get();
      if (currentUser.$id === userId && currentUser.email) {
        const userDocs = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.USERS,
          [Query.equal('email', currentUser.email)]
        );
        if (userDocs.documents.length > 0) {
          userDocId = userDocs.documents[0].$id;
        }
      }
    } catch (error) {
      // Not authenticated or different user - use userId as is
    }

    // Count posts
    const postsResult = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.POSTS,
      [
        Query.equal('userId', userDocId),
        Query.equal('isActive', true)
      ]
    );
    const totalPosts = postsResult.total;
    const userPostIds = postsResult.documents.map(p => p.$id);

    // Count comments
    const commentsResult = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.COMMENTS,
      [
        Query.equal('userId', userDocId),
        Query.equal('isActive', true)
      ]
    );
    const totalComments = commentsResult.total;
    const userCommentIds = commentsResult.documents.map(c => c.$id);

    // Count total likes received on posts and comments
    let totalLikesReceived = 0;

    // Count likes on user's posts
    if (userPostIds.length > 0) {
      try {
        // Query reactions for posts - need to query in batches if too many posts
        const postReactionsQueries = [];
        for (const postId of userPostIds) {
          postReactionsQueries.push(
            Query.equal('targetId', postId)
          );
        }

        if (postReactionsQueries.length > 0) {
          // Use Query.or if multiple posts, otherwise Query.equal
          const postReactionsQuery = postReactionsQueries.length === 1
            ? postReactionsQueries[0]
            : Query.or(postReactionsQueries);

          const postLikesResult = await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.REACTIONS,
            [
              Query.equal('targetType', 'post'),
              postReactionsQuery,
              Query.equal('reactionType', 'like'),
              Query.equal('isActive', true)
            ]
          );
          totalLikesReceived += postLikesResult.total;
        }
      } catch (error) {
        console.error('Error counting likes on posts:', error);
        // If Query.or fails (too many queries), count individually
        if (error.message?.includes('Or queries require at least two queries') || 
            error.message?.includes('Invalid query')) {
          // Fallback: count individually (slower but works)
          for (const postId of userPostIds) {
            try {
              const likesResult = await databases.listDocuments(
                DATABASE_ID,
                COLLECTIONS.REACTIONS,
                [
                  Query.equal('targetType', 'post'),
                  Query.equal('targetId', postId),
                  Query.equal('reactionType', 'like'),
                  Query.equal('isActive', true)
                ]
              );
              totalLikesReceived += likesResult.total;
            } catch (err) {
              console.error(`Error counting likes for post ${postId}:`, err);
            }
          }
        }
      }
    }

    // Count likes on user's comments
    if (userCommentIds.length > 0) {
      try {
        // Query reactions for comments - need to query in batches if too many comments
        const commentReactionsQueries = [];
        for (const commentId of userCommentIds) {
          commentReactionsQueries.push(
            Query.equal('targetId', commentId)
          );
        }

        if (commentReactionsQueries.length > 0) {
          // Use Query.or if multiple comments, otherwise Query.equal
          const commentReactionsQuery = commentReactionsQueries.length === 1
            ? commentReactionsQueries[0]
            : Query.or(commentReactionsQueries);

          const commentLikesResult = await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.REACTIONS,
            [
              Query.equal('targetType', 'comment'),
              commentReactionsQuery,
              Query.equal('reactionType', 'like'),
              Query.equal('isActive', true)
            ]
          );
          totalLikesReceived += commentLikesResult.total;
        }
      } catch (error) {
        console.error('Error counting likes on comments:', error);
        // If Query.or fails (too many queries), count individually
        if (error.message?.includes('Or queries require at least two queries') || 
            error.message?.includes('Invalid query')) {
          // Fallback: count individually (slower but works)
          for (const commentId of userCommentIds) {
            try {
              const likesResult = await databases.listDocuments(
                DATABASE_ID,
                COLLECTIONS.REACTIONS,
                [
                  Query.equal('targetType', 'comment'),
                  Query.equal('targetId', commentId),
                  Query.equal('reactionType', 'like'),
                  Query.equal('isActive', true)
                ]
              );
              totalLikesReceived += likesResult.total;
            } catch (err) {
              console.error(`Error counting likes for comment ${commentId}:`, err);
            }
          }
        }
      }
    }

    return {
      success: true,
      stats: {
        posts: totalPosts,
        comments: totalComments,
        likesReceived: totalLikesReceived
      }
    };
  } catch (error) {
    console.error('Error getting user stats:', error);
    return {
      success: false,
      stats: { posts: 0, comments: 0, likesReceived: 0 },
      error: { message: error.message || 'Erro ao carregar estatísticas' }
    };
  }
}

/**
 * Get mixed feed for user profile (posts created + posts commented + posts reacted)
 */
export async function getUserMixedFeed(userId, limit = 50) {
  try {
    // Get user document ID (might be different from Appwrite Auth ID)
    let userDocId = userId;
    
    // Try to find user by email if userId is Appwrite Auth ID
    try {
      const currentUser = await account.get();
      if (currentUser.$id === userId && currentUser.email) {
        const userDocs = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.USERS,
          [Query.equal('email', currentUser.email)]
        );
        if (userDocs.documents.length > 0) {
          userDocId = userDocs.documents[0].$id;
        }
      }
    } catch (error) {
      // Not authenticated or different user - use userId as is
    }

    // Get posts created by user
    const userPosts = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.POSTS,
      [
        Query.equal('userId', userDocId),
        Query.equal('isActive', true),
        Query.orderDesc('$createdAt'),
        Query.limit(limit)
      ]
    );

    // Get post IDs that user commented on
    const userComments = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.COMMENTS,
      [
        Query.equal('userId', userDocId),
        Query.equal('isActive', true),
        Query.limit(100) // Get more to find unique posts
      ]
    );
    const commentedPostIds = [...new Set(userComments.documents.map(c => c.postId))];

    // Get posts that user commented on
    let commentedPosts = { documents: [] };
    if (commentedPostIds.length > 0) {
      if (commentedPostIds.length === 1) {
        commentedPosts = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.POSTS,
          [
            Query.equal('$id', commentedPostIds[0]),
            Query.equal('isActive', true)
          ]
        );
      } else {
        const postQueries = commentedPostIds.map(id => Query.equal('$id', id));
        commentedPosts = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.POSTS,
          [
            Query.or(postQueries),
            Query.equal('isActive', true),
            Query.orderDesc('$createdAt'),
            Query.limit(limit)
          ]
        );
      }
    }

    // Get post IDs that user reacted to
    const userReactions = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.REACTIONS,
      [
        Query.equal('userId', userDocId),
        Query.equal('targetType', 'post'),
        Query.equal('isActive', true),
        Query.limit(100) // Get more to find unique posts
      ]
    );
    const reactedPostIds = [...new Set(userReactions.documents.map(r => r.targetId))];

    // Get posts that user reacted to
    let reactedPosts = { documents: [] };
    if (reactedPostIds.length > 0) {
      if (reactedPostIds.length === 1) {
        reactedPosts = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.POSTS,
          [
            Query.equal('$id', reactedPostIds[0]),
            Query.equal('isActive', true)
          ]
        );
      } else {
        const postQueries = reactedPostIds.map(id => Query.equal('$id', id));
        reactedPosts = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.POSTS,
          [
            Query.or(postQueries),
            Query.equal('isActive', true),
            Query.orderDesc('$createdAt'),
            Query.limit(limit)
          ]
        );
      }
    }

    // Combine all posts and remove duplicates
    const allPosts = [
      ...userPosts.documents,
      ...commentedPosts.documents,
      ...reactedPosts.documents
    ];

    // Remove duplicates by $id
    const uniquePosts = [];
    const seenIds = new Set();
    for (const post of allPosts) {
      if (!seenIds.has(post.$id)) {
        seenIds.add(post.$id);
        uniquePosts.push(post);
      }
    }

    // Sort by creation date (newest first)
    uniquePosts.sort((a, b) => new Date(b.$createdAt) - new Date(a.$createdAt));

    // Limit results
    const limitedPosts = uniquePosts.slice(0, limit);

    // Format posts similar to getPosts format for PostCard compatibility
    // Get user documents for authors
    const userIds = [...new Set(limitedPosts.map(p => p.userId))];
    const userDocs = {};
    
    if (userIds.length > 0) {
      try {
        if (userIds.length === 1) {
          const usersResult = await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.USERS,
            [Query.equal('$id', userIds[0])]
          );
          usersResult.documents.forEach(user => {
            userDocs[user.$id] = user;
          });
        } else {
          const userQueries = userIds.map(id => Query.equal('$id', id));
          const usersResult = await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.USERS,
            [Query.or(userQueries)]
          );
          usersResult.documents.forEach(user => {
            userDocs[user.$id] = user;
          });
        }
      } catch (error) {
        console.error('Error loading user documents for feed:', error);
      }
    }

    // Format posts with author info
    const formattedPosts = limitedPosts.map(post => {
      const author = userDocs[post.userId];
      return {
        id: post.$id,
        userId: post.userId,
        description: post.description || '',
        category: post.category,
        district: post.district,
        address: post.address || null,
        latitude: post.latitude || null,
        longitude: post.longitude || null,
        mediaUrls: post.mediaUrls || (post.imageUrl ? [post.imageUrl] : []),
        isActive: post.isActive,
        viewCount: post.viewCount || 0,
        createdAt: post.$createdAt,
        updatedAt: post.$updatedAt,
        profiles: author ? {
          id: author.$id,
          name: author.username || author.name || 'Utilizador',
          username: author.username || 'utilizador',
          email: author.email || null,
          avatarUrl: author.avatarUrl ? getAvatarUrl(author.avatarUrl) : null,
          isAuthorityAgent: Boolean(author.isAuthorityAgent)
        } : null
      };
    });

    return {
      success: true,
      posts: formattedPosts
    };
  } catch (error) {
    console.error('Error getting user mixed feed:', error);
    return {
      success: false,
      posts: [],
      error: { message: error.message || 'Erro ao carregar feed' }
    };
  }
}

/**
 * Get current user profile
 */
export async function getCurrentUserProfile() {
  try {
    const currentUser = await account.get();
    const userId = currentUser.$id;

    // Get user document from database - use listDocuments to avoid 404
    let userDoc;
    try {
      const userDocs = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.USERS,
        [Query.equal('$id', userId)]
      );
      
      if (userDocs.documents.length > 0) {
        userDoc = userDocs.documents[0];
      } else {
        // Document doesn't exist - try to create it
        try {
          userDoc = await databases.createDocument(
            DATABASE_ID,
            COLLECTIONS.USERS,
            userId,
            {
              email: currentUser.email,
              username: currentUser.name || currentUser.email?.split('@')[0] || 'utilizador',
              points: 0,
              level: 'Novato',
              role: 'user',
              subscriptionPlan: 'free',
              isAuthorityAgent: false
            }
          );
        } catch (createError) {
          // If creation fails, use Appwrite user data as fallback
          console.warn('Could not create user document, using Appwrite user data:', createError.message);
          userDoc = {
            $id: userId,
            email: currentUser.email,
            username: currentUser.name || currentUser.email?.split('@')[0] || 'utilizador',
            points: 0,
            level: 'Novato',
            role: 'user',
            subscriptionPlan: 'free',
            isAuthorityAgent: false
          };
        }
      }
    } catch (error) {
      // Fallback to Appwrite user data
      console.warn('Error loading user document, using Appwrite user data:', error.message);
      userDoc = {
        $id: userId,
        email: currentUser.email,
        username: currentUser.name || currentUser.email?.split('@')[0] || 'utilizador',
        points: 0,
        level: 'Novato',
        role: 'user',
        subscriptionPlan: 'free',
        isAuthorityAgent: false
      };
    }

    // Check if user is admin based on Appwrite labels or user document role
    const isAdmin = (currentUser.labels && currentUser.labels.includes('admin')) || 
                    (userDoc.role === 'admin') ||
                    (currentUser.email && ADMIN_EMAILS.includes(currentUser.email.toLowerCase()));

    return {
      success: true,
      user: {
        id: userDoc.$id,
        email: userDoc.email || currentUser.email,
        username: userDoc.username,
        name: userDoc.username || userDoc.name,
        avatarUrl: userDoc.avatarUrl ? getAvatarUrl(userDoc.avatarUrl) : null,
        points: userDoc.points || 0,
        level: userDoc.level || 'Novato',
        role: isAdmin ? 'admin' : (userDoc.role || 'user'),
        isAdmin: isAdmin,
        subscriptionPlan: userDoc.subscriptionPlan || 'free',
        isAuthorityAgent: Boolean(userDoc.isAuthorityAgent),
        authorityType: userDoc.authorityType || null,
        website: userDoc.website || null,
        facebook: userDoc.facebook || null,
        preferredDistricts: userDoc.preferredDistricts || [],
        createdAt: userDoc.$createdAt || currentUser.$createdAt,
        updatedAt: userDoc.$updatedAt
      }
    };
  } catch (error) {
    console.error('Error loading user profile:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao carregar perfil' }
    };
  }
}

/**
 * Get user profile by ID
 */
export async function getUserProfile(userId) {
  try {
    // Get user document from database - use listDocuments to avoid 404
    let userDoc;
    try {
      const userDocs = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.USERS,
        [Query.equal('$id', userId)]
      );
      
      if (userDocs.documents.length > 0) {
        userDoc = userDocs.documents[0];
      } else {
        // Document doesn't exist - return error
        return {
          success: false,
          error: { message: 'Utilizador não encontrado' }
        };
      }
    } catch (error) {
      console.error('Error loading user document:', error);
      return {
        success: false,
        error: { message: error.message || 'Erro ao carregar perfil' }
      };
    }

    // Check if user is admin based on user document role or email
    // Note: Can't check Appwrite labels from frontend for other users
    const isAdmin = (userDoc.role === 'admin') ||
                    (userDoc.email && ADMIN_EMAILS.includes(userDoc.email.toLowerCase()));

    return {
      success: true,
      user: {
        id: userDoc.$id,
        email: userDoc.email,
        username: userDoc.username,
        name: userDoc.username || userDoc.name,
        avatarUrl: userDoc.avatarUrl ? getAvatarUrl(userDoc.avatarUrl) : null,
        points: userDoc.points || 0,
        level: userDoc.level || 'Novato',
        role: isAdmin ? 'admin' : (userDoc.role || 'user'),
        isAdmin: isAdmin,
        subscriptionPlan: userDoc.subscriptionPlan || 'free',
        isAuthorityAgent: Boolean(userDoc.isAuthorityAgent),
        authorityType: userDoc.authorityType || null,
        website: userDoc.website || null,
        facebook: userDoc.facebook || null,
        preferredDistricts: userDoc.preferredDistricts || [],
        createdAt: userDoc.$createdAt,
        updatedAt: userDoc.$updatedAt
      }
    };
  } catch (error) {
    console.error('Error loading user profile:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao carregar perfil' }
    };
  }
}

/**
 * Get user profile by email
 */
export async function getUserProfileByEmail(email) {
  try {
    const { Query } = await import('@/config/appwrite');
    
    // Get user document from database by email
    const userDocs = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.USERS,
      [Query.equal('email', email)]
    );

    if (userDocs.documents.length === 0) {
      return {
        success: false,
        error: { message: 'Utilizador não encontrado' }
      };
    }

    const userDoc = userDocs.documents[0];

    // Check if user is admin based on user document role or email
    const isAdmin = (userDoc.role === 'admin') ||
                    (userDoc.email && ADMIN_EMAILS.includes(userDoc.email.toLowerCase()));

    return {
      success: true,
      user: {
        id: userDoc.$id,
        email: userDoc.email,
        username: userDoc.username,
        name: userDoc.username || userDoc.name,
        avatarUrl: userDoc.avatarUrl ? getAvatarUrl(userDoc.avatarUrl) : null,
        points: userDoc.points || 0,
        level: userDoc.level || 'Novato',
        role: isAdmin ? 'admin' : (userDoc.role || 'user'),
        isAdmin: isAdmin,
        subscriptionPlan: userDoc.subscriptionPlan || 'free',
        isAuthorityAgent: Boolean(userDoc.isAuthorityAgent),
        authorityType: userDoc.authorityType || null,
        website: userDoc.website || null,
        facebook: userDoc.facebook || null,
        preferredDistricts: userDoc.preferredDistricts || [],
        createdAt: userDoc.$createdAt,
        updatedAt: userDoc.$updatedAt
      }
    };
  } catch (error) {
    console.error('Error loading user profile by email:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao carregar perfil' }
    };
  }
}

/**
 * Update user profile (including avatar)
 */
export async function updateUserProfile(userData, avatarFile = null) {
  try {
    const currentUser = await account.get();
    const appwriteUserId = currentUser.$id;

    // Get user document ID from users collection (might be different from Appwrite Auth ID)
    let userId = appwriteUserId;
    try {
      // First try by $id (should match if document was created with Appwrite Account ID)
      let userProfile = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.USERS,
        [Query.equal('$id', appwriteUserId)]
      );
      
      // If not found by $id, try by email (in case document has different ID)
      if (userProfile.documents.length === 0 && currentUser.email) {
        userProfile = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.USERS,
          [Query.equal('email', currentUser.email)]
        );
      }
      
      if (userProfile.documents.length > 0) {
        userId = userProfile.documents[0].$id;
      } else {
        // Document doesn't exist - create it first
        console.warn('User document not found, creating new one before updating profile');
        try {
          const newUserDoc = await databases.createDocument(
            DATABASE_ID,
            COLLECTIONS.USERS,
            appwriteUserId,
            {
              email: currentUser.email,
              username: currentUser.name || currentUser.email?.split('@')[0] || 'utilizador',
              points: 0,
              level: 'novato',
              role: 'user',
              subscriptionPlan: 'free',
              isAuthorityAgent: false
            }
          );
          userId = newUserDoc.$id;
        } catch (createError) {
          console.error('Error creating user document:', createError);
          return {
            success: false,
            error: { message: 'Erro ao criar perfil do utilizador' }
          };
        }
      }
    } catch (error) {
      console.error('Error finding user document:', error);
      return {
        success: false,
        error: { message: 'Erro ao encontrar perfil do utilizador' }
      };
    }

    // Upload avatar if provided
    let avatarFileId = null;
    if (avatarFile) {
      try {
        // Get current profile to check for old avatar
        const currentProfileDocs = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.USERS,
          [Query.equal('$id', userId)]
        );
        
        if (currentProfileDocs.documents.length > 0) {
          const currentProfile = currentProfileDocs.documents[0];
          
          // Delete old avatar if exists
          if (currentProfile.avatarUrl) {
            try {
              await storage.deleteFile(STORAGE_BUCKET_AVATARS, currentProfile.avatarUrl);
            } catch (error) {
              // Ignore if file doesn't exist
              console.warn('Error deleting old avatar:', error);
            }
          }
        }

        // Upload new avatar - use ID.unique() to generate hash instead of filename
        const fileId = ID.unique(); // This generates a unique hash ID
        const uploadedFile = await storage.createFile(
          STORAGE_BUCKET_AVATARS,
          fileId, // Use hash ID, not filename
          avatarFile,
          [`read("any")`]
        );
        avatarFileId = uploadedFile.$id;
      } catch (error) {
        console.error('Error uploading avatar:', error);
        return {
          success: false,
          error: { message: error.message || 'Erro ao fazer upload do avatar' }
        };
      }
    }

    // Prepare update data - only include attributes that exist in schema
    const updateData = {};
    
    if (userData.username !== undefined) updateData.username = userData.username;
    if (userData.authorityType !== undefined) updateData.authorityType = userData.authorityType || null;
    if (userData.website !== undefined) updateData.website = userData.website || null;
    if (userData.facebook !== undefined) updateData.facebook = userData.facebook || null;
    // Don't update preferredDistricts - it may not exist in schema, use favoriteDistricts instead
    // if (userData.preferredDistricts !== undefined) updateData.preferredDistricts = userData.preferredDistricts || [];
    if (avatarFileId) updateData.avatarUrl = avatarFileId;

    // Update user document
    const updatedUser = await databases.updateDocument(
      DATABASE_ID,
      COLLECTIONS.USERS,
      userId,
      updateData
    );

    return {
      success: true,
      user: {
        id: updatedUser.$id,
        email: updatedUser.email,
        username: updatedUser.username,
        name: updatedUser.username || updatedUser.name,
        avatarUrl: updatedUser.avatarUrl ? getAvatarUrl(updatedUser.avatarUrl) : null,
        points: updatedUser.points || 0,
        level: updatedUser.level || 'Novato',
        role: updatedUser.role || 'user',
        subscriptionPlan: updatedUser.subscriptionPlan || 'free',
        isAuthorityAgent: Boolean(updatedUser.isAuthorityAgent),
        authorityType: updatedUser.authorityType || null,
        website: updatedUser.website || null,
        facebook: updatedUser.facebook || null,
        preferredDistricts: updatedUser.preferredDistricts || [],
        createdAt: updatedUser.$createdAt,
        updatedAt: updatedUser.$updatedAt
      }
    };
  } catch (error) {
    console.error('Error updating user profile:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao atualizar perfil' }
    };
  }
}

/**
 * Link Google account
 */
export async function linkGoogleAccount() {
  try {
    // Appwrite handles the OAuth flow directly
    // Include redirect parameter to know where to return after OAuth
    const successUrl = `${window.location.origin}/auth/callback?redirect=${encodeURIComponent('/settings')}`;
    const failureUrl = `${window.location.origin}/settings?error=${encodeURIComponent(JSON.stringify({ message: 'Erro ao associar conta Google', type: 'oauth_error', code: 400 }))}`;
    
    await account.createOAuth2Session(
      'google',
      successUrl,
      failureUrl
    );
    return { success: true };
  } catch (error) {
    console.error('Error linking Google account:', error);
    return { success: false, error: { message: error.message || 'Erro ao associar conta Google' } };
  }
}

/**
 * Unlink Google account
 */
export async function unlinkGoogleAccount(userId) {
  try {
    // Remove Google ID from user document
    await databases.updateDocument(
      DATABASE_ID,
      COLLECTIONS.USERS,
      userId,
      { googleId: null }
    );

    // Appwrite does not have a direct way to "unlink" an OAuth provider from an existing user session
    // without deleting the session itself. The user will simply not have the googleId in their profile.
    // If the user logs in via Google again, it will re-link.
    return { success: true };
  } catch (error) {
    console.error('Error unlinking Google account:', error);
    return { success: false, error: { message: error.message || 'Erro ao dissociar conta Google' } };
  }
}

/**
 * Change password
 */
export async function changePassword(newPassword) {
  try {
    // Appwrite sends a recovery email for password changes
    await account.updatePassword(newPassword);
    return { success: true, message: 'Email de confirmação enviado! Verifica a tua caixa de entrada para confirmar a alteração.' };
  } catch (error) {
    console.error('Error changing password:', error);
    return { success: false, error: { message: error.message || 'Erro ao alterar password' } };
  }
}

/**
 * Change email
 */
export async function changeEmail(newEmail) {
  try {
    // Appwrite sends a verification email for email changes
    await account.updateEmail(newEmail);
    return { success: true, message: 'Email de confirmação enviado para o novo endereço! Verifica a tua caixa de entrada para confirmar a alteração.' };
  } catch (error) {
    console.error('Error changing email:', error);
    return { success: false, error: { message: error.message || 'Erro ao alterar email' } };
  }
}

/**
 * Export user data
 */
export async function exportUserData(userId) {
  try {
    // Fetch user document
    const userDoc = await databases.getDocument(DATABASE_ID, COLLECTIONS.USERS, userId);
    const appwriteUser = await account.get();

    // Generate HTML export
    let htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Dados do Utilizador - OPSTOP</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: 0 auto; }
          h1 { color: #333; }
          h2 { color: #666; margin-top: 30px; }
          p { margin: 10px 0; }
          .label { font-weight: bold; }
        </style>
      </head>
      <body>
        <h1>Dados do Utilizador - OPSTOP</h1>
        <h2>Informações da Conta</h2>
        <p><span class="label">ID Appwrite:</span> ${appwriteUser.$id}</p>
        <p><span class="label">Email:</span> ${userDoc.email}</p>
        <p><span class="label">Username:</span> ${userDoc.username}</p>
        <p><span class="label">Nome:</span> ${userDoc.username || userDoc.name || 'N/A'}</p>
        <p><span class="label">Avatar URL:</span> ${userDoc.avatarUrl ? getAvatarUrl(userDoc.avatarUrl) : 'N/A'}</p>
        <p><span class="label">Membro desde:</span> ${new Date(userDoc.$createdAt).toLocaleString('pt-PT')}</p>
        <h2>Detalhes do Perfil</h2>
        <p><span class="label">Pontos:</span> ${userDoc.points || 0}</p>
        <p><span class="label">Nível:</span> ${userDoc.level || 'Novato'}</p>
        <p><span class="label">Função:</span> ${userDoc.role || 'user'}</p>
        <p><span class="label">Plano de Subscrição:</span> ${userDoc.subscriptionPlan || 'free'}</p>
        <p><span class="label">Agente de Autoridade:</span> ${userDoc.isAuthorityAgent ? 'Sim' : 'Não'}</p>
        ${userDoc.authorityType ? `<p><span class="label">Tipo de Autoridade:</span> ${userDoc.authorityType}</p>` : ''}
        ${userDoc.website ? `<p><span class="label">Website:</span> <a href="${userDoc.website}">${userDoc.website}</a></p>` : ''}
        ${userDoc.facebook ? `<p><span class="label">Facebook:</span> <a href="${userDoc.facebook}">${userDoc.facebook}</a></p>` : ''}
        <p><span class="label">Conta Google Associada:</span> ${userDoc.googleId ? 'Sim' : 'Não'}</p>
        ${userDoc.preferredDistricts && userDoc.preferredDistricts.length > 0 ? `<p><span class="label">Distritos Preferidos:</span> ${Array.isArray(userDoc.preferredDistricts) ? userDoc.preferredDistricts.join(', ') : userDoc.preferredDistricts}</p>` : ''}
        <p><em>Esta é uma exportação básica. Para dados mais completos (posts, comentários, mensagens), contacta o suporte.</em></p>
        <p><small>Exportado em: ${new Date().toLocaleString('pt-PT')}</small></p>
      </body>
      </html>
    `;

    return { success: true, data: htmlContent };
  } catch (error) {
    console.error('Error exporting user data:', error);
    return { success: false, error: { message: error.message || 'Erro ao exportar dados do utilizador' } };
  }
}

/**
 * Delete user account
 */
export async function deleteUserAccount(userId) {
  try {
    // Delete user document from database
    await databases.deleteDocument(DATABASE_ID, COLLECTIONS.USERS, userId);
    // Delete user from Appwrite Auth
    await account.delete();
    // Clear local session
    clearSession();
    localStorage.clearUserData();
    return { success: true };
  } catch (error) {
    console.error('Error deleting account:', error);
    return { success: false, error: { message: error.message || 'Erro ao eliminar conta' } };
  }
}
