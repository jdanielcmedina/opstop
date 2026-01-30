import api from '../config/api';

// Verificar status de moderador
export const checkModeratorStatus = async () => {
  const res = await api.get('/moderation/status');
  return res.data;
};

// Admin: Listar moderadores
export const getModerators = async () => {
  const res = await api.get('/moderation/moderators');
  return res.data;
};

// Admin: Adicionar moderador
export const addModerator = async (userid, district) => {
  const res = await api.post('/moderation/moderators', { userid, district });
  return res.data;
};

// Admin: Remover moderador
export const removeModerator = async (id) => {
  const res = await api.delete(`/moderation/moderators/${id}`);
  return res.data;
};

// Moderador/Admin: Eliminar publicação
export const deletePostAsModerator = async (postId, reason) => {
  const res = await api.delete(`/moderation/posts/${postId}`, { data: { reason } });
  return res.data;
};

// Moderador/Admin: Eliminar comentário
export const deleteCommentAsModerator = async (commentId, reason) => {
  const res = await api.delete(`/moderation/comments/${commentId}`, { data: { reason } });
  return res.data;
};

// Admin: Listar ações de moderação
export const getModerationActions = async (limit = 50, offset = 0) => {
  const res = await api.get('/moderation/actions', { params: { limit, offset } });
  return res.data;
};
