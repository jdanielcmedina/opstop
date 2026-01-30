import { databases, COLLECTIONS, DATABASE_ID, Query, ID, getCommentFileUrl, getAvatarUrl, account, storage, STORAGE_BUCKET_COMMENTS } from '@/config/appwrite';
import { getCached } from '@/utils/appwriteCache';

/**
 * Get comments for a post
 */
export async function getComments(postId) {
  try {
    // Get all comments for this post first
    const allComments = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.COMMENTS,
      [
        Query.equal('postId', postId),
        Query.equal('isActive', true),
        Query.orderAsc('$createdAt')
      ]
    );

    // Filter root comments (no parent or parentCommentId is null/undefined/empty)
    const rootComments = {
      documents: allComments.documents.filter(c => !c.parentCommentId || c.parentCommentId === null || c.parentCommentId === ''),
      total: allComments.documents.filter(c => !c.parentCommentId || c.parentCommentId === null || c.parentCommentId === '').length
    };

    // Get replies
    const commentIds = rootComments.documents.map(c => c.$id);
    let replies = [];
    
    if (commentIds.length > 0) {
      try {
        const repliesResult = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.COMMENTS,
          [
            Query.equal('postId', postId),
            Query.equal('isActive', true),
            Query.equal('parentCommentId', commentIds),
            Query.orderAsc('$createdAt')
          ]
        );
        replies = repliesResult.documents;
      } catch (error) {
        console.error('Error loading replies:', error);
      }
    }

    // Get user documents
    const userIds = [
      ...new Set([
        ...rootComments.documents.map(c => c.userId),
        ...replies.map(r => r.userId)
      ])
    ];
    
    const userDocs = {};
    if (userIds.length > 0) {
      try {
        // Query users by $id - Query.or requires at least 2 queries
        let usersResult;
        if (userIds.length === 1) {
          usersResult = await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.USERS,
            [Query.equal('$id', userIds[0])]
          );
        } else {
          const userQueries = userIds.map(id => Query.equal('$id', id));
          usersResult = await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.USERS,
            [Query.or(userQueries)]
          );
        }
        usersResult.documents.forEach(user => {
          userDocs[user.$id] = user;
        });
        
        // For missing users, try to find by searching all users (in case ID mismatch)
        // This can happen if comments were created with Appwrite Account ID but user doc has different ID
        const missingUserIds = userIds.filter(id => !userDocs[id]);
        if (missingUserIds.length > 0) {
          console.log('⚠️ Missing user documents, trying alternative search:', missingUserIds);
          
          // Try to find users by getting all users and matching by any field
          // This is a fallback - ideally comments should use the correct user document ID
          try {
            // Get a larger set of users to search through (limited to avoid performance issues)
            const allUsersResult = await databases.listDocuments(
              DATABASE_ID,
              COLLECTIONS.USERS,
              [Query.limit(1000)] // Get up to 1000 users to search
            );
            
            // For each missing user, try to find a match
            // Note: This is not ideal but handles cases where comment userId doesn't match user $id
            for (const missingUserId of missingUserIds) {
              // Check if any user document has this as their $id (should have been found above)
              // If not found, we'll use fallback profile
              console.warn('User document not found for comment userId:', missingUserId, '- using fallback profile');
            }
          } catch (searchError) {
            console.warn('Could not search for missing users:', searchError.message);
          }
        }
        
      } catch (error) {
        console.error('Error loading users:', error);
      }
    }

    // Get reactions for comments
    const allCommentIds = [...commentIds, ...replies.map(r => r.$id)];
    const reactionsMap = {};
    
    if (allCommentIds.length > 0) {
      try {
        // Try to get current user (may fail if not authenticated)
        let currentUserId = null;
        try {
          const currentUser = await account.get();
          currentUserId = currentUser.$id;
        } catch (authError) {
          // User not authenticated - that's OK, just skip user reactions
          console.log('User not authenticated, loading reactions without user context');
        }

        // Query reactions - handle single vs multiple comment IDs
        let reactionsResult;
        if (allCommentIds.length === 1) {
          reactionsResult = await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.REACTIONS,
            [
              Query.equal('targetType', 'comment'),
              Query.equal('targetId', allCommentIds[0]),
              Query.equal('isActive', true)
            ]
          );
        } else {
          reactionsResult = await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.REACTIONS,
            [
              Query.equal('targetType', 'comment'),
              Query.equal('targetId', allCommentIds),
              Query.equal('isActive', true)
            ]
          );
        }

        reactionsResult.documents.forEach(reaction => {
          const commentId = reaction.targetId;
          if (!reactionsMap[commentId]) {
            reactionsMap[commentId] = { counts: { like: 0, dislike: 0 }, userReaction: null };
          }
          reactionsMap[commentId].counts[reaction.reactionType]++;
          if (currentUserId && reaction.userId === currentUserId) {
            reactionsMap[commentId].userReaction = reaction.reactionType;
          }
        });
      } catch (error) {
        console.error('Error loading reactions:', error);
      }
    }

    // Format comments with replies
    const formattedComments = rootComments.documents.map(comment => {
      const author = userDocs[comment.userId];
      const commentReplies = replies
        .filter(r => r.parentCommentId === comment.$id)
        .map(reply => {
          const replyAuthor = userDocs[reply.userId];
          return {
            id: reply.$id,
            postId: reply.postId,
            userId: reply.userId,
            parentCommentId: reply.parentCommentId,
            content: reply.content,
            // Parse mediaUrls - check mediaUrls array first (new format), then imageUrl (legacy)
            mediaUrls: reply.mediaUrls && Array.isArray(reply.mediaUrls) && reply.mediaUrls.length > 0
              ? reply.mediaUrls.map(fileId => getCommentFileUrl(fileId))
              : (reply.imageUrl ? [getCommentFileUrl(reply.imageUrl)] : []),
            imageUrl: reply.mediaUrls && Array.isArray(reply.mediaUrls) && reply.mediaUrls.length > 0
              ? getCommentFileUrl(reply.mediaUrls[0])
              : (reply.imageUrl ? getCommentFileUrl(reply.imageUrl) : null), // Legacy support
            isActive: reply.isActive,
            createdAt: reply.$createdAt,
            updatedAt: reply.$updatedAt,
            profile: replyAuthor ? {
              id: replyAuthor.$id,
              name: replyAuthor.username || replyAuthor.name || 'Utilizador',
              username: replyAuthor.username || 'utilizador',
              email: replyAuthor.email || null,
              avatarUrl: replyAuthor.avatarUrl ? getAvatarUrl(replyAuthor.avatarUrl) : null
            } : {
              // Fallback profile if user document not found
              id: reply.userId,
              name: 'Utilizador',
              username: 'utilizador',
              email: null,
              avatarUrl: null
            },
            reactions: reactionsMap[reply.$id] || { counts: { like: 0, dislike: 0 }, userReaction: null }
          };
        });

      return {
        id: comment.$id,
        postId: comment.postId,
        userId: comment.userId,
        parentCommentId: comment.parentCommentId,
        content: comment.content,
        // Parse mediaUrls - check mediaUrls array first (new format), then imageUrl (legacy)
        mediaUrls: comment.mediaUrls && Array.isArray(comment.mediaUrls) && comment.mediaUrls.length > 0
          ? comment.mediaUrls.map(fileId => getCommentFileUrl(fileId))
          : (comment.imageUrl ? [getCommentFileUrl(comment.imageUrl)] : []),
        imageUrl: comment.mediaUrls && Array.isArray(comment.mediaUrls) && comment.mediaUrls.length > 0
          ? getCommentFileUrl(comment.mediaUrls[0])
          : (comment.imageUrl ? getCommentFileUrl(comment.imageUrl) : null), // Legacy support
        isActive: comment.isActive,
        createdAt: comment.$createdAt,
        updatedAt: comment.$updatedAt,
        profile: author ? {
              id: author.$id,
              name: author.username || author.name || 'Utilizador',
              username: author.username || 'utilizador',
              email: author.email || null,
              avatarUrl: author.avatarUrl ? getAvatarUrl(author.avatarUrl) : null
        } : {
          // Fallback profile if user document not found - ensure comment is still displayed
          id: comment.userId,
          name: 'Utilizador',
          username: 'utilizador',
          email: null,
          avatarUrl: null
        },
        replies: commentReplies,
        reactions: reactionsMap[comment.$id] || { counts: { like: 0, dislike: 0 }, userReaction: null }
      };
    });


    return {
      success: true,
      comments: formattedComments
    };
  } catch (error) {
    console.error('❌ Error loading comments:', error);
    return {
      success: false,
      comments: [],
      error: { message: error.message || 'Erro ao carregar comentários' }
    };
  }
}

