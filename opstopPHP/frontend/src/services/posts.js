import api from '../config/api';

export async function getPosts(filters = {}) {
  const { category = 'all', districts = [], limit = 20, offset = 0, sortBy = 'recent' } = filters;

  try {
    const params = new URLSearchParams();
    if (category !== 'all') params.append('category', category);
    
    // Ensure districts is an array and join with comma (no JSON, just comma-separated string)
    // Districts should already be an array from Home.jsx, but normalize just in case
    let districtsArray = [];
    if (Array.isArray(districts)) {
      districtsArray = districts;
    } else if (districts) {
      // If it's a string, check if it's JSON (but should not be at this point)
      if (typeof districts === 'string' && districts.trim().startsWith('[')) {
        try {
          const parsed = JSON.parse(districts);
          districtsArray = Array.isArray(parsed) ? parsed : [];
        } catch {
          // If parse fails, treat as single district name
          districtsArray = [districts.trim()];
        }
      } else {
        // Single district name
        districtsArray = [districts];
      }
    }
    
    if (districtsArray.length > 0) {
      // Join with comma - simple format: "coimbra,porto,braga" (no JSON encoding)
      params.append('districts', districtsArray.join(','));
    }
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

export async function createPost(postData) {
  try {
    const formData = new FormData();
    formData.append('description', postData.description || '');
    formData.append('category', postData.category || '');
    formData.append('district', postData.district || '');
    if (postData.latitude) formData.append('latitude', postData.latitude);
    if (postData.longitude) formData.append('longitude', postData.longitude);
    if (postData.address) formData.append('address', postData.address);
    if (postData.allowReactions !== undefined) formData.append('allowReactions', postData.allowReactions);
    if (postData.allowComments !== undefined) formData.append('allowComments', postData.allowComments);
    
    // Add files if any
    if (postData.files && postData.files.length > 0) {
      postData.files.forEach((file) => {
        formData.append('files[]', file);
      });
    }
    
    const response = await api.post('/posts', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    
    if (response.data.success) {
      return response.data.post;
    }
    
    throw new Error('Failed to create post');
  } catch (error) {
    console.error('Error creating post:', error);
    throw error;
  }
}

export async function updatePost(postId, postData) {
  try {
    const formData = new FormData();
    if (postData.description !== undefined) formData.append('description', postData.description);
    if (postData.category) formData.append('category', postData.category);
    if (postData.district) formData.append('district', postData.district);
    if (postData.latitude !== undefined) formData.append('latitude', postData.latitude);
    if (postData.longitude !== undefined) formData.append('longitude', postData.longitude);
    if (postData.address) formData.append('address', postData.address);
    if (postData.allowReactions !== undefined) formData.append('allowReactions', postData.allowReactions);
    if (postData.allowComments !== undefined) formData.append('allowComments', postData.allowComments);
    
    // Add new files if any
    if (postData.files && postData.files.length > 0) {
      postData.files.forEach((file) => {
        formData.append('files[]', file);
      });
    }
    
    // Add files to keep if any
    if (postData.filesToKeep && postData.filesToKeep.length > 0) {
      formData.append('filesToKeep', JSON.stringify(postData.filesToKeep));
    }
    
    const response = await api.put(`/posts/${postId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    
    if (response.data.success) {
      return response.data.post;
    }
    
    throw new Error('Failed to update post');
  } catch (error) {
    console.error('Error updating post:', error);
    throw error;
  }
}

export async function deletePost(postId) {
  try {
    const response = await api.delete(`/posts/${postId}`);
    
    if (response.data.success) {
      return true;
    }
    
    throw new Error('Failed to delete post');
  } catch (error) {
    console.error('Error deleting post:', error);
    throw error;
  }
}

export async function getPostById(postId) {
  try {
    const response = await api.get(`/posts/${postId}`);
    
    if (response.data.success) {
      return response.data.post;
    }
    
    return null;
  } catch (error) {
    console.error('Error loading post:', error);
    return null;
  }
}
