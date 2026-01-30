import api from '../config/api';

export async function toggleReaction(targetType, targetId, reactionType) {
  try {
    const response = await api.post('/reactions', {
      targetType,
      targetId,
      reactionType
    });

    if (response.data.success) {
      return {
        action: response.data.action,
        reactionId: response.data.reactionId,
        reactionType: response.data.reactionType
      };
    }

    throw new Error('Failed to toggle reaction');
  } catch (error) {
    console.error('Error toggling reaction:', error);
    throw error;
  }
}

export async function getPostReactions(postId) {
  try {
    const response = await api.get(`/reactions/post/${postId}`);
    
    if (response.data.success) {
      return response.data.reactions || { counts: { like: 0, dislike: 0 }, userReaction: null };
    }
    
    return { counts: { like: 0, dislike: 0 }, userReaction: null };
  } catch (error) {
    console.error('Error loading post reactions:', error);
    return { counts: { like: 0, dislike: 0 }, userReaction: null };
  }
}

export async function getCommentReactions(commentId) {
  try {
    const response = await api.get(`/reactions/comment/${commentId}`);
    
    if (response.data.success) {
      return response.data.reactions || { counts: { like: 0, dislike: 0 }, userReaction: null };
    }
    
    return { counts: { like: 0, dislike: 0 }, userReaction: null };
  } catch (error) {
    console.error('Error loading comment reactions:', error);
    return { counts: { like: 0, dislike: 0 }, userReaction: null };
  }
}
