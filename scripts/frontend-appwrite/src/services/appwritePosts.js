import { databases, COLLECTIONS, DATABASE_ID, Query, getPostFileUrl } from '@/config/appwrite';
import { account } from '@/config/appwrite';
import { getCached } from '@/utils/appwriteCache';
import CryptoJS from 'crypto-js';

// Legacy function for backward compatibility with imageUrl checks
async function checkPostsImageUrlSupport() {
  // imageUrl attribute doesn't exist in schema - using mediaUrls instead
  return false;
}

/**
 * Generate a unique file ID using MD5 hash + timestamp
 * Format: md5hash_timestamp (max 36 chars as required by Appwrite)
 * Appwrite requires: max 36 chars, a-z, A-Z, 0-9, period, hyphen, underscore
 */
function generateFileId(file) {
  const timestamp = Date.now();
  const randomString = `${file.name || 'file'}_${file.size || 0}_${timestamp}_${Math.random()}`;
  const md5Hash = CryptoJS.MD5(randomString).toString(); // 32 chars
  // Truncate timestamp to fit in 36 chars: md5 (32) + _ (1) + timestamp (max 3) = 36
  // Use last 3 digits of timestamp to keep it short but unique
  const shortTimestamp = timestamp.toString().slice(-3); // Last 3 digits
  const fileId = `${md5Hash}_${shortTimestamp}`; // 32 + 1 + 3 = 36 chars
  return fileId;
}


/**
 * Get posts with filters
 */
