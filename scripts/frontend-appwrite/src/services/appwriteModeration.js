import { databases, COLLECTIONS, DATABASE_ID, Query, account } from '@/config/appwrite';

/**
 * Check moderator status for current user
 * Uses Appwrite labels: "moderator" or "moderator:Porto" or "moderator:Lisboa,Porto"
 */
export async function checkModeratorStatus() {
  try {
    const currentUser = await account.get();

    // Check if user is admin (based on labels)
    const isAdmin = currentUser.labels && currentUser.labels.includes('admin');

    // Check if user is moderator from labels
    // Labels format: "moderator" or "moderator:Porto" or "moderator:Lisboa,Porto"
    const moderatorLabels = currentUser.labels?.filter(label => 
      label.startsWith('moderator')
    ) || [];
    
    const isModerator = moderatorLabels.length > 0;
    
    // Extract districts from labels
    let districts = [];
    if (isModerator) {
      moderatorLabels.forEach(label => {
        if (label.includes(':')) {
          const labelDistricts = label.split(':')[1].split(',').map(d => d.trim());
          districts.push(...labelDistricts);
        }
      });
      // Remove duplicates
      districts = [...new Set(districts)];
    }

    return {
      success: true,
      isModerator: isModerator || isAdmin,
      isAdmin,
      districts
    };
  } catch (error) {
    console.error('Error checking moderator status:', error);
    return {
      success: false,
      isModerator: false,
      isAdmin: false,
      districts: []
    };
  }
}

/**
 * Get all moderators (admin only)
 * Uses Appwrite labels - searches for users with "moderator" label
 * Note: This requires listing all users and filtering by labels (frontend limitation)
 */
export async function getModerators() {
  try {
    // Get all users and filter by moderator labels
    // Note: Appwrite frontend SDK doesn't support filtering by labels directly
    // We need to get users and check their labels
    const allUsers = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.USERS,
      [Query.limit(1000)] // Get up to 1000 users
    );

    // Filter users with moderator labels
    const moderators = [];
    
    // We need to get Appwrite Auth users to check labels
    // Since we can't query by labels from frontend, we'll return a message
    // that labels need to be managed from Appwrite Console or backend
    
    // For now, return empty array with a note
    // Labels should be managed via Appwrite Console: Users > [User] > Labels
    // Format: "moderator" or "moderator:Porto" or "moderator:Lisboa,Porto"
    
    return {
      success: true,
      moderators: [],
      message: 'Moderadores são geridos através de labels no Appwrite Console. Adiciona a label "moderator" ou "moderator:Distrito" ao utilizador.'
    };
  } catch (error) {
    console.error('Error getting moderators:', error);
    return {
      success: false,
      moderators: [],
      error: { message: error.message || 'Erro ao carregar moderadores' }
    };
  }
}

/**
 * Add moderator (admin only)
 * Note: Labels cannot be updated from frontend - requires backend API or Appwrite Console
 * This function returns instructions for manual setup
 */
export async function addModerator(userId, district) {
  try {
    // Frontend cannot update Appwrite user labels directly
    // Labels must be updated via:
    // 1. Appwrite Console: Users > [User] > Labels > Add "moderator:Porto"
    // 2. Backend API with API key using Users.updateLabels()
    
    const label = district ? `moderator:${district}` : 'moderator';
    
    return {
      success: false,
      error: { 
        message: `Para adicionar moderador, adiciona a label "${label}" no Appwrite Console (Users > ${userId} > Labels) ou através da API backend.`
      },
      instructions: {
        label: label,
        userId: userId,
        method: 'Appwrite Console ou Backend API'
      }
    };
  } catch (error) {
    console.error('Error adding moderator:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao adicionar moderador' }
    };
  }
}

/**
 * Remove moderator (admin only)
 * Note: Labels cannot be updated from frontend - requires backend API or Appwrite Console
 * This function returns instructions for manual setup
 */