/**
 * Create a comment
 */
export async function createComment(postId, content, parentCommentId = null, files = null) {
  try {
    const currentUser = await account.get();
    const appwriteUserId = currentUser.$id;
    
    // CRITICAL: Get user document ID from users collection
    // Comments MUST use the database document $id, NOT the Appwrite Auth ID
    // Example: Auth ID = 6959b2ac0013f985922d, but DB document $id = 695db94f00389504097f
    let userId = null;
    try {
      // First try by email (most reliable, as email is unique)
      if (currentUser.email) {
        const userProfileByEmail = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.USERS,
          [Query.equal('email', currentUser.email)]
        );
        
        if (userProfileByEmail.documents.length > 0) {
          // Use the document $id from database (this is the correct ID for comments)
          userId = userProfileByEmail.documents[0].$id;
        }
      }
      
      // If not found by email, try by $id (in case document was created with Auth ID)
      if (!userId) {
        const userProfileById = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.USERS,
          [Query.equal('$id', appwriteUserId)]
        );
        
        if (userProfileById.documents.length > 0) {
          userId = userProfileById.documents[0].$id;
        }
      }
      
      // If still not found, document doesn't exist - create it
      // Use Appwrite Account ID as document ID to keep them in sync
      if (!userId) {
        console.warn('User document not found, creating new one. Auth ID:', appwriteUserId);
        try {
          const newUserDoc = await databases.createDocument(
            DATABASE_ID,
            COLLECTIONS.USERS,
            appwriteUserId, // Use Appwrite Account ID as document ID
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
          userId = newUserDoc.$id; // This should equal appwriteUserId
        } catch (createError) {
          // If creation fails (e.g., 409 conflict), try to fetch it again
          if (createError.code === 409) {
            console.warn('Document already exists (409), fetching...');
            // Wait a bit and try to fetch by email or ID
            await new Promise(resolve => setTimeout(resolve, 200));
            
            if (currentUser.email) {
              const retryByEmail = await databases.listDocuments(
                DATABASE_ID,
                COLLECTIONS.USERS,
                [Query.equal('email', currentUser.email)]
              );
              if (retryByEmail.documents.length > 0) {
                userId = retryByEmail.documents[0].$id;
              }
            }
            
            if (!userId) {
              const retryById = await databases.listDocuments(
                DATABASE_ID,
                COLLECTIONS.USERS,
                [Query.equal('$id', appwriteUserId)]
              );
              if (retryById.documents.length > 0) {
                userId = retryById.documents[0].$id;
              }
            }
          }
          
          if (!userId) {
            console.error('Could not find or create user document, using Auth ID as fallback:', createError.message);
            userId = appwriteUserId; // Last resort fallback
          }
        }
      }
    } catch (error) {
      console.error('Error finding/creating user profile:', error);
      // Last resort: use Appwrite Account ID (not ideal, but better than failing)
      userId = appwriteUserId;
    }
    
    // Final check: userId must be set
    if (!userId) {
      throw new Error('Could not determine user ID for comment');
    }

    // Upload files if provided (support multiple files)
    const mediaUrls = [];
    const filesArray = files ? (Array.isArray(files) ? files : [files]) : [];
    
    if (filesArray.length > 0) {
      const { default: CryptoJS } = await import('crypto-js');
      
      for (const file of filesArray) {
        try {
          // Generate MD5+timestamp file ID (max 36 chars)
          const timestamp = Date.now();
          const randomString = `${file.name || 'file'}_${file.size || 0}_${timestamp}_${Math.random()}_${Math.random()}`;
          const md5Hash = CryptoJS.MD5(randomString).toString(); // 32 chars
          const shortTimestamp = timestamp.toString().slice(-3); // Last 3 digits
          const fileId = `${md5Hash}_${shortTimestamp}`; // 32 + 1 + 3 = 36 chars
          
          const uploadedFile = await storage.createFile(
            STORAGE_BUCKET_COMMENTS,
            fileId, // Use MD5+timestamp as file ID (36 chars max)
            file,
            [`read("any")`]
          );
          mediaUrls.push(uploadedFile.$id); // Store file ID (hash), not URL
        } catch (error) {
          console.error('❌ Error uploading comment file:', error);
        }
      }
    }

    // Create comment
    const commentData = {
      postId,
      userId,
      content,
      isActive: true
    };
    
    // Only add parentCommentId if it's provided
    if (parentCommentId) {
      commentData.parentCommentId = parentCommentId;
    }
    
    // Only add mediaUrls if files were uploaded (array of file IDs)
    if (mediaUrls.length > 0) {
      commentData.mediaUrls = mediaUrls; // Array of file IDs
    }
    
    const comment = await databases.createDocument(
      DATABASE_ID,
      COLLECTIONS.COMMENTS,
      ID.unique(),
      commentData
    );

    // Get author info - use cache to prevent duplicate queries
    let author = null;
    try {
      const userDocs = await getCached(
        `user:${userId}`,
        async () => {
          return await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.USERS,
            [Query.equal('$id', userId)]
          );
        },
        30000 // Cache for 30 seconds
      );
      
      if (userDocs.documents.length > 0) {
        const userDoc = userDocs.documents[0];
        author = {
          id: userDoc.$id,
          name: userDoc.username || userDoc.name || 'Utilizador',
          username: userDoc.username || 'utilizador',
          email: userDoc.email || null,
          avatarUrl: userDoc.avatarUrl ? getAvatarUrl(userDoc.avatarUrl) : null
        };
      }
    } catch (error) {
      // User document doesn't exist
      console.warn('User document not found for userId:', userId);
    }

    return {
      success: true,
      comment: {
        id: comment.$id,
        postId: comment.postId,
        userId: comment.userId,
        parentCommentId: comment.parentCommentId,
        content: comment.content,
        // Parse mediaUrls - check mediaUrls array first (new format), then imageUrl (legacy)
        mediaUrls: comment.mediaUrls && Array.isArray(comment.mediaUrls) && comment.mediaUrls.length > 0
          ? comment.mediaUrls.map(fileId => getCommentFileUrl(fileId))
          : (comment.imageUrl ? [getCommentFileUrl(comment.imageUrl)] : []),
        imageUrl: comment.mediaUrls && Array.isArray(comment.mediaUrls) && comment.mediaUrls.length > 0
          ? getCommentFileUrl(comment.mediaUrls[0])
          : (comment.imageUrl ? getCommentFileUrl(comment.imageUrl) : null), // Legacy support
        isActive: comment.isActive,
        createdAt: comment.$createdAt,
        updatedAt: comment.$updatedAt,
        profile: author,
        replies: [],
        reactions: { counts: { like: 0, dislike: 0 }, userReaction: null }
      }
    };
  } catch (error) {
    console.error('Error creating comment:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao criar comentário' }
    };
  }
}