export async function getPosts(filters = {}) {
  const { 
    category = 'all', 
    districts = [], 
    limit = 20, 
    offset = 0, 
    sortBy = 'recent',
    userId = null
  } = filters;

  try {
    // Build queries
    const queries = [
      Query.equal('isActive', true),
      Query.limit(parseInt(limit)),
      Query.offset(parseInt(offset)),
      Query.orderDesc('$createdAt')
    ];

    if (category !== 'all') {
      queries.push(Query.equal('category', category));
    }

    if (districts.length > 0) {
      queries.push(Query.equal('district', districts));
    }

    if (userId) {
      queries.push(Query.equal('userId', userId));
    }

    // Get posts
    const result = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.POSTS,
      queries
    );

    // Get user documents for authors - use cache to prevent duplicate queries
    const userIds = [...new Set(result.documents.map(p => p.userId))];
    const userDocs = {};
    
    if (userIds.length > 0) {
      try {
        // Create cache key from sorted user IDs to ensure consistency
        const cacheKey = `users:${userIds.sort().join(',')}`;
        
        // Use cached query if available (cache for 30 seconds)
        const usersResult = await getCached(
          cacheKey,
          async () => {
            // Query.or requires at least 2 queries, so handle single user case
            if (userIds.length === 1) {
              return await databases.listDocuments(
                DATABASE_ID,
                COLLECTIONS.USERS,
                [Query.equal('$id', userIds[0])]
              );
            } else if (userIds.length > 1) {
              const userQueries = userIds.map(id => Query.equal('$id', id));
              return await databases.listDocuments(
                DATABASE_ID,
                COLLECTIONS.USERS,
                [Query.or(userQueries)]
              );
            } else {
              return { documents: [] };
            }
          },
          30000 // Cache for 30 seconds
        );
        
        usersResult.documents.forEach(user => {
          userDocs[user.$id] = user;
        });
      } catch (error) {
        console.error('Error loading users:', error);
      }
    }

    // Get post IDs for comments and reactions
    const postIds = result.documents.map(p => p.$id);

    // Get comment counts
    const commentCounts = {};
    const topCommentsMap = {};
    
    if (postIds.length > 0) {
      try {
        // Get all comments for these posts
        const commentsResult = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.COMMENTS,
          [
            Query.equal('postId', postIds),
            Query.equal('isActive', true),
            Query.isNull('parentCommentId')
          ]
        );

        // Count comments per post
        commentsResult.documents.forEach(comment => {
          const postId = comment.postId;
          commentCounts[postId] = (commentCounts[postId] || 0) + 1;
        });

        // Get top comment (most likes) for each post
        // This would require getting reactions, simplified for now
        // Top comment logic can be added later
      } catch (error) {
        console.error('Error loading comments:', error);
      }
    }

    // Get reactions
    const reactionsMap = {};
    if (postIds.length > 0) {
      try {
        const reactionsResult = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.REACTIONS,
          [
            Query.equal('targetType', 'post'),
            Query.equal('targetId', postIds),
            Query.equal('isActive', true)
          ]
        );

        // Get current user ID for user reactions
        let currentUserId = null;
        try {
          const currentUser = await account.get();
          currentUserId = currentUser.$id;
        } catch (error) {
          // User not authenticated
        }

        // Build reactions map
        reactionsResult.documents.forEach(reaction => {
          const postId = reaction.targetId;
          if (!reactionsMap[postId]) {
            reactionsMap[postId] = { counts: { like: 0, dislike: 0 }, userReaction: null };
          }
          reactionsMap[postId].counts[reaction.reactionType]++;
          if (currentUserId && reaction.userId === currentUserId) {
            reactionsMap[postId].userReaction = reaction.reactionType;
          }
        });
      } catch (error) {
        console.error('Error loading reactions:', error);
      }
    }

    // Format posts
    const formattedPosts = result.documents.map(post => {
      const author = userDocs[post.userId];
      
      // Parse mediaUrls - check mediaUrls array first (new format), then imageUrl (legacy)
      let mediaUrls = [];
      if (post.mediaUrls && Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0) {
        // mediaUrls is already an array of file IDs
        mediaUrls = post.mediaUrls;
      } else if (post.imageUrl) {
        // Legacy support: try to parse imageUrl as JSON array
        try {
          const parsed = JSON.parse(post.imageUrl);
          mediaUrls = Array.isArray(parsed) ? parsed : [parsed];
        } catch (e) {
          mediaUrls = [post.imageUrl];
        }
      }

      return {
        id: post.$id,
        userId: post.userId,
        title: post.title || post.description?.substring(0, 100) || 'Novo Post', // Fallback if title doesn't exist
        description: post.description,
        category: post.category,
        district: post.district,
        latitude: post.latitude,
        longitude: post.longitude,
        address: post.address,
        imageUrl: mediaUrls.length > 0 ? mediaUrls[0] : null,
        mediaUrls: mediaUrls,
        // isStaticMap: true if post has coordinates and only 1 mediaUrl (the static map)
        isStaticMap: post.latitude && post.longitude && mediaUrls.length === 1,
        isActive: post.isActive,
        viewCount: post.viewCount || 0,
        allowReactions: post.allowReactions !== undefined ? post.allowReactions : true, // Default to true
        allowComments: post.allowComments !== undefined ? post.allowComments : true, // Default to true
        createdAt: post.$createdAt,
        updatedAt: post.$updatedAt,
        profiles: author ? {
          id: author.$id,
          name: author.username || author.name,
          username: author.username,
          avatarUrl: author.avatarUrl || null
        } : null,
        commentCount: commentCounts[post.$id] || 0,
        topComment: topCommentsMap[post.$id] || null,
        comments: [], // Can be loaded separately if needed
        reactions: reactionsMap[post.$id] || { counts: { like: 0, dislike: 0 }, userReaction: null }
      };
    });

    return {
      posts: formattedPosts,
      total: result.total
    };
  } catch (error) {
    console.error('Error loading posts:', error);
    return { posts: [], total: 0 };
  }
}

/**
 * Get a single post by ID
 */
