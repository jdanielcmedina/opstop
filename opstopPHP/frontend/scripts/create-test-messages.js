/**
 * Script para criar conversas de exemplo no Appwrite
 * 
 * Para usar:
 * 1. Abre a consola do browser (F12)
 * 2. Faz login no frontend
 * 3. Copia e cola este código na consola
 * 
 * OU
 * 
 * Adiciona um botão temporário na página de mensagens para executar
 */

import { databases, COLLECTIONS, DATABASE_ID, ID, account } from '@/config/appwrite';

export async function createTestConversations() {
  try {
    // Get current user
    const currentUser = await account.get();
    const currentUserId = currentUser.$id;
    
    // Get user document ID
    const userProfile = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.USERS,
      [Query.equal('$id', currentUserId)]
    );
    
    if (userProfile.documents.length === 0) {
      console.error('❌ User profile not found');
      return { success: false, error: 'User profile not found' };
    }
    
    const userId = userProfile.documents[0].$id;
    
    // Get another user to create conversation with
    const allUsers = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS.USERS,
      []
    );
    
    if (allUsers.documents.length < 2) {
      console.error('❌ Need at least 2 users to create conversations');
      return { success: false, error: 'Need at least 2 users' };
    }
    
    // Find a different user
    const otherUser = allUsers.documents.find(u => u.$id !== userId) || allUsers.documents[1];
    const otherUserId = otherUser.$id;
    
    console.log(`✅ Creating conversations between ${userId} and ${otherUserId}`);
    
    // Example conversations
    const conversations = [
      [
        { sender: userId, receiver: otherUserId, content: 'Olá! Vi o teu post sobre o acidente na A5. Ainda está a acontecer?' },
        { sender: otherUserId, receiver: userId, content: 'Sim, ainda está. A via está parcialmente cortada.' },
        { sender: userId, receiver: otherUserId, content: 'Obrigado pela informação! Vou evitar essa zona.' },
        { sender: otherUserId, receiver: userId, content: 'De nada! Qualquer coisa avisa.' }
      ],
      [
        { sender: userId, receiver: otherUserId, content: 'Boa tarde! Tens mais informações sobre a operação STOP?' },
        { sender: otherUserId, receiver: userId, content: 'Sim, está a decorrer na Avenida da Liberdade. Controlos em várias rotundas.' },
        { sender: userId, receiver: otherUserId, content: 'Sabes até que horas vai durar?' },
        { sender: otherUserId, receiver: userId, content: 'Não tenho essa informação, mas normalmente duram até às 20h.' },
        { sender: userId, receiver: otherUserId, content: 'Obrigado!' }
      ],
      [
        { sender: userId, receiver: otherUserId, content: 'Olá! Vi que reportaste um veículo roubado. Podes dar mais detalhes?' },
        { sender: otherUserId, receiver: userId, content: 'Claro! É um carro branco, marca X, matrícula XX-XX-XX.' },
        { sender: userId, receiver: otherUserId, content: 'Obrigado! Vou estar atento.' }
      ]
    ];
    
    const createdMessages = [];
    
    for (const conversation of conversations) {
      for (const msg of conversation) {
        try {
          const message = await databases.createDocument(
            DATABASE_ID,
            COLLECTIONS.MESSAGES,
            ID.unique(),
            {
              senderId: msg.sender,
              receiverId: msg.receiver,
              content: msg.content,
              isRead: false
            },
            [`read("user:${msg.sender}")`, `read("user:${msg.receiver}")`, `write("user:${msg.sender}")`]
          );
          createdMessages.push(message);
          await new Promise(resolve => setTimeout(resolve, 200)); // Small delay
        } catch (error) {
          console.error('Error creating message:', error);
        }
      }
    }
    
    console.log(`✅ Created ${createdMessages.length} messages in ${conversations.length} conversations`);
    return { success: true, messages: createdMessages };
  } catch (error) {
    console.error('Error creating test conversations:', error);
    return { success: false, error: error.message };
  }
}

// Export for use in browser console
if (typeof window !== 'undefined') {
  window.createTestConversations = createTestConversations;
}
