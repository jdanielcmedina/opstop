import api from '@/config/api';

export async function getPosts(filters = {}) {
  const { category = 'all', districts = [], limit = 20, offset = 0, sortBy = 'recent' } = filters;

  try {
    const params = new URLSearchParams();
    if (category !== 'all') params.append('category', category);
    if (districts.length > 0) params.append('districts', districts.join(','));
    params.append('limit', limit);
    params.append('offset', offset);
    if (sortBy) params.append('sortBy', sortBy);

    const response = await api.get(`/posts?${params.toString()}`);
    
    if (response.data.success) {
      return {
        posts: response.data.posts || [],
        total: response.data.total || 0
      };
    }
    
    return { posts: [], total: 0 };
  } catch (error) {
    console.error('Error loading posts:', error);
    return { posts: [], total: 0 };
  }
}

export async function getReactions(postIds) {
  if (!postIds || postIds.length === 0) return {};

  try {
    const reactionsByPost = {};
    
    // Initialize all posts with empty counts
    postIds.forEach(postId => {
      reactionsByPost[postId] = { counts: { like: 0, dislike: 0 }, userReaction: null };
    });

    // Fetch reactions for each post
    await Promise.all(
      postIds.map(async (postId) => {
        try {
          const response = await api.get(`/reactions/post/${postId}`);
          if (response.data.success && response.data.reactions) {
            reactionsByPost[postId] = response.data.reactions;
          }
        } catch (error) {
          console.error(`Error loading reactions for post ${postId}:`, error);
        }
      })
    );

    return reactionsByPost;
  } catch (error) {
    console.error('Error loading reactions:', error);
    return {};
  }
}

export async function getCommentCount(postIds) {
  if (!postIds || postIds.length === 0) return {};

  try {
    const counts = {};
    
    // Get comment counts from posts data (already included)
    // Or fetch comments endpoint for each post
    await Promise.all(
      postIds.map(async (postId) => {
        try {
          const response = await api.get(`/comments/post/${postId}`);
          if (response.data.success && response.data.comments) {
            counts[postId] = response.data.comments.length;
          } else {
            counts[postId] = 0;
          }
        } catch (error) {
          counts[postId] = 0;
        }
      })
    );

    return counts;
  } catch (error) {
    console.error('Error loading comment counts:', error);
    return {};
  }
}

// Get top comment (most likes) for each post
export async function getTopComments(postIds) {
  if (!postIds || postIds.length === 0) return {};

  try {
    const topComments = {};
    
    // Fetch comments for each post and find top one
    await Promise.all(
      postIds.map(async (postId) => {
        try {
          const response = await api.get(`/comments/post/${postId}`);
          if (response.data.success && response.data.comments) {
            const comments = response.data.comments;
            
            // Find comment with most likes (check reactions)
            let topComment = null;
            let maxLikes = -1;
            
            for (const comment of comments) {
              const likes = comment.reactions?.counts?.like || 0;
              if (likes > maxLikes) {
                maxLikes = likes;
                topComment = comment;
              }
            }
            
            // If no likes, use first comment
            if (!topComment && comments.length > 0) {
              topComment = comments[0];
            }
            
            if (topComment) {
              // Fetch comment reactions if not already included
              if (!topComment.reactions) {
                try {
                  const reactionResponse = await api.get(`/reactions/comment/${topComment.id}`);
                  if (reactionResponse.data.success) {
                    topComment.reactions = reactionResponse.data.reactions;
                  }
                } catch (error) {
                  // Ignore error
                }
              }
              
              topComments[postId] = topComment;
            }
          }
        } catch (error) {
          console.error(`Error loading top comment for post ${postId}:`, error);
        }
      })
    );

    return topComments;
  } catch (error) {
    console.error('Error loading top comments:', error);
    return {};
  }
}
