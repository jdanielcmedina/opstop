import api from '../config/api';

export async function getCurrentUserProfile() {
  try {
    const response = await api.get('/users/me');
    
    if (response.data.success) {
      return {
        success: true,
        user: response.data.user
      };
    }
    
    return { success: false };
  } catch (error) {
    console.error('Error loading current user profile:', error);
    return { success: false };
  }
}

export async function getUserProfile(userId) {
  try {
    const response = await api.get(`/users/${userId}`);
    
    if (response.data.success) {
      return {
        success: true,
        user: response.data.user
      };
    }
    
    return { success: false };
  } catch (error) {
    console.error('Error loading user profile:', error);
    return { success: false };
  }
}

export async function getUserProfileByEmail(email) {
  try {
    const response = await api.get(`/users/by-email?email=${encodeURIComponent(email)}`);
    
    if (response.data.success) {
      return {
        success: true,
        user: response.data.user
      };
    }
    
    return { success: false };
  } catch (error) {
    console.error('Error loading user profile by email:', error);
    return { success: false };
  }
}

export async function getUserStats(userId) {
  try {
    const response = await api.get(`/users/${userId}`);
    
    if (response.data.success && response.data.user.stats) {
      return {
        success: true,
        stats: response.data.user.stats
      };
    }
    
    return { success: false, stats: { posts: 0, comments: 0, likesReceived: 0 } };
  } catch (error) {
    console.error('Error loading user stats:', error);
    return { success: false, stats: { posts: 0, comments: 0, likesReceived: 0 } };
  }
}

export async function getUserMixedFeed(userId, limit = 50) {
  try {
    // Get user's posts
    const postsResponse = await api.get(`/posts?userId=${userId}&limit=${limit}`);
    
    if (postsResponse.data.success) {
      return {
        success: true,
        posts: postsResponse.data.posts || []
      };
    }
    
    return { success: false, posts: [] };
  } catch (error) {
    console.error('Error loading user feed:', error);
    return { success: false, posts: [] };
  }
}

export async function updateUserProfile(updateData, avatarFile = null) {
  try {
    const formData = new FormData();
    
    if (updateData.name !== undefined) formData.append('name', updateData.name);
    if (updateData.username !== undefined) formData.append('username', updateData.username);
    if (updateData.website !== undefined) formData.append('website', updateData.website);
    if (updateData.facebook !== undefined) formData.append('facebook', updateData.facebook);
    if (updateData.favoriteDistricts !== undefined) {
      formData.append('favoriteDistricts', JSON.stringify(updateData.favoriteDistricts));
    }
    
    if (avatarFile) {
      formData.append('avatar', avatarFile);
    }
    
    const response = await api.put('/users/me', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    
    if (response.data.success) {
      return {
        success: true,
        user: response.data.user
      };
    }
    
    return { success: false, error: { message: 'Erro ao atualizar perfil' } };
  } catch (error) {
    console.error('Error updating profile:', error);
    return { 
      success: false, 
      error: { message: error.response?.data?.error || error.message || 'Erro ao atualizar perfil' } 
    };
  }
}

export async function linkGoogleAccount() {
  try {
    const response = await api.get('/auth/google');
    
    if (response.data.success && response.data.authUrl) {
      window.location.href = response.data.authUrl;
      return { success: true };
    }
    
    return { success: false, error: { message: 'Erro ao iniciar autenticação Google' } };
  } catch (error) {
    console.error('Error linking Google account:', error);
    return { 
      success: false, 
      error: { message: error.response?.data?.error || error.message || 'Erro ao associar conta Google' } 
    };
  }
}

export async function unlinkGoogleAccount() {
  try {
    const response = await api.delete('/users/me/google');
    
    if (response.data.success) {
      return { success: true };
    }
    
    return { success: false, error: { message: 'Erro ao dissociar conta Google' } };
  } catch (error) {
    console.error('Error unlinking Google account:', error);
    return { 
      success: false, 
      error: { message: error.response?.data?.error || error.message || 'Erro ao dissociar conta Google' } 
    };
  }
}

export async function changePassword(newPassword) {
  try {
    const response = await api.post('/users/me/password', { password: newPassword });
    
    if (response.data.success) {
      return { success: true };
    }
    
    return { success: false, error: { message: 'Erro ao alterar password' } };
  } catch (error) {
    console.error('Error changing password:', error);
    return { 
      success: false, 
      error: { message: error.response?.data?.error || error.message || 'Erro ao alterar password' } 
    };
  }
}

export async function changeEmail(newEmail) {
  try {
    const response = await api.post('/users/me/email', { email: newEmail });
    
    if (response.data.success) {
      return { success: true };
    }
    
    return { success: false, error: { message: 'Erro ao alterar email' } };
  } catch (error) {
    console.error('Error changing email:', error);
    return { 
      success: false, 
      error: { message: error.response?.data?.error || error.message || 'Erro ao alterar email' } 
    };
  }
}

export async function exportUserData(userId) {
  try {
    const response = await api.get('/users/me/export', {
      responseType: 'blob'
    });
    
    if (response.data) {
      const blob = new Blob([response.data], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `opstop-data-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      return { success: true };
    }
    
    return { success: false, error: { message: 'Erro ao exportar dados' } };
  } catch (error) {
    console.error('Error exporting data:', error);
    return { 
      success: false, 
      error: { message: error.response?.data?.error || error.message || 'Erro ao exportar dados' } 
    };
  }
}

export async function deleteUserAccount(userId) {
  try {
    const response = await api.delete('/users/me');
    
    if (response.data.success) {
      return { success: true };
    }
    
    return { success: false, error: { message: 'Erro ao eliminar conta' } };
  } catch (error) {
    console.error('Error deleting account:', error);
    return { 
      success: false, 
      error: { message: error.response?.data?.error || error.message || 'Erro ao eliminar conta' } 
    };
  }
}

export function calculateLevel(points) {
  if (points >= 10000) return 'mestre';
  if (points >= 5000) return 'expert';
  if (points >= 2500) return 'experiente';
  if (points >= 1000) return 'avançado';
  if (points >= 500) return 'intermédio';
  if (points >= 100) return 'iniciante';
  return 'novato';
}
