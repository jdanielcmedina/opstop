import { databases, COLLECTIONS, DATABASE_ID, Query, ID } from '@/config/appwrite';
import { account } from '@/config/appwrite';

/**
 * Get active pinned messages for current user's districts
 * NOTE: This function should only be called when user is authenticated
 */
export async function getPinnedMessages(userDistricts = []) {
  try {
    // Check if collection exists first by trying a simple query
    // If it doesn't exist (404), return empty array silently
    const now = new Date().toISOString();
    let nationalMessages = { documents: [] };

    // Get national pinned messages
    try {
      nationalMessages = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.PINNED_MESSAGES,
        [
          Query.equal('scope', 'national'),
          Query.equal('isActive', true),
          Query.lessThanEqual('startDate', now),
          Query.greaterThanEqual('endDate', now),
          Query.orderDesc('$createdAt'),
          Query.limit(1) // Limit to 1 to minimize data transfer if collection doesn't exist
        ]
      );
    } catch (error) {
      // Collection might not exist yet - return empty array silently
      if (error.code === 404) {
        // Collection doesn't exist - return empty array without logging
        return [];
      }
      // For other errors, log and return empty array
      console.error('Error loading pinned messages:', error);
      return [];
    }

    // Get district-specific pinned messages
    let districtMessages = { documents: [] };
    if (userDistricts.length > 0) {
      try {
        if (userDistricts.length === 1) {
          try {
            districtMessages = await databases.listDocuments(
              DATABASE_ID,
              COLLECTIONS.PINNED_MESSAGES,
              [
                Query.equal('scope', 'district'),
                Query.equal('district', userDistricts[0]),
                Query.equal('isActive', true),
                Query.lessThanEqual('startDate', now),
                Query.greaterThanEqual('endDate', now),
                Query.orderDesc('$createdAt'),
                Query.limit(10) // Limit to minimize data transfer
              ]
            );
          } catch (error) {
            if (error.code === 404) {
              // Collection doesn't exist - return empty array silently
              districtMessages = { documents: [] };
            } else {
              // For other errors, log but don't throw
              console.error('Error loading district pinned messages:', error);
              districtMessages = { documents: [] };
            }
          }
        } else {
          // Query for multiple districts
          try {
            const districtQueries = userDistricts.map(district => 
              Query.equal('district', district)
            );
            
            districtMessages = await databases.listDocuments(
              DATABASE_ID,
              COLLECTIONS.PINNED_MESSAGES,
              [
                Query.equal('scope', 'district'),
                Query.or(districtQueries),
                Query.equal('isActive', true),
                Query.lessThanEqual('startDate', now),
                Query.greaterThanEqual('endDate', now),
                Query.orderDesc('$createdAt'),
                Query.limit(10) // Limit to minimize data transfer
              ]
            );
          } catch (error) {
            if (error.code === 404) {
              // Collection doesn't exist - return empty array silently
              districtMessages = { documents: [] };
            } else {
              // If Query.or fails, try individual queries
              const allDistrictMessages = [];
              for (const district of userDistricts) {
                try {
                  const result = await databases.listDocuments(
                    DATABASE_ID,
                    COLLECTIONS.PINNED_MESSAGES,
                    [
                      Query.equal('scope', 'district'),
                      Query.equal('district', district),
                      Query.equal('isActive', true),
                      Query.lessThanEqual('startDate', now),
                      Query.greaterThanEqual('endDate', now),
                      Query.orderDesc('$createdAt'),
                      Query.limit(10)
                    ]
                  );
                  allDistrictMessages.push(...result.documents);
                } catch (err) {
                  // Silently ignore 404 errors, only log other errors
                  if (err.code !== 404) {
                    console.error(`Error loading messages for district ${district}:`, err);
                  }
                }
              }
              districtMessages = { documents: allDistrictMessages };
            }
          }
        }
      } catch (error) {
        // If collection doesn't exist, just return empty array silently
        if (error.code === 404) {
          districtMessages = { documents: [] };
        } else {
          // Only log non-404 errors
          console.error('Error loading district pinned messages:', error);
          districtMessages = { documents: [] };
        }
      }
    }

    // Combine and format messages
    const allMessages = [
      ...nationalMessages.documents,
      ...districtMessages.documents
    ];

    // Remove duplicates (in case a message appears in both)
    const uniqueMessages = [];
    const seenIds = new Set();
    for (const msg of allMessages) {
      if (!seenIds.has(msg.$id)) {
        seenIds.add(msg.$id);
        uniqueMessages.push(msg);
      }
    }

    // Sort by creation date (newest first)
    uniqueMessages.sort((a, b) => 
      new Date(b.$createdAt) - new Date(a.$createdAt)
    );

    // Format messages to look like posts for compatibility
    const formattedMessages = uniqueMessages.map(msg => ({
      id: msg.$id,
      userId: msg.createdBy,
      title: msg.title,
      description: msg.content,
      category: 'other',
      district: msg.district || 'Nacional',
      scope: msg.scope,
      isPinned: true, // Flag to identify pinned messages
      allowReactions: msg.allowReactions !== undefined ? msg.allowReactions : true, // Default to true
      allowComments: msg.allowComments !== undefined ? msg.allowComments : true, // Default to true
      startDate: msg.startDate,
      endDate: msg.endDate,
      createdAt: msg.$createdAt,
      updatedAt: msg.$updatedAt,
      profiles: {
        id: msg.createdBy,
        name: 'Administrador',
        username: 'admin',
        avatarUrl: null
      },
      commentCount: 0,
      reactions: { counts: { like: 0, dislike: 0 }, userReaction: null }
    }));

    return formattedMessages;
  } catch (error) {
    // Silently return empty array for 404 errors (collection doesn't exist)
    if (error.code === 404) {
      return [];
    }
    // Only log non-404 errors
    console.error('Error loading pinned messages:', error);
    return [];
  }
}

