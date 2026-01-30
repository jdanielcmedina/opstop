import { databases, COLLECTIONS, DATABASE_ID, Query, ID, getFileUrl } from '@/config/appwrite';
import { account } from '@/config/appwrite';
import { getCached } from '@/utils/appwriteCache';

const ADMIN_EMAILS = ['daniel@bluestage.net', 'jdanielcmedina@gmail.com'];
const ADMIN_CONVERSATION_TOPIC = 'Suporte e Ajuda'; // Tópico fixo para conversa com administrador

/**
 * Get admin user ID (find by email)
 */
async function getAdminUserId() {
  try {
    // Try to find admin user by email
    for (const adminEmail of ADMIN_EMAILS) {
      try {
        const userDocs = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.USERS,
          [Query.equal('email', adminEmail)]
        );
        
        if (userDocs.documents.length > 0) {
          return userDocs.documents[0].$id;
        }
      } catch (error) {
        console.warn(`Error finding admin user by email ${adminEmail}:`, error);
      }
    }
    
    // If not found by email, try to find by role
    try {
      const adminDocs = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.USERS,
        [Query.equal('role', 'admin')]
      );
      
      if (adminDocs.documents.length > 0) {
        return adminDocs.documents[0].$id;
      }
    } catch (error) {
      console.warn('Error finding admin user by role:', error);
    }
    
    return null;
  } catch (error) {
    console.error('Error getting admin user ID:', error);
    return null;
  }
}

/**
 * Get all conversations for current user
 */
