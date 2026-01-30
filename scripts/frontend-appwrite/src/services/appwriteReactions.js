import { databases, COLLECTIONS, DATABASE_ID, Query, ID, account } from '@/config/appwrite';

/**
 * Get reactions for posts or comments
 */
export async function getReactions(targetType, targetIds) {
  if (!targetIds || targetIds.length === 0) return {};

  try {
    const currentUser = await account.get();
    const currentUserId = currentUser.$id;

    const reactionsResult = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.REACTIONS,
      [
        Query.equal('targetType', targetType),
        Query.equal('targetId', targetIds),
        Query.equal('isActive', true)
      ]
    );

    const reactionsMap = {};
    
    // Initialize all targets with empty counts
    targetIds.forEach(targetId => {
      reactionsMap[targetId] = { counts: { like: 0, dislike: 0 }, userReaction: null };
    });

    // Build reactions map
    reactionsResult.documents.forEach(reaction => {
      const targetId = reaction.targetId;
      if (!reactionsMap[targetId]) {
        reactionsMap[targetId] = { counts: { like: 0, dislike: 0 }, userReaction: null };
      }
      reactionsMap[targetId].counts[reaction.reactionType]++;
      if (reaction.userId === currentUserId) {
        reactionsMap[targetId].userReaction = reaction.reactionType;
      }
    });

    return reactionsMap;
  } catch (error) {
    console.error('Error loading reactions:', error);
    // Return empty map if user not authenticated
    const emptyMap = {};
    targetIds.forEach(targetId => {
      emptyMap[targetId] = { counts: { like: 0, dislike: 0 }, userReaction: null };
    });
    return emptyMap;
  }
}

/**
 * Toggle reaction (like/dislike)
 */
export async function toggleReaction(targetType, targetId, reactionType) {
  try {
    const currentUser = await account.get();
    const userId = currentUser.$id;

    // Check if user already has a reaction
    const existingReactions = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.REACTIONS,
      [
        Query.equal('targetType', targetType),
        Query.equal('targetId', targetId),
        Query.equal('userId', userId),
        Query.equal('isActive', true)
      ]
    );

    if (existingReactions.documents.length > 0) {
      const existingReaction = existingReactions.documents[0];
      
      if (existingReaction.reactionType === reactionType) {
        // Remove reaction (toggle off)
        await databases.updateDocument(
          DATABASE_ID,
          COLLECTIONS.REACTIONS,
          existingReaction.$id,
          { isActive: false }
        );
        
        return {
          success: true,
          reaction: null,
          removed: true
        };
      } else {
        // Change reaction type
        const updated = await databases.updateDocument(
          DATABASE_ID,
          COLLECTIONS.REACTIONS,
          existingReaction.$id,
          { reactionType }
        );
        
        return {
          success: true,
          reaction: updated.reactionType,
          removed: false
        };
      }
    } else {
      // Create new reaction
      const reaction = await databases.createDocument(
        DATABASE_ID,
        COLLECTIONS.REACTIONS,
        ID.unique(),
        {
          userId,
          targetType,
          targetId,
          reactionType,
          isActive: true
        }
      );
      
      return {
        success: true,
        reaction: reaction.reactionType,
        removed: false
      };
    }
  } catch (error) {
    console.error('Error toggling reaction:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao reagir' }
    };
  }
}