/**
 * Create a pinned message (admin only)
 */
export async function createPinnedMessage(messageData) {
  try {
    const currentUser = await account.get();
    const userId = currentUser.$id;

    const pinnedMessage = await databases.createDocument(
      DATABASE_ID,
      COLLECTIONS.PINNED_MESSAGES,
      ID.unique(),
      {
        title: messageData.title,
        content: messageData.content,
        scope: messageData.scope, // 'national' or 'district'
        district: messageData.scope === 'district' ? messageData.district : null,
        startDate: messageData.startDate,
        endDate: messageData.endDate,
        isActive: true,
        createdBy: userId,
        allowReactions: messageData.allowReactions !== undefined ? messageData.allowReactions : true,
        allowComments: messageData.allowComments !== undefined ? messageData.allowComments : true
      }
    );

    return {
      success: true,
      message: pinnedMessage
    };
  } catch (error) {
    console.error('Error creating pinned message:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao criar mensagem fixa' }
    };
  }
}

/**
 * Update a pinned message (admin only)
 */
export async function updatePinnedMessage(messageId, messageData) {
  try {
    const updateData = {};
    if (messageData.title !== undefined) updateData.title = messageData.title;
    if (messageData.content !== undefined) updateData.content = messageData.content;
    if (messageData.scope !== undefined) updateData.scope = messageData.scope;
    if (messageData.district !== undefined) updateData.district = messageData.district;
    if (messageData.startDate !== undefined) updateData.startDate = messageData.startDate;
    if (messageData.endDate !== undefined) updateData.endDate = messageData.endDate;
    if (messageData.isActive !== undefined) updateData.isActive = messageData.isActive;
    if (messageData.allowReactions !== undefined) updateData.allowReactions = messageData.allowReactions;
    if (messageData.allowComments !== undefined) updateData.allowComments = messageData.allowComments;

    const updatedMessage = await databases.updateDocument(
      DATABASE_ID,
      COLLECTIONS.PINNED_MESSAGES,
      messageId,
      updateData
    );

    return {
      success: true,
      message: updatedMessage
    };
  } catch (error) {
    console.error('Error updating pinned message:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao atualizar mensagem fixa' }
    };
  }
}

/**
 * Delete a pinned message (admin only)
 */
export async function deletePinnedMessage(messageId) {
  try {
    await databases.deleteDocument(
      DATABASE_ID,
      COLLECTIONS.PINNED_MESSAGES,
      messageId
    );

    return { success: true };
  } catch (error) {
    console.error('Error deleting pinned message:', error);
    return {
      success: false,
      error: { message: error.message || 'Erro ao eliminar mensagem fixa' }
    };
  }
}
