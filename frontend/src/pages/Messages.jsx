import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle, Send, Loader2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from '@/hooks/useAuth';
import { getConversations, getMessages, sendMessage, markMessagesAsRead } from '@/services/messages';
import api from '@/config/api';
import { formatDistanceToNow } from 'date-fns';
import { pt } from 'date-fns/locale';

function uid(user) {
  return user?.id || user?.$id || null;
}

export default function Messages() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const bottomRef = useRef(null);
  const myId = uid(user);

  useEffect(() => {
    if (!user || !myId) {
      navigate('/login');
      return;
    }
    loadConversations();
    const userIdParam = searchParams.get('userId');
    if (userIdParam && userIdParam !== myId) {
      handleStartConversation(userIdParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, myId]);

  useEffect(() => {
    if (selectedUserId && myId) {
      loadMessages(selectedUserId);
    }
  }, [selectedUserId, myId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleStartConversation = async (otherUserId) => {
    if (!myId || !otherUserId) return;
    try {
      const existingMessages = await getMessages(myId, otherUserId);
      let otherUserProfile = null;
      try {
        const userResponse = await api.get(`/users/${otherUserId}`);
        if (userResponse.data.success) {
          otherUserProfile = userResponse.data.user;
        }
      } catch (_) { /* optional */ }

      setSelectedConversation({
        userId: otherUserId,
        userProfile: otherUserProfile,
        lastMessage: null,
        unreadCount: 0,
      });
      setSelectedUserId(otherUserId);
      setMessages(existingMessages);
      navigate('/messages', { replace: true });
    } catch (error) {
      console.error('Error starting conversation:', error);
    }
  };

  const loadConversations = async () => {
    if (!myId) return;
    try {
      setIsLoading(true);
      const convs = await getConversations(myId);
      setConversations(convs);
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadMessages = async (otherUserId) => {
    if (!myId || !otherUserId) return;
    try {
      const msgs = await getMessages(myId, otherUserId);
      setMessages(msgs);
      await markMessagesAsRead(myId, otherUserId);
      loadConversations();
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const handleSelectConversation = (conversation) => {
    setSelectedUserId(conversation.userId);
    setSelectedConversation(conversation);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim() || !selectedUserId || isSending || !myId) return;
    try {
      setIsSending(true);
      const newMessage = await sendMessage(myId, selectedUserId, messageText.trim());
      setMessages((prev) => [...prev, newMessage]);
      setMessageText('');
      await loadConversations();
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setIsSending(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-[100dvh] bg-background flex items-center justify-center px-4">
        <p className="text-muted-foreground text-center">Precisas de estar autenticado para aceder às mensagens.</p>
      </div>
    );
  }

  const otherUser = selectedConversation?.userProfile;
  const otherUserName = otherUser?.username || otherUser?.name || otherUser?.email?.split('@')[0] || 'Utilizador';
  const otherUserInitial = otherUserName.charAt(0).toUpperCase();
  const showChat = !!selectedConversation;

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col w-full max-w-5xl mx-auto">
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border safe-area-top">
        <div className="px-3 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              if (showChat) {
                setSelectedConversation(null);
                setSelectedUserId(null);
                setMessages([]);
              } else {
                navigate(-1);
              }
            }}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-bold truncate">
            {showChat ? otherUserName : 'Mensagens'}
          </h1>
        </div>
      </header>

      {!showChat ? (
        <div className="flex-1 overflow-y-auto pb-8">
          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="font-medium text-foreground mb-1">Nenhuma conversa</p>
              <p className="text-sm">Abre um perfil e inicia uma mensagem.</p>
            </div>
          ) : (
            <div className="p-2 space-y-1">
              {conversations.map((conv) => {
                const profile = conv.userProfile;
                const userName = profile?.username || profile?.name || profile?.email?.split('@')[0] || 'Utilizador';
                const userInitial = userName.charAt(0).toUpperCase();
                const timeAgo = conv.lastMessage?.createdAt || conv.lastMessage?.$createdAt
                  ? formatDistanceToNow(new Date(conv.lastMessage.createdAt || conv.lastMessage.$createdAt), { addSuffix: true, locale: pt })
                  : '';
                const avatar = profile?.avatarUrl || profile?.avatar;

                return (
                  <button
                    key={conv.userId}
                    type="button"
                    onClick={() => handleSelectConversation(conv)}
                    className="w-full text-left p-3 rounded-xl hover:bg-muted/60 active:bg-muted transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12 flex-shrink-0">
                        <AvatarImage src={avatar} />
                        <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                          {userInitial}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-semibold text-sm truncate">{userName}</p>
                          {conv.unreadCount > 0 && (
                            <span className="bg-primary text-primary-foreground text-xs font-bold rounded-full h-5 min-w-[20px] px-2 flex items-center justify-center">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {conv.lastMessage?.content || ''}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{timeAgo}</p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.map((message) => {
              const isOwn = message.senderId === myId;
              const timeAgo = message.createdAt || message.$createdAt
                ? formatDistanceToNow(new Date(message.createdAt || message.$createdAt), { addSuffix: true, locale: pt })
                : '';
              return (
                <div key={message.id || message.$id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2 ${
                      isOwn ? 'bg-primary text-primary-foreground rounded-br-md' : 'bg-muted text-foreground rounded-bl-md'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                    <p className={`text-[10px] mt-1 ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                      {timeAgo}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSendMessage}
            className="border-t border-border p-3 flex gap-2 bg-background safe-area-bottom"
          >
            <Textarea
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Escreve uma mensagem..."
              className="min-h-[48px] max-h-32 resize-none rounded-xl"
              rows={1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
            />
            <Button
              type="submit"
              disabled={!messageText.trim() || isSending}
              className="h-12 w-12 rounded-xl shrink-0"
              size="icon"
            >
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