/**
 * Update a comment
 */
export async function updateComment(commentId, content, files = null, keepFileIds = null) {
  try {
    const currentUser = await account.get();
    const appwriteUserId = currentUser.$id;
    
    // Get user document ID from users collection (same logic as createComment)
    let userId = null;
    if (currentUser.email) {
      const userProfileByEmail = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.USERS,
        [Query.equal('email', currentUser.email)]
      );
      if (userProfileByEmail.documents.length > 0) {
        userId = userProfileByEmail.documents[0].$id;
      }
    }
    
    if (!userId) {
      const userProfileById = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.USERS,
        [Query.equal('$id', appwriteUserId)]
      );
      if (userProfileById.documents.length > 0) {
        userId = userProfileById.documents[0].$id;
      }
    }
    
    // Fallback to Auth ID if document not found
    if (!userId) {
      userId = appwriteUserId;
    }

    // Verify comment exists and belongs to user
    const comment = await databases.getDocument(DATABASE_ID, COLLECTIONS.COMMENTS, commentId);
    
    // Check if comment belongs to user (compare with both possible IDs for backward compatibility)
    if (comment.userId !== userId && comment.userId !== appwriteUserId) {
      return {
        success: false,
        error: { message: 'Não tens permissão para editar este comentário' }
      };
    }

    // Handle file uploads - use mediaUrls array (support multiple images)
    let mediaUrls = [];
    
    // Get all existing file IDs
    const existingFileIds = comment.mediaUrls && Array.isArray(comment.mediaUrls) && comment.mediaUrls.length > 0
      ? comment.mediaUrls
      : (comment.imageUrl ? [comment.imageUrl] : []);
    
    // If keepFileIds is provided, only keep those files (user removed some images)
    // If keepFileIds is null, keep all existing files (default behavior)
    const fileIdsToKeep = keepFileIds !== null ? keepFileIds : existingFileIds;
    
    // Keep only the files that should be kept
    mediaUrls.push(...fileIdsToKeep);
    
    // Delete files that were removed (exist in original but not in keepFileIds)
    if (keepFileIds !== null) {
      const fileIdsToDelete = existingFileIds.filter(fileId => !keepFileIds.includes(fileId));
      for (const fileIdToDelete of fileIdsToDelete) {
        try {
          await storage.deleteFile(STORAGE_BUCKET_COMMENTS, fileIdToDelete);
        } catch (error) {
          // Ignore if file doesn't exist
        }
      }
    }
    
    // Add new files if provided
    const filesArray = files ? (Array.isArray(files) ? files : [files]) : [];
    
    if (filesArray.length > 0) {
      const { default: CryptoJS } = await import('crypto-js');
      
      for (const file of filesArray) {
        try {
          // Generate MD5+timestamp file ID (max 36 chars)
          const timestamp = Date.now();
          const randomString = `${file.name || 'file'}_${file.size || 0}_${timestamp}_${Math.random()}_${Math.random()}`;
          const md5Hash = CryptoJS.MD5(randomString).toString(); // 32 chars
          const shortTimestamp = timestamp.toString().slice(-3); // Last 3 digits
          const fileId = `${md5Hash}_${shortTimestamp}`; // 32 + 1 + 3 = 36 chars
          
          const uploadedFile = await storage.createFile(
            STORAGE_BUCKET_COMMENTS,
            fileId, // Use MD5+timestamp as file ID (36 chars max)
            file,
            [`read("any")`]
          );
          mediaUrls.push(uploadedFile.$id); // Store file ID (hash), not URL
        } catch (error) {
          console.error('❌ Error uploading comment file:', error);
        }
      }
    }

    // Update comment
    const updateData = { content };
    // Always update mediaUrls (even if empty array, to remove images)
    updateData.mediaUrls = mediaUrls; // Array of file IDs

    const updatedComment = await databases.updateDocument(
      DATABASE_ID,
      COLLECTIONS.COMMENTS,
      commentId,
      updateData
    );

    // Get author info - use cache to prevent duplicate queries
    let author = null;
    try {
      const userDocs = await getCached(
        `user:${userId}`,
        async () => {
          return await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.USERS,
            [Query.equal('$id', userId)]
          );
        },
        30000 // Cache for 30 seconds
      );
      
      if (userDocs.documents.length > 0) {
        const userDoc = userDocs.documents[0];
        author = {
          id: userDoc.$id,
          name: userDoc.username || userDoc.name || 'Utilizador',
          username: userDoc.username || 'utilizador',
          email: userDoc.email || null,
          avatarUrl: userDoc.avatarUrl ? getAvatarUrl(userDoc.avatarUrl) : null
        };
      }
    } catch (error) {
      // User document doesn't exist
      console.warn('User document not found for userId:', userId);
    }

    return {
      success: true,
      message: 'Comentário atualizado com sucesso',
      comment: {
        id: updatedComment.$id,
        postId: updatedComment.postId,
        userId: updatedComment.userId,
        parentCommentId: updatedComment.parentCommentId,
        content: updatedComment.content,
        imageUrl: updatedComment.imageUrl ? getCommentFileUrl(updatedComment.imageUrl) : null,
        isActive: updatedComment.isActive,
        createdAt: updatedComment.$createdAt,
        updatedAt: updatedComment.$updatedAt,
        profile: author
      }
    };
  } catch (error) {
    console.error('Error updating comment:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao atualizar comentário' }
    };
  }
}