export async function removeModerator(userId) {
  try {
    // Frontend cannot update Appwrite user labels directly
    // Labels must be removed via:
    // 1. Appwrite Console: Users > [User] > Labels > Remove "moderator" labels
    // 2. Backend API with API key using Users.updateLabels()
    
    return {
      success: false,
      error: { 
        message: `Para remover moderador, remove as labels "moderator" no Appwrite Console (Users > ${userId} > Labels) ou através da API backend.`
      },
      instructions: {
        userId: userId,
        method: 'Appwrite Console ou Backend API'
      }
    };
  } catch (error) {
    console.error('Error removing moderator:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao remover moderador' }
    };
  }
}

/**
 * Delete post as moderator
 */
export async function deletePostAsModerator(postId, reason) {
  try {
    // Soft delete: mark post as inactive
    await databases.updateDocument(
      DATABASE_ID,
      COLLECTIONS.POSTS,
      postId,
      {
        isActive: false
      }
    );

    // Log moderation action
    try {
      const currentUser = await account.get();
      const { ID } = await import('@/config/appwrite');
      
      await databases.createDocument(
        DATABASE_ID,
        COLLECTIONS.MODERATION_ACTIONS,
        ID.unique(),
        {
          moderatorId: currentUser.$id,
          actionType: 'delete_post',
          targetType: 'post',
          targetId: postId,
          reason,
          createdAt: new Date().toISOString()
        }
      );
    } catch (logError) {
      console.warn('Error logging moderation action:', logError);
      // Don't fail if logging fails
    }

    return {
      success: true,
      message: 'Publicação eliminada com sucesso'
    };
  } catch (error) {
    console.error('Error deleting post:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao eliminar publicação' }
    };
  }
}

/**
 * Delete comment as moderator
 */
export async function deleteCommentAsModerator(commentId, reason) {
  try {
    // Soft delete: mark comment as inactive
    await databases.updateDocument(
      DATABASE_ID,
      COLLECTIONS.COMMENTS,
      commentId,
      {
        isActive: false
      }
    );

    // Log moderation action
    try {
      const currentUser = await account.get();
      const { ID } = await import('@/config/appwrite');
      
      await databases.createDocument(
        DATABASE_ID,
        COLLECTIONS.MODERATION_ACTIONS,
        ID.unique(),
        {
          moderatorId: currentUser.$id,
          actionType: 'delete_comment',
          targetType: 'comment',
          targetId: commentId,
          reason,
          createdAt: new Date().toISOString()
        }
      );
    } catch (logError) {
      console.warn('Error logging moderation action:', logError);
      // Don't fail if logging fails
    }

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

/**
 * Get moderation actions (admin only)
 */
export async function getModerationActions(limit = 50, offset = 0) {
  try {
    const actions = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.MODERATION_ACTIONS,
      [
        Query.orderDesc('$createdAt'),
        Query.limit(limit),
        Query.offset(offset)
      ]
    );

    // Get moderator info for each action
    const moderatorIds = [...new Set(actions.documents.map(a => a.moderatorId))];
    const moderatorDocs = {};
    
    if (moderatorIds.length > 0) {
      try {
        const moderatorQueries = moderatorIds.map(id => Query.equal('$id', id));
        const moderatorsResult = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.USERS,
          [Query.or(moderatorQueries)]
        );
        moderatorsResult.documents.forEach(user => {
          moderatorDocs[user.$id] = user;
        });
      } catch (error) {
        console.error('Error loading moderator users:', error);
      }
    }

    const formattedActions = actions.documents.map(action => ({
      id: action.$id,
      moderatorId: action.moderatorId,
      moderator: moderatorDocs[action.moderatorId] ? {
        id: moderatorDocs[action.moderatorId].$id,
        username: moderatorDocs[action.moderatorId].username
      } : null,
      actionType: action.actionType,
      targetType: action.targetType,
      targetId: action.targetId,
      reason: action.reason,
      createdAt: action.$createdAt || action.createdAt
    }));

    return {
      success: true,
      actions: formattedActions,
      total: actions.total
    };
  } catch (error) {
    console.error('Error getting moderation actions:', error);
    return {
      success: false,
      actions: [],
      total: 0,
      error: { message: error.message || 'Erro ao carregar ações de moderação' }
    };
  }
}