export async function getPostById(postId) {
  try {
    // Get post document
    const post = await databases.getDocument(DATABASE_ID, COLLECTIONS.POSTS, postId);

    if (!post.isActive) {
      return {
        success: false,
        error: { message: 'Publicação não encontrada ou inativa' }
      };
    }

    // Get author info
    let author = null;
    try {
      const userDocs = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.USERS,
        [Query.equal('$id', post.userId)]
      );
      if (userDocs.documents.length > 0) {
        const userDoc = userDocs.documents[0];
        author = {
          id: userDoc.$id,
          name: userDoc.username || userDoc.name,
          username: userDoc.username,
          email: userDoc.email || null,
          avatarUrl: userDoc.avatarUrl || null,
          isAuthorityAgent: Boolean(userDoc.isAuthorityAgent)
        };
      }
    } catch (error) {
      console.error('Error loading author:', error);
    }

    // Parse mediaUrls - use mediaUrls array if available, otherwise fallback to imageUrl
    let mediaUrls = [];
    if (post.mediaUrls && Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0) {
      // mediaUrls is already an array of file IDs
      mediaUrls = post.mediaUrls;
    } else if (post.imageUrl) {
      // Legacy support: try to parse imageUrl as JSON array
      try {
        const parsed = JSON.parse(post.imageUrl);
        mediaUrls = Array.isArray(parsed) ? parsed : [parsed];
      } catch (e) {
        mediaUrls = [post.imageUrl];
      }
    }

    // Get comment count
    let commentCount = 0;
    try {
      const commentsResult = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.COMMENTS,
        [
          Query.equal('postId', postId),
          Query.equal('isActive', true),
          Query.isNull('parentCommentId')
        ]
      );
      commentCount = commentsResult.total;
    } catch (error) {
      console.error('Error loading comment count:', error);
    }

    // Get reactions
    let reactions = { counts: { like: 0, dislike: 0 }, userReaction: null };
    try {
      const reactionsResult = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.REACTIONS,
        [
          Query.equal('targetType', 'post'),
          Query.equal('targetId', postId),
          Query.equal('isActive', true)
        ]
      );

      let currentUserId = null;
      try {
        const currentUser = await account.get();
        currentUserId = currentUser.$id;
      } catch (error) {
        // User not authenticated
      }

      reactionsResult.documents.forEach(reaction => {
        reactions.counts[reaction.reactionType]++;
        if (currentUserId && reaction.userId === currentUserId) {
          reactions.userReaction = reaction.reactionType;
        }
      });
    } catch (error) {
      console.error('Error loading reactions:', error);
    }

    // Format mediaUrls - convert file IDs to URLs using getPostFileUrl
    const formattedMediaUrls = mediaUrls.map(fileId => {
      if (!fileId) return null;
      if (typeof fileId === 'string' && (fileId.startsWith('http://') || fileId.startsWith('https://'))) {
        return fileId; // Already a URL
      }
      // Otherwise, assume it's a file ID and convert to URL
      return getPostFileUrl(String(fileId));
    }).filter(Boolean);

    const formattedPost = {
      id: post.$id,
      userId: post.userId,
      title: post.title || post.description?.substring(0, 100) || 'Novo Post',
      description: post.description,
      category: post.category,
      district: post.district,
      latitude: post.latitude,
      longitude: post.longitude,
      address: post.address,
      imageUrl: formattedMediaUrls.length > 0 ? formattedMediaUrls[0] : null,
      mediaUrls: formattedMediaUrls,
      isActive: post.isActive,
      viewCount: post.viewCount || 0,
      allowReactions: post.allowReactions !== undefined ? post.allowReactions : true, // Default to true
      allowComments: post.allowComments !== undefined ? post.allowComments : true, // Default to true
      createdAt: post.$createdAt,
      updatedAt: post.$updatedAt,
      profiles: author,
      commentCount: commentCount,
      reactions: reactions
    };

    return {
      success: true,
      post: formattedPost
    };
  } catch (error) {
    console.error('Error getting post by ID:', error);
    if (error.code === 404) {
      return {
        success: false,
        error: { message: 'Publicação não encontrada' }
      };
    }
    return {
      success: false,
      error: { message: error.message || 'Erro ao carregar publicação' }
    };
  }
}

/**
 * Generate static map image from Geoapify and upload to Appwrite Storage
 */
async function generateAndUploadStaticMap(latitude, longitude, category) {
  try {
    const GEOAPIFY_API_KEY = import.meta.env.VITE_GEOAPIFY_API_KEY || '273af956b97f4854b9152c3f35796a3a';
    
    if (!GEOAPIFY_API_KEY || !latitude || !longitude) {
      return null;
    }

    const colorMap = {
      stop: 'ff0000',      // red
      accident: 'ff9900', // orange
      roubados: 'ff00ff',  // purple
      condicionamentos: 'ffaa00', // yellow
      transito: 'ffaa00', // yellow
      other: '00aaff',    // blue
    };

    const markerColor = colorMap[category] || 'ff0000';

    // Build Geoapify static map URL with dark theme
    // Using 'dark-matter-brown' for dark theme that matches the app
    const params = new URLSearchParams({
      apiKey: GEOAPIFY_API_KEY,
      style: 'dark-matter-brown', // Dark theme to match the app
      width: '800',
      height: '400',
      zoom: '15',
      center: `lonlat:${longitude},${latitude}`,
      marker: `lonlat:${longitude},${latitude};type:material;color:%23${markerColor};size:large;icon:map-marker`,
    });

    const mapUrl = `https://maps.geoapify.com/v1/staticmap?${params.toString()}`;

    // Fetch the static map image
    const response = await fetch(mapUrl);
    if (!response.ok) {
      console.error('Error fetching static map:', response.status, response.statusText);
      return null;
    }

    // Convert response to Blob
    const blob = await response.blob();
    
    // Convert Blob to File (Appwrite Storage expects File)
    const file = new File([blob], 'static-map.png', { type: 'image/png' });

    // Upload to Appwrite Storage
    const { storage, STORAGE_BUCKET_POSTS } = await import('@/config/appwrite');
    const fileId = generateFileId(file); // Generate MD5+timestamp file ID
    
    const uploadedFile = await storage.createFile(
      STORAGE_BUCKET_POSTS,
      fileId,
      file,
      [`read("any")`]
    );

    return uploadedFile.$id; // Return file ID
  } catch (error) {
    console.error('Error generating and uploading static map:', error);
    return null;
  }
}