export async function getConversations() {
  try {
    const currentUser = await account.get();
    const userId = currentUser.$id;

    // Get all messages where user is sender or receiver
    const messages = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.MESSAGES,
      [
        Query.or([
          Query.equal('senderId', userId),
          Query.equal('receiverId', userId)
        ]),
        Query.orderDesc('$createdAt')
      ]
    );

    // Get unique conversation partners
    const conversationMap = new Map();
    
    messages.documents.forEach(message => {
      const otherUserId = message.senderId === userId ? message.receiverId : message.senderId;
      
      if (!conversationMap.has(otherUserId)) {
        conversationMap.set(otherUserId, {
          otherUserId,
          lastMessage: message,
          unreadCount: 0
        });
      } else {
        const conv = conversationMap.get(otherUserId);
        // Update if this message is newer
        if (new Date(message.$createdAt) > new Date(conv.lastMessage.$createdAt)) {
          conv.lastMessage = message;
        }
      }
      
      // Count unread messages
      if (message.receiverId === userId && !message.isRead) {
        const conv = conversationMap.get(otherUserId);
        conv.unreadCount = (conv.unreadCount || 0) + 1;
      }
    });

    // Always add admin conversation (even if no messages exist)
    const adminUserId = await getAdminUserId();
    if (adminUserId && adminUserId !== userId) {
      // Only add if not already in map (if there are messages, it's already there)
      if (!conversationMap.has(adminUserId)) {
        conversationMap.set(adminUserId, {
          otherUserId: adminUserId,
          lastMessage: null, // No messages yet
          unreadCount: 0,
          isAdminConversation: true // Flag to identify admin conversation
        });
      } else {
        // Mark existing conversation as admin conversation
        const conv = conversationMap.get(adminUserId);
        conv.isAdminConversation = true;
      }
    }

    // Get user profiles for all conversation partners - use cache to prevent duplicate queries
    const userIds = Array.from(conversationMap.keys());
    const userDocs = {};
    
    if (userIds.length > 0) {
      try {
        // Create cache key from sorted user IDs to ensure consistency
        const cacheKey = `users:${userIds.sort().join(',')}`;
        
        // Use cached query if available (cache for 30 seconds)
        const usersResult = await getCached(
          cacheKey,
          async () => {
            // Query.or requires at least 2 queries, so handle single user case
            if (userIds.length === 1) {
              return await databases.listDocuments(
                DATABASE_ID,
                COLLECTIONS.USERS,
                [Query.equal('$id', userIds[0])]
              );
            } else if (userIds.length > 1) {
              const userQueries = userIds.map(id => Query.equal('$id', id));
              return await databases.listDocuments(
                DATABASE_ID,
                COLLECTIONS.USERS,
                [Query.or(userQueries)]
              );
            } else {
              return { documents: [] };
            }
          },
          30000 // Cache for 30 seconds
        );
        
        usersResult.documents.forEach(user => {
          userDocs[user.$id] = user;
        });
      } catch (error) {
        console.error('Error loading users:', error);
      }
    }

    // Format conversations
    const conversations = Array.from(conversationMap.values()).map(conv => {
      const otherUser = userDocs[conv.otherUserId];
      const isAdminConv = conv.isAdminConversation || false;
      
      return {
        otherUserId: conv.otherUserId,
        otherUser: otherUser ? {
          id: otherUser.$id,
          name: isAdminConv ? 'Administrador' : (otherUser.username || otherUser.name),
          username: otherUser.username,
          avatarUrl: otherUser.avatarUrl || null
        } : (isAdminConv ? {
          id: conv.otherUserId,
          name: 'Administrador',
          username: 'admin',
          avatarUrl: null
        } : null),
        lastMessage: conv.lastMessage ? {
          id: conv.lastMessage.$id,
          content: conv.lastMessage.content,
          createdAt: conv.lastMessage.$createdAt,
          isRead: conv.lastMessage.isRead
        } : {
          id: null,
          content: ADMIN_CONVERSATION_TOPIC, // Tópico fixo quando não há mensagens
          createdAt: new Date().toISOString(),
          isRead: true
        },
        unreadCount: conv.unreadCount,
        topic: isAdminConv ? ADMIN_CONVERSATION_TOPIC : null // Tópico fixo para admin
      };
    });

    // Sort conversations: admin conversation first, then by last message time
    conversations.sort((a, b) => {
      // Admin conversation always first
      const aIsAdmin = a.topic === ADMIN_CONVERSATION_TOPIC;
      const bIsAdmin = b.topic === ADMIN_CONVERSATION_TOPIC;
      
      if (aIsAdmin && !bIsAdmin) return -1;
      if (!aIsAdmin && bIsAdmin) return 1;
      
      // For non-admin conversations or both admin, sort by last message time
      const aTime = a.lastMessage?.createdAt ? new Date(a.lastMessage.createdAt) : new Date(0);
      const bTime = b.lastMessage?.createdAt ? new Date(b.lastMessage.createdAt) : new Date(0);
      
      return bTime - aTime;
    });

    return conversations;
  } catch (error) {
    console.error('Error loading conversations:', error);
    return [];
  }
}

/**
 * Get messages between current user and another user
 */
export async function getMessages(otherUserId) {
  try {
    const currentUser = await account.get();
    const userId = currentUser.$id;

    // Get all messages between users
    const messages = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.MESSAGES,
      [
        Query.or([
          Query.and([
            Query.equal('senderId', userId),
            Query.equal('receiverId', otherUserId)
          ]),
          Query.and([
            Query.equal('senderId', otherUserId),
            Query.equal('receiverId', userId)
          ])
        ]),
        Query.orderAsc('$createdAt'),
        Query.limit(100)
      ]
    );

    // Get user profiles
    const userDocs = {};
    try {
      // Query users by $id - Query.or requires at least 2 queries
      let usersResult;
      if (userId === otherUserId) {
        // Same user (shouldn't happen, but handle it)
        usersResult = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.USERS,
          [Query.equal('$id', userId)]
        );
      } else {
        usersResult = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.USERS,
          [Query.or([
            Query.equal('$id', userId),
            Query.equal('$id', otherUserId)
          ])]
        );
      }
      usersResult.documents.forEach(user => {
        userDocs[user.$id] = user;
      });
    } catch (error) {
      console.error('Error loading users:', error);
    }

    // Format messages
    const formattedMessages = messages.documents.map(message => {
      const sender = userDocs[message.senderId];
      
      return {
        id: message.$id,
        senderId: message.senderId,
        receiverId: message.receiverId,
        content: message.content,
        isRead: message.isRead,
        createdAt: message.$createdAt,
        sender: sender ? {
          id: sender.$id,
          name: sender.name,
          username: sender.username,
          avatarUrl: sender.avatar ? getFileUrl(sender.avatar) : null
        } : null
      };
    });

    return formattedMessages;
  } catch (error) {
    console.error('Error loading messages:', error);
    return [];
  }
}

