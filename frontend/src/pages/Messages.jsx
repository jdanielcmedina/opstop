import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Send, Loader2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from '@/hooks/useAuth';
import { getConversations, getMessages, sendMessage, markMessagesAsRead } from '@/services/messages';
import { formatDistanceToNow } from 'date-fns';
import { pt } from 'date-fns/locale';

export default function Messages() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, userProfile } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);

  useEffect(() => {
    if (!user || !(user.id || user.$id)) {
      navigate('/login');
      return;
    }

    loadConversations();
    
    // Check if there's a userId in URL params
    const userIdParam = searchParams.get('userId');
    const userId = user.id || user.$id;
    if (userIdParam && userIdParam !== userId) {
      handleStartConversation(userIdParam);
    }
  }, [user, navigate, searchParams]);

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
      const existingMessages = await getMessages(userId, otherUserId);
      
      // Load user profile using API
      let otherUserProfile = null;
      try {
        const userResponse = await api.get(`/users/${otherUserId}`);
        if (userResponse.data.success) {
          otherUserProfile = userResponse.data.user;
        }
      } catch (error) {
        console.error('Error loading user profile:', error);
        // Continue without profile - API will provide it in conversations
      }
      
      // Create conversation object
      const newConversation = {
        userId: otherUserId,
        userProfile: otherUserProfile,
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
    if (!user?.$id) return;
    
    try {
      setIsLoading(true);
      const convs = await getConversations(user.$id);
      setConversations(convs);
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadMessages = async (otherUserId) => {
    const userId = user?.id || user?.$id;
    if (!userId || !otherUserId) return;

    try {
      const msgs = await getMessages(userId, otherUserId);
      setMessages(msgs);
      
      // Mark messages as read
      await markMessagesAsRead(userId, otherUserId);
      
      // Reload conversations to update unread counts
      loadConversations();
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const handleSelectConversation = (conversation) => {
    setSelectedUserId(conversation.userId);
    setSelectedConversation(conversation);
    loadMessages(conversation.userId);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    const userId = user?.id || user?.$id;
    if (!messageText.trim() || !selectedUserId || isSending || !userId) return;

    try {
      setIsSending(true);
      const newMessage = await sendMessage(userId, selectedUserId, messageText.trim());
      setMessages([...messages, newMessage]);
      setMessageText('');
      
      // Reload conversations to update last message
      await loadConversations();
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsSending(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Precisas de estar autenticado para aceder às mensagens.</p>
      </div>
    );
  }

  const otherUser = selectedConversation?.userProfile;
  const otherUserName = otherUser?.username || otherUser?.email?.split('@')[0] || 'Utilizador';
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
                  const otherUserProfile = conv.userProfile;
                  const userName = otherUserProfile?.username || otherUserProfile?.email?.split('@')[0] || 'Utilizador';
                  const userInitial = userName.charAt(0).toUpperCase();
                  const isSelected = selectedUserId === conv.userId;
                  const timeAgo = conv.lastMessage?.$createdAt
                    ? formatDistanceToNow(new Date(conv.lastMessage.$createdAt), { addSuffix: true, locale: pt })
                    : '';

                  return (
                    <button
                      key={conv.userId}
                      onClick={() => handleSelectConversation(conv)}
                      className={`w-full text-left p-3 rounded-lg transition-colors mb-1 ${
                        isSelected
                          ? 'bg-muted'
                          : 'hover:bg-muted/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar className="h-12 w-12 flex-shrink-0">
                          <AvatarImage src={otherUserProfile?.avatarUrl} />
                          <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                            {userInitial}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-semibold text-foreground text-sm truncate">{userName}</p>
                            {conv.unreadCount > 0 && (
                              <span className="bg-primary text-primary-foreground text-xs font-bold rounded-full h-5 min-w-[20px] px-2 flex items-center justify-center flex-shrink-0">
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate mt-0.5">
                            {conv.lastMessage?.content || ''}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">{timeAgo}</p>
                        </div>
                      </div>
                    </button>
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
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={otherUser?.avatarUrl} />
                    <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                      {otherUserInitial}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-foreground">{otherUserName}</p>
                  </div>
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
                    placeholder="Escreve uma mensagem..."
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
    </div>
  );
}