/**
 * Create a new post
 */
export async function createPost(postData, files = []) {
  try {
    // Get current user
    const currentUser = await account.get();
    const userId = currentUser.$id;

    // Upload files to Appwrite Storage
    const mediaUrls = [];
    const { storage, STORAGE_BUCKET_POSTS, ID } = await import('@/config/appwrite');
    
    for (const file of files) {
      try {
        // Generate unique file ID using MD5 + timestamp
        const fileId = generateFileId(file);
        console.log('📤 Uploading file to bucket:', STORAGE_BUCKET_POSTS, 'File ID:', fileId);
        const uploadedFile = await storage.createFile(
          STORAGE_BUCKET_POSTS, // Use posts bucket
          fileId, // Use MD5+timestamp as file ID
          file,
          [`read("any")`]
        );
        // Store file ID (MD5+timestamp) - this is the key associated with the post
        mediaUrls.push(uploadedFile.$id);
        console.log('✅ File uploaded successfully. File ID (MD5+timestamp):', uploadedFile.$id);
      } catch (error) {
        console.error('❌ Error uploading file:', error);
        // If posts bucket fails, try avatars as fallback
        if (error.message && error.message.includes('bucket')) {
          console.log('⚠️ Posts bucket not available, trying avatars bucket...');
          try {
            const { STORAGE_BUCKET_AVATARS } = await import('@/config/appwrite');
            const fileId = generateFileId(file); // Use MD5+timestamp for fallback too
            const uploadedFile = await storage.createFile(
              STORAGE_BUCKET_AVATARS,
              fileId,
              file,
              [`read("any")`]
            );
            mediaUrls.push(uploadedFile.$id);
            console.log('✅ File uploaded to avatars bucket (fallback). File ID:', uploadedFile.$id);
          } catch (fallbackError) {
            console.error('❌ Fallback upload also failed:', fallbackError);
          }
        }
      }
    }

    // If no files uploaded but post has coordinates, generate static map
    let isStaticMap = false;
    if (mediaUrls.length === 0 && postData.latitude && postData.longitude) {
      try {
        const staticMapFileId = await generateAndUploadStaticMap(
          postData.latitude,
          postData.longitude,
          postData.category || 'other'
        );
        if (staticMapFileId) {
          mediaUrls.push(staticMapFileId);
          isStaticMap = true; // Mark that this is a static map
        }
      } catch (error) {
        console.error('Error generating static map:', error);
        // Continue without static map if generation fails
      }
    }

    // Schema support - attributes now exist in the database
    const schemaSupport = { 
      imageUrl: false, // Not using imageUrl anymore
      allowReactions: true, // Now exists in schema
      allowComments: true // Now exists in schema
    };

    // Create post document
    // Images ficam na Storage; guardamos os fileIds em imageUrl (string JSON) para poder reconstruir depois
    const postDataToCreate = {
      userId,
      description: postData.description || '',
      category: postData.category,
      district: postData.district,
      latitude: postData.latitude || null,
      longitude: postData.longitude || null,
      address: postData.address || null,
      isActive: true,
      viewCount: 0
    };

    // Add allowReactions and allowComments - they now exist in the schema
    if (postData.allowReactions !== undefined) {
      postDataToCreate.allowReactions = postData.allowReactions;
    } else {
      postDataToCreate.allowReactions = true; // Default to true
    }

    if (postData.allowComments !== undefined) {
      postDataToCreate.allowComments = postData.allowComments;
    } else {
      postDataToCreate.allowComments = true; // Default to true
    }

    // Guardar fileIds no campo mediaUrls (array de strings) - este campo existe no schema
    if (mediaUrls.length > 0) {
      postDataToCreate.mediaUrls = mediaUrls; // Array of file IDs
      console.log('📸 Saving mediaUrls to database:', mediaUrls);
    }
    
    // Mark if this is a static map (for badge display)
    // Note: isStaticMap is not in the schema, but we'll use it in the frontend
    // We can detect it by checking if coordinates exist and only 1 mediaUrl (the static map)

    const post = await databases.createDocument(
      DATABASE_ID,
      COLLECTIONS.POSTS,
      ID.unique(),
      postDataToCreate
    );

    // Get author info - use listDocuments to avoid 404 if document doesn't exist
    let author = null;
    try {
      const userDocs = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.USERS,
        [Query.equal('$id', userId)]
      );
      if (userDocs.documents.length > 0) {
        const userDoc = userDocs.documents[0];
        author = {
          id: userDoc.$id,
          name: userDoc.username || userDoc.name,
          username: userDoc.username,
          avatarUrl: userDoc.avatarUrl || null
        };
      } else {
        console.warn('User document not found for userId:', userId);
      }
    } catch (error) {
      // User document doesn't exist or error loading - just log and continue
      console.warn('Error loading user document for post author:', error.message);
    }

    // Parse mediaUrls (array de fileIds gerados acima)
    const parsedMediaUrls = mediaUrls;

    return {
      success: true,
      post: {
        id: post.$id,
        userId: post.userId,
        title: post.title || post.description?.substring(0, 100) || 'Novo Post', // Fallback if title doesn't exist
        description: post.description,
        category: post.category,
        district: post.district,
        latitude: post.latitude,
        longitude: post.longitude,
        address: post.address,
        imageUrl: parsedMediaUrls.length > 0 ? parsedMediaUrls[0] : null,
        mediaUrls: parsedMediaUrls,
        // isStaticMap: true if post has coordinates and only 1 mediaUrl (the static map)
        isStaticMap: isStaticMap || (post.latitude && post.longitude && parsedMediaUrls.length === 1),
        isActive: post.isActive,
        allowReactions: post.allowReactions !== undefined ? post.allowReactions : true,
        allowComments: post.allowComments !== undefined ? post.allowComments : true,
        createdAt: post.$createdAt,
        updatedAt: post.$updatedAt,
        profiles: author
      }
    };
  } catch (error) {
    console.error('Error creating post:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao criar post' }
    };
  }
}

