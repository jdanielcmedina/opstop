import api from '../config/api';

export async function getComments(postId) {
  try {
    const response = await api.get(`/comments?postId=${postId}`);
    
    if (response.data.success) {
      return response.data.comments || [];
    }
    
    return [];
  } catch (error) {
    console.error('Error loading comments:', error);
    return [];
  }
}

export async function createComment(postId, content, parentCommentId = null, files = []) {
  try {
    const formData = new FormData();
    formData.append('postId', postId);
    formData.append('content', content);
    if (parentCommentId) {
      formData.append('parentCommentId', parentCommentId);
    }
    
    // Add files if any
    if (files && files.length > 0) {
      files.forEach((file) => {
        formData.append('files[]', file);
      });
    }
    
    const response = await api.post('/comments', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    
    if (response.data.success) {
      return response.data.comment;
    }
    
    throw new Error('Failed to create comment');
  } catch (error) {
    console.error('Error creating comment:', error);
    throw error;
  }
}

export async function updateComment(commentId, content, files = [], filesToKeep = []) {
  try {
    const formData = new FormData();
    formData.append('content', content);
    
    // Add new files if any
    if (files && files.length > 0) {
      files.forEach((file) => {
        formData.append('files[]', file);
      });
    }
    
    // Add files to keep if any
    if (filesToKeep && filesToKeep.length > 0) {
      formData.append('filesToKeep', JSON.stringify(filesToKeep));
    }
    
    const response = await api.put(`/comments/${commentId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    
    if (response.data.success) {
      return response.data.comment;
    }
    
    throw new Error('Failed to update comment');
  } catch (error) {
    console.error('Error updating comment:', error);
    throw error;
  }
}

export async function deleteComment(commentId) {
  try {
    const response = await api.delete(`/comments/${commentId}`);
    
    if (response.data.success) {
      return true;
    }
    
    throw new Error('Failed to delete comment');
  } catch (error) {
    console.error('Error deleting comment:', error);
    throw error;
  }
}
