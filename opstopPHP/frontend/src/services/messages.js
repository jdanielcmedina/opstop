import api from '../config/api';

// Get all conversations for a user (userId parameter not needed - API uses auth token)
export async function getConversations(userId) {
  try {
    const response = await api.get('/messages/conversations');
    
    if (response.data.success) {
      return response.data.conversations || [];
    }
    
    return [];
  } catch (error) {
    console.error('Error loading conversations:', error);
    return [];
  }
}

// Get messages between two users
export async function getMessages(userId, otherUserId) {
  try {
    const response = await api.get(`/messages/${otherUserId}`);
    
    if (response.data.success) {
      return response.data.messages || [];
    }
    
    return [];
  } catch (error) {
    console.error('Error loading messages:', error);
    return [];
  }
}

// Send a message
export async function sendMessage(senderId, receiverId, content) {
  try {
    const response = await api.post('/messages', {
      receiverId,
      content
    });

    if (response.data.success) {
      return response.data.message;
    }

    throw new Error('Failed to send message');
  } catch (error) {
    console.error('Error sending message:', error);
    throw error;
  }
}

// Mark messages as read
export async function markMessagesAsRead(userId, otherUserId) {
  try {
    await api.put(`/messages/${otherUserId}/read`);
  } catch (error) {
    console.error('Error marking messages as read:', error);
  }
}

// Delete conversation
export async function deleteConversation(otherUserId) {
  try {
    const response = await api.delete(`/messages/${otherUserId}`);
    return response.data;
  } catch (error) {
    console.error('Error deleting conversation:', error);
    throw error;
  }
}