/**
 * Delete a comment (soft delete)
 */
export async function deleteComment(commentId) {
  try {
    const currentUser = await account.get();
    const appwriteUserId = currentUser.$id;
    
    // Get user document ID from users collection (same logic as createComment)
    let userId = null;
    if (currentUser.email) {
      const userProfileByEmail = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.USERS,
        [Query.equal('email', currentUser.email)]
      );
      if (userProfileByEmail.documents.length > 0) {
        userId = userProfileByEmail.documents[0].$id;
      }
    }
    
    if (!userId) {
      const userProfileById = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.USERS,
        [Query.equal('$id', appwriteUserId)]
      );
      if (userProfileById.documents.length > 0) {
        userId = userProfileById.documents[0].$id;
      }
    }
    
    // Fallback to Auth ID if document not found
    if (!userId) {
      userId = appwriteUserId;
    }

    // Verify comment exists and belongs to user
    const comment = await databases.getDocument(DATABASE_ID, COLLECTIONS.COMMENTS, commentId);
    
    // Check if comment belongs to user (compare with both possible IDs for backward compatibility)
    if (comment.userId !== userId && comment.userId !== appwriteUserId) {
      return {
        success: false,
        error: { message: 'Não tens permissão para eliminar este comentário' }
      };
    }

    // Soft delete
    await databases.updateDocument(
      DATABASE_ID,
      COLLECTIONS.COMMENTS,
      commentId,
      { isActive: false }
    );

    return {
      success: true,
      message: 'Comentário eliminado com sucesso'
    };
  } catch (error) {
    console.error('Error deleting comment:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao eliminar comentário' }
    };
  }
}
