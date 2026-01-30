import api from '../config/api';

// Users management
export const getAllUsers = async (search = '', limit = 50, offset = 0) => {
  const params = new URLSearchParams({ limit: limit.toString(), offset: offset.toString() });
  if (search) params.append('search', search);
  
  const response = await api.get(`/admin/users?${params.toString()}`);
  return response.data;
};

export const getUserById = async (userId) => {
  const response = await api.get(`/admin/users/${userId}`);
  return response.data;
};

export const getUserPointsHistory = async (userId, limit = 100, offset = 0) => {
  const params = new URLSearchParams({ limit: limit.toString(), offset: offset.toString() });
  const response = await api.get(`/admin/users/${userId}/points-history?${params.toString()}`);
  return response.data;
};

export const updateUser = async (userId, userData, avatarFile) => {
  const formData = new FormData();
  Object.keys(userData).forEach(key => {
    if (userData[key] !== null && userData[key] !== undefined) {
      formData.append(key, userData[key]);
    }
  });
  if (avatarFile) {
    formData.append('avatar', avatarFile);
  }
  
  const response = await api.put(`/admin/users/${userId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};

export const resetUserPassword = async (userId, newPassword) => {
  const response = await api.post(`/admin/users/${userId}/reset-password`, { newPassword });
  return response.data;
};

// Reports management
export const getAllReports = async (status = '', limit = 50, offset = 0) => {
  const params = new URLSearchParams({ limit: limit.toString(), offset: offset.toString() });
  if (status) params.append('status', status);
  
  const response = await api.get(`/admin/reports?${params.toString()}`);
  return response.data;
};

export const updateReportStatus = async (reportId, status, action) => {
  const response = await api.put(`/admin/reports/${reportId}`, { status, action });
  return response.data;
};

// Ads management
export const getAllAds = async (limit = 100, offset = 0) => {
  const params = new URLSearchParams({ limit: limit.toString(), offset: offset.toString() });
  const response = await api.get(`/admin/ads?${params.toString()}`);
  return response.data;
};

export const createAd = async (adData, imageFile) => {
  const formData = new FormData();
  Object.keys(adData).forEach(key => {
    if (adData[key] !== null && adData[key] !== undefined && key !== 'isActive') {
      formData.append(key, adData[key]);
    }
  });
  if (imageFile) {
    formData.append('image', imageFile);
  }
  
  const response = await api.post('/admin/ads', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};

export const updateAd = async (adId, adData, imageFile) => {
  const formData = new FormData();
  Object.keys(adData).forEach(key => {
    if (adData[key] !== null && adData[key] !== undefined) {
      formData.append(key, adData[key]);
    }
  });
  if (imageFile) {
    formData.append('image', imageFile);
  }
  
  const response = await api.put(`/admin/ads/${adId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data;
};

export const deleteAd = async (adId) => {
  const response = await api.delete(`/admin/ads/${adId}`);
  return response.data;
};

// Subscriptions management
export const getAllSubscriptions = async (status = '', limit = 100, offset = 0) => {
  const params = new URLSearchParams({ limit: limit.toString(), offset: offset.toString() });
  if (status) params.append('status', status);
  
  const response = await api.get(`/admin/subscriptions?${params.toString()}`);
  return response.data;
};

export const updateSubscription = async (subscriptionId, subscriptionData) => {
  const response = await api.put(`/admin/subscriptions/${subscriptionId}`, subscriptionData);
  return response.data;
};

// Delete content (admin)
export const deleteContent = async (type, id, reason) => {
  const response = await api.delete(`/admin/content/${type}/${id}`, { data: { reason } });
  return response.data;
};