/**
 * Send a message
 */
export async function sendMessage(receiverId, content) {
  try {
    const currentUser = await account.get();
    const userId = currentUser.$id;

    // Create message
    const message = await databases.createDocument(
      DATABASE_ID,
      COLLECTIONS.MESSAGES,
      ID.unique(),
      {
        senderId: userId,
        receiverId,
        content,
        isRead: false
      }
    );

    // Get sender profile - use cache to prevent duplicate queries
    let sender = null;
    try {
      const userDocs = await getCached(
        `user:${userId}`,
        async () => {
          return await databases.listDocuments(
            DATABASE_ID,
            COLLECTIONS.USERS,
            [Query.equal('$id', userId)]
          );
        },
        30000 // Cache for 30 seconds
      );
      
      if (userDocs.documents.length > 0) {
        const userDoc = userDocs.documents[0];
        sender = {
          id: userDoc.$id,
          name: userDoc.username || userDoc.name,
          username: userDoc.username,
          avatarUrl: userDoc.avatarUrl || null
        };
      }
    } catch (error) {
      // User document doesn't exist
      console.warn('User document not found for userId:', userId);
    }

    return {
      success: true,
      message: {
        id: message.$id,
        senderId: message.senderId,
        receiverId: message.receiverId,
        content: message.content,
        isRead: message.isRead,
        createdAt: message.$createdAt,
        sender
      }
    };
  } catch (error) {
    console.error('Error sending message:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao enviar mensagem' }
    };
  }
}

/**
 * Mark messages as read
 */
export async function markMessagesAsRead(otherUserId) {
  try {
    const currentUser = await account.get();
    const userId = currentUser.$id;

    // Get unread messages
    const unreadMessages = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.MESSAGES,
      [
        Query.equal('senderId', otherUserId),
        Query.equal('receiverId', userId),
        Query.equal('isRead', false)
      ]
    );

    // Mark all as read
    await Promise.all(
      unreadMessages.documents.map(message =>
        databases.updateDocument(
          DATABASE_ID,
          COLLECTIONS.MESSAGES,
          message.$id,
          { isRead: true }
        )
      )
    );

    return { success: true };
  } catch (error) {
    console.error('Error marking messages as read:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao marcar mensagens como lidas' }
    };
  }
}

/**
 * Delete conversation (soft delete)
 */
export async function deleteConversation(otherUserId) {
  try {
    const currentUser = await account.get();
    const userId = currentUser.$id;

    // Create or update deleted conversation record
    try {
      await databases.createDocument(
        DATABASE_ID,
        COLLECTIONS.DELETED_CONVERSATIONS,
        ID.unique(),
        {
          userId,
          otherUserId,
          deletedAt: new Date().toISOString()
        }
      );
    } catch (error) {
      // Document might already exist, try to update
      try {
        const existing = await databases.listDocuments(
          DATABASE_ID,
          COLLECTIONS.DELETED_CONVERSATIONS,
          [
            Query.equal('userId', userId),
            Query.equal('otherUserId', otherUserId)
          ]
        );
        
        if (existing.documents.length > 0) {
          await databases.updateDocument(
            DATABASE_ID,
            COLLECTIONS.DELETED_CONVERSATIONS,
            existing.documents[0].$id,
            { deletedAt: new Date().toISOString() }
          );
        }
      } catch (updateError) {
        console.error('Error updating deleted conversation:', updateError);
      }
    }

    return { success: true };
  } catch (error) {
    console.error('Error deleting conversation:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao eliminar conversa' }
    };
  }
}
