import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Send, Loader2, Trash2, MoreVertical } from 'lucide-react';
import { Button } from "../components/ui/button";
import { Textarea } from "../components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Card, CardContent } from "../components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import { useAuth } from '../hooks/useAuth';
import { getConversations, getMessages, sendMessage, markMessagesAsRead, deleteConversation } from '../services/messages';
import { formatDistanceToNow } from 'date-fns';
import { pt } from 'date-fns/locale';
import ProfileModal from '../components/profile/ProfileModal';
import AlertModal from '../components/common/AlertModal';
import { getAvatarUrl } from '../config/api';

export default function Messages() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, userProfile, loading: authLoading } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedProfileEmail, setSelectedProfileEmail] = useState(null);
  const [selectedProfileUserId, setSelectedProfileUserId] = useState(null);
  const [alertModal, setAlertModal] = useState({ open: false, title: '', message: '', type: 'info' });

  useEffect(() => {
    // Wait for auth to load
    if (authLoading) return;
    
    // Check if user is authenticated
    const userId = user?.id || user?.$id || userProfile?.id || userProfile?.$id;
    if (!userId) {
      navigate('/login');
      return;
    }

    // Load conversations as soon as user is available
    loadConversations();
    
    // Check if there's a userId in URL params
    const userIdParam = searchParams.get('userId');
    if (userIdParam && userIdParam !== String(userId)) {
      handleStartConversation(userIdParam);
    }
  }, [user, userProfile, authLoading, navigate, searchParams]);

  useEffect(() => {
    if (selectedUserId && user?.$id) {
      loadMessages(selectedUserId);
    }
  }, [selectedUserId, user]);
  
  const handleStartConversation = async (otherUserId) => {
    const userId = user?.id || user?.$id;
    if (!userId || !otherUserId) return;
    
    try {
      // Try to load existing messages first
      const existingMessages = await getMessages(otherUserId);
      
      // Load user profile from PHP API
      let otherUserProfile = null;
      try {
        const { getUserProfile } = await import('../services/profile');
        const { getAvatarUrl } = await import('../config/api');
        const result = await getUserProfile(otherUserId);
        if (result.success && result.user) {
          otherUserProfile = {
            id: result.user.id,
            name: result.user.name,
            username: result.user.username,
            email: result.user.email,
            avatarUrl: result.user.avatar ? getAvatarUrl(result.user.avatar) : null
          };
        }
      } catch (error) {
        console.error('Error loading user profile:', error);
        // Continue without profile - will be loaded in conversations
      }
      
      // Create conversation object
      const newConversation = {
        otherUserId: otherUserId,
        userId: otherUserId, // For backward compatibility
        otherUser: otherUserProfile,
        userProfile: otherUserProfile, // For backward compatibility
        lastMessage: null,
        unreadCount: 0
      };
      
      setSelectedConversation(newConversation);
      setSelectedUserId(otherUserId);
      setMessages(existingMessages);
      
      // Clean URL
      navigate('/messages', { replace: true });
    } catch (error) {
      console.error('Error starting conversation:', error);
    }
  };

  const loadConversations = async () => {
    // Note: getConversations doesn't need userId - it uses auth token from API
    // But we still check if user is authenticated to avoid unnecessary calls
    const userId = user?.id || user?.$id || userProfile?.id || userProfile?.$id;
    if (!userId) {
      return; // Don't set loading to false here, as user might still be loading
    }
    
    try {
      setIsLoading(true);
      const convs = await getConversations(); // Don't pass userId, API uses token
      setConversations(convs || []);
    } catch (error) {
      console.error('Error loading conversations:', error);
      setConversations([]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadMessages = async (otherUserId) => {
    const userId = user?.id || user?.$id;
    if (!userId || (otherUserId !== 0 && !otherUserId)) return;

    try {
      const msgs = await getMessages(otherUserId);
      setMessages(msgs);
      
      // Mark messages as read
      await markMessagesAsRead(otherUserId);
      
      // Reload conversations to update unread counts
      loadConversations();
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const handleSelectConversation = (conversation) => {
    const userId = conversation.otherUserId || conversation.userId;
    setSelectedUserId(userId);
    setSelectedConversation(conversation);
    loadMessages(userId);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const userId = user?.id || user?.$id;
    if (!messageText.trim() || (selectedUserId !== 0 && !selectedUserId) || isSending || !userId) {
      return;
    }

    try {
      setIsSending(true);
      const result = await sendMessage(selectedUserId, messageText.trim());
      if (result.success) {
        setMessages([...messages, result.message]);
      }
      setMessageText('');
      
      // Reload conversations to update last message
      await loadConversations();
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsSending(false);
    }
  };

  const handleDeleteConversation = async (userId, e) => {
    e?.stopPropagation(); // Prevent selecting conversation when deleting
    
    // Prevent deleting administrator conversation
    if (userId === 0) {
      return;
    }

    try {
      await deleteConversation(userId);
      
      // If deleted conversation was selected, clear selection
      if (selectedUserId === userId) {
        setSelectedConversation(null);
        setSelectedUserId(null);
        setMessages([]);
      }
      
      // Reload conversations
      await loadConversations();
      
      setAlertModal({
        open: true,
        title: 'Sucesso',
        message: 'Conversa eliminada com sucesso.',
        type: 'success'
      });
    } catch (error) {
      console.error('Error deleting conversation:', error);
      setAlertModal({
        open: true,
        title: 'Erro',
        message: error.message || 'Erro ao eliminar conversa.',
        type: 'error'
      });
    }
  };

  const createTestConversations = async () => {
    try {
      const currentUserId = user?.id || user?.$id || userProfile?.id || userProfile?.$id;
      if (!currentUserId) {
        setAlertModal({
          open: true,
          title: 'Erro',
          message: 'Precisas de estar autenticado para criar conversas de teste.',
          type: 'error'
        });
        return;
      }

      // Get user document ID
      const userProfileDoc = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.USERS,
        [Query.equal('$id', currentUserId)]
      );
      
      if (userProfileDoc.documents.length === 0) {
        setAlertModal({
          open: true,
          title: 'Erro',
          message: 'Perfil de utilizador não encontrado.',
          type: 'error'
        });
        return;
      }
      
      const userId = userProfileDoc.documents[0].$id;
      
      // Get another user
      const allUsers = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.USERS,
        []
      );
      
      if (allUsers.documents.length < 2) {
        setAlertModal({
          open: true,
          title: 'Erro',
          message: 'Precisas de pelo menos 2 utilizadores para criar conversas de teste.',
          type: 'error'
        });
        return;
      }
      
      const otherUser = allUsers.documents.find(u => u.$id !== userId) || allUsers.documents[1];
      const otherUserId = otherUser.$id;
      
      setAlertModal({
        open: true,
        title: 'A criar conversas...',
        message: 'A criar conversas de exemplo. Por favor aguarda...',
        type: 'info'
      });
      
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
      
      let createdCount = 0;
      
      for (const conversation of conversations) {
        for (const msg of conversation) {
          try {
            await databases.createDocument(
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
            createdCount++;
            await new Promise(resolve => setTimeout(resolve, 200));
          } catch (error) {
            console.error('Error creating message:', error);
          }
        }
      }
      
      // Reload conversations
      await loadConversations();
      
      setAlertModal({
        open: true,
        title: 'Sucesso',
        message: `Criadas ${createdCount} mensagens em ${conversations.length} conversas de exemplo!`,
        type: 'success'
      });
    } catch (error) {
      console.error('Error creating test conversations:', error);
      setAlertModal({
        open: true,
        title: 'Erro',
        message: error.message || 'Erro ao criar conversas de teste.',
        type: 'error'
      });
    }
  };

  const handleViewProfile = (email, userId, e) => {
    e?.stopPropagation(); // Prevent selecting conversation when viewing profile
    
    // Prevent viewing profile for administrators (userId = 0)
    if (userId === 0) {
      return;
    }
    setSelectedProfileEmail(email);
    setSelectedProfileUserId(userId);
    setShowProfileModal(true);
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Precisas de estar autenticado para aceder às mensagens.</p>
      </div>
    );
  }

  const otherUser = selectedConversation?.otherUser || selectedConversation?.userProfile;
  const otherUserName = otherUser?.name || otherUser?.username || otherUser?.email?.split('@')[0] || 'Utilizador';
  const otherUserInitial = otherUserName.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold text-foreground">Mensagens</h1>
          {process.env.NODE_ENV === 'development' && (
            <Button
              variant="outline"
              size="sm"
              onClick={createTestConversations}
              className="ml-auto text-xs"
            >
              🧪 Criar Conversas Teste
            </Button>
          )}
        </div>
      </header>

      <main className="flex-1 flex max-w-7xl mx-auto w-full">
        {/* Conversations List */}
        <div className="hidden lg:block w-80 border-r border-border">
          <div className="h-[calc(100vh-73px)] overflow-y-auto">
            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground">
                <MessageCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>Nenhuma conversa ainda</p>
              </div>
            ) : (
              <div className="p-2">
                {conversations.map((conv) => {
                  const otherUserProfile = conv.otherUser || conv.userProfile;
                  const userId = conv.otherUserId || conv.userId;
                  const userName = otherUserProfile?.name || otherUserProfile?.username || otherUserProfile?.email?.split('@')[0] || 'Utilizador';
                  const userInitial = userName.charAt(0).toUpperCase();
                  const isSelected = selectedUserId === userId;
                  const lastMessageDate = conv.lastMessage?.createdAt || conv.lastMessage?.$createdAt;
                  const timeAgo = lastMessageDate
                    ? formatDistanceToNow(new Date(lastMessageDate), { addSuffix: true, locale: pt })
                    : '';

                  return (
                    <div
                      key={userId}
                      className={`w-full text-left p-3 rounded-lg transition-colors mb-1 relative group ${
                        isSelected
                          ? 'bg-muted'
                          : 'hover:bg-muted/50'
                      }`}
                      onClick={() => handleSelectConversation(conv)}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          onClick={(e) => handleViewProfile(otherUserProfile?.email, userId, e)}
                          className="flex-shrink-0 cursor-pointer"
                        >
                          <Avatar className="h-12 w-12">
                            <AvatarImage src={otherUserProfile?.avatarUrl} />
                            <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                              {userInitial}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <div
                              onClick={(e) => handleViewProfile(otherUserProfile?.email, userId, e)}
                              className="font-semibold text-foreground text-sm truncate hover:text-primary transition-colors cursor-pointer"
                            >
                              {userName}
                            </div>
                            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                              {conv.unreadCount > 0 && (
                                <span className="bg-primary text-primary-foreground text-xs font-bold rounded-full h-5 min-w-[20px] px-2 flex items-center justify-center flex-shrink-0">
                                  {conv.unreadCount}
                                </span>
                              )}
                              {userId !== '0' && userId !== 0 && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <button
                                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-muted rounded"
                                    >
                                      <MoreVertical className="h-4 w-4 text-muted-foreground" />
                                    </button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem
                                      onClick={(e) => handleDeleteConversation(userId, e)}
                                      className="text-destructive cursor-pointer focus:bg-destructive/10"
                                    >
                                      <Trash2 className="h-4 w-4 mr-2" />
                                      Eliminar conversa
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground truncate mt-0.5">
                            {conv.topic || conv.lastMessage?.content || ''}
                          </p>
                          {!conv.topic && <p className="text-xs text-muted-foreground mt-0.5">{timeAgo}</p>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col">
          {selectedConversation ? (
            <>
              {/* Chat Header */}
              <div className="border-b border-border p-4 bg-background/95 backdrop-blur-sm sticky top-0 z-10">
                <div className="flex items-center gap-3">
                  {selectedUserId !== 0 && (
                    <button onClick={() => handleViewProfile(otherUser?.email, selectedUserId)}>
                      <Avatar className="h-10 w-10 cursor-pointer hover:ring-2 ring-primary/50 transition-all">
                        <AvatarImage src={otherUser?.avatarUrl} />
                        <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                          {otherUserInitial}
                        </AvatarFallback>
                      </Avatar>
                    </button>
                  )}
                  {selectedUserId === 0 && (
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                        {otherUserInitial}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <button
                    onClick={() => selectedUserId !== 0 && handleViewProfile(otherUser?.email, selectedUserId)}
                    className={selectedUserId !== 0 ? "cursor-pointer hover:text-primary transition-colors" : ""}
                  >
                    <p className="font-semibold text-foreground">{otherUserName}</p>
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((message) => {
                  const userId = user?.id || user?.$id;
                  const isOwn = message.senderId === userId;
                  const timeAgo = message.createdAt || message.$createdAt
                    ? formatDistanceToNow(new Date(message.createdAt || message.$createdAt), { addSuffix: true, locale: pt })
                    : '';

                  return (
                    <div
                      key={message.id || message.$id}
                      className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[70%] rounded-lg px-4 py-2 ${
                          isOwn
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-foreground'
                        }`}
                      >
                        <p className="text-sm">{message.content}</p>
                        <p className={`text-xs mt-1 ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                          {timeAgo}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Message Input */}
              <div className="border-t border-border p-4 bg-background/95 backdrop-blur-sm">
                <form onSubmit={handleSendMessage} className="flex gap-2">
                  <Textarea
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        if (messageText.trim() && !isSending) {
                          handleSendMessage(e);
                        }
                      }
                    }}
                    placeholder="Escreve uma mensagem... (Enter para enviar, Shift+Enter para nova linha)"
                    className="min-h-[60px] resize-none"
                    rows={2}
                  />
                  <Button
                    type="submit"
                    disabled={!messageText.trim() || isSending}
                    className="bg-primary hover:bg-primary/90"
                  >
                    {isSending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </Button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <MessageCircle className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">Seleciona uma conversa para começar</p>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Profile Modal */}
      <ProfileModal
        open={showProfileModal}
        onClose={() => {
          setShowProfileModal(false);
          setSelectedProfileEmail(null);
          setSelectedProfileUserId(null);
        }}
        userEmail={selectedProfileEmail}
        userId={selectedProfileUserId}
      />

      {/* Alert Modal */}
      <AlertModal
        open={alertModal.open}
        onClose={() => setAlertModal({ ...alertModal, open: false })}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
      />
    </div>
  );
}