/**
 * Update a post
 */
export async function updatePost(postId, postData, files = []) {
  try {
    // Get current user
    const currentUser = await account.get();
    const userId = currentUser.$id;

    // Verify post exists and belongs to user
    const post = await databases.getDocument(DATABASE_ID, COLLECTIONS.POSTS, postId);
    
    if (post.userId !== userId) {
      return {
        success: false,
        error: { message: 'Não tens permissão para editar este post' }
      };
    }

    // Handle file uploads
    const { storage, STORAGE_BUCKET_POSTS, ID } = await import('@/config/appwrite');
    const newMediaUrls = [];
    
    // Keep existing mediaUrls if provided (these are file IDs)
    if (postData.mediaUrls && Array.isArray(postData.mediaUrls) && postData.mediaUrls.length > 0) {
      // These are file IDs, keep them as IDs (not URLs)
      postData.mediaUrls.forEach(fileId => {
        if (fileId) {
          newMediaUrls.push(fileId); // Keep as file ID (hash)
        }
      });
    } else if (postData.mediaUrls) {
      // Try to parse as JSON (backward compatibility)
      try {
        const parsed = Array.isArray(postData.mediaUrls) 
          ? postData.mediaUrls 
          : JSON.parse(postData.mediaUrls);
        parsed.forEach(item => {
          if (item) {
            // If it's already a URL, extract file ID; otherwise treat as file ID
            if (item.startsWith('http://') || item.startsWith('https://')) {
              // Extract file ID from URL (last part before /view)
              const urlParts = item.split('/');
              const fileIdIndex = urlParts.findIndex(part => part === 'files');
              if (fileIdIndex !== -1 && urlParts[fileIdIndex + 1]) {
                newMediaUrls.push(urlParts[fileIdIndex + 1]);
              } else {
                newMediaUrls.push(item);
              }
            } else {
              newMediaUrls.push(item); // Already a file ID
            }
          }
        });
      } catch (e) {
        // Invalid JSON, ignore
      }
    }

    // Upload new files
    for (const file of files) {
      try {
        // Generate unique file ID using MD5 + timestamp
        const fileId = generateFileId(file); // This generates MD5+timestamp file ID
        const uploadedFile = await storage.createFile(
          STORAGE_BUCKET_POSTS, // Use posts bucket
          fileId, // Use MD5+timestamp as file ID
          file,
          [`read("any")`]
        );
        // Store file ID (hash) instead of URL
        newMediaUrls.push(uploadedFile.$id);
      } catch (error) {
        console.error('Error uploading file:', error);
      }
    }

    // Update post
    // Note: title and imageUrl attributes don't exist in Appwrite collection
    const updateData = {};
    if (postData.description !== undefined) updateData.description = postData.description;
    
    // Update mediaUrls if new files were processed
    if (newMediaUrls.length > 0) {
      updateData.mediaUrls = newMediaUrls;
      console.log('📸 Updating mediaUrls in database:', newMediaUrls);
    }
    // Update allowReactions and allowComments - they now exist in the schema
    if (postData.allowReactions !== undefined) updateData.allowReactions = postData.allowReactions;
    if (postData.allowComments !== undefined) updateData.allowComments = postData.allowComments;
    
    // Skip imageUrl update since attribute doesn't exist in collection
    // Images are accessible via Storage API using file IDs

    const updatedPost = await databases.updateDocument(
      DATABASE_ID,
      COLLECTIONS.POSTS,
      postId,
      updateData
    );

    // Get author info - use listDocuments to avoid 404 if document doesn't exist
    let author = null;
    try {
      const userDocs = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.USERS,
        [Query.equal('$id', userId)]
      );
      if (userDocs.documents.length > 0) {
        const userDoc = userDocs.documents[0];
        author = {
          id: userDoc.$id,
          name: userDoc.username || userDoc.name,
          username: userDoc.username,
          avatarUrl: userDoc.avatarUrl || null
        };
      } else {
        console.warn('User document not found for userId:', userId);
      }
    } catch (error) {
      // User document doesn't exist or error loading - just log and continue
      console.warn('Error loading user document for post author:', error.message);
    }

    const parsedMediaUrls = newMediaUrls;

    return {
      success: true,
      message: 'Post atualizado com sucesso',
      post: {
        id: updatedPost.$id,
        userId: updatedPost.userId,
        title: updatedPost.title || updatedPost.description?.substring(0, 100) || 'Novo Post', // Fallback if title doesn't exist
        description: updatedPost.description,
        category: updatedPost.category,
        district: updatedPost.district,
        latitude: updatedPost.latitude,
        longitude: updatedPost.longitude,
        address: updatedPost.address,
        imageUrl: parsedMediaUrls.length > 0 ? parsedMediaUrls[0] : null,
        mediaUrls: parsedMediaUrls,
        isActive: updatedPost.isActive,
        allowReactions: updatedPost.allowReactions !== undefined ? updatedPost.allowReactions : true,
        allowComments: updatedPost.allowComments !== undefined ? updatedPost.allowComments : true,
        createdAt: updatedPost.$createdAt,
        updatedAt: updatedPost.$updatedAt,
        profiles: author
      }
    };
  } catch (error) {
    console.error('Error updating post:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao atualizar post' }
    };
  }
}

/**
 * Delete a post (soft delete)
 */
export async function deletePost(postId) {
  try {
    // Get current user
    const currentUser = await account.get();
    const userId = currentUser.$id;

    // Verify post exists and belongs to user
    const post = await databases.getDocument(DATABASE_ID, COLLECTIONS.POSTS, postId);
    
    if (post.userId !== userId) {
      return {
        success: false,
        error: { message: 'Não tens permissão para eliminar este post' }
      };
    }

    // Soft delete - mark as inactive
    await databases.updateDocument(
      DATABASE_ID,
      COLLECTIONS.POSTS,
      postId,
      { isActive: false }
    );

    return {
      success: true,
      message: 'Post eliminado com sucesso'
    };
  } catch (error) {
    console.error('Error deleting post:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao eliminar post' }
    };
  }
}
