import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ThumbsUp, ThumbsDown, MessageCircle, MapPin, Clock, ChevronDown, ChevronUp, Shield, AlertTriangle, Car, Construction, MoreHorizontal, Trash2, Pencil, Pin, MoreVertical, Share2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { getPostFileUrl, getSiteUrl } from '@/config/appwrite';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { pt } from 'date-fns/locale';
import { Card, CardContent } from '@/components/ui/card';
import { motion, AnimatePresence } from 'framer-motion';
import CommentSection from './CommentSection';
import MediaViewer from './MediaViewer';
import ReportButton from '@/components/common/ReportButton';
import EditPostModal from './EditPostModal';
import ConfirmModal from '@/components/common/ConfirmModal';
import ShareModal from '@/components/common/ShareModal';
import { useTheme } from '@/contexts/ThemeContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { updatePost } from '@/services/appwritePosts';
import { updatePinnedMessage } from '@/services/appwritePinnedMessages';

const CATEGORY_CONFIG = {
  stop: { icon: Shield, label: 'STOP', color: 'bg-red-500/20 text-red-400 border-red-500/40' },
  accident: { icon: AlertTriangle, label: 'Acidente', color: 'bg-orange-500/20 text-orange-400 border-orange-500/40' },
  roubados: { icon: Car, label: 'Roubado', color: 'bg-purple-500/20 text-purple-400 border-purple-500/40' },
  condicionamentos: { icon: Construction, label: 'Trânsito', color: 'bg-purple-500/20 text-purple-400 border-purple-500/40' },
  transito: { icon: Construction, label: 'Trânsito', color: 'bg-purple-500/20 text-purple-400 border-purple-500/40' },
  other: { icon: MoreHorizontal, label: 'Outro', color: 'bg-slate-500/20 text-slate-400 border-slate-500/40' },
};

export default function PostCard({ 
  post, 
  reactions, 
  onReact, 
  onToggleComments, 
  showComments, 
  onOpenMap,
  onViewProfile,
  user,
  currentUser,
  onCommentAdded,
  onDeletePost,
  onPostUpdated,
  onPostSettingsChanged,
  onShowLogin
}) {
  // Always get current values from reactions prop (backend data)
  const userReaction = reactions?.userReaction || null;
  const initialLikeCount = reactions?.counts?.like || 0;
  const initialDislikeCount = reactions?.counts?.dislike || 0;
  
  const [localReaction, setLocalReaction] = useState(userReaction);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [dislikeCount, setDislikeCount] = useState(initialDislikeCount);
  
  // Sync state with reactions prop whenever it changes (including initial mount)
  // Always update, even if reactions is undefined (will use default values)
  useEffect(() => {
    const newReaction = reactions?.userReaction || null;
    const newLikeCount = reactions?.counts?.like ?? 0;
    const newDislikeCount = reactions?.counts?.dislike ?? 0;
    
    setLocalReaction(newReaction);
    setLikeCount(newLikeCount);
    setDislikeCount(newDislikeCount);
  }, [reactions, post.id, post.commentCount, post.comments]);
  const [showMediaViewer, setShowMediaViewer] = useState(false);
  const [mediaViewerIndex, setMediaViewerIndex] = useState(0);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isUpdatingSettings, setIsUpdatingSettings] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  // Check if current user is admin or moderator
  const isAdmin = currentUser?.isAdmin || currentUser?.role === 'admin' || 
                  (currentUser?.email && ['daniel@bluestage.net', 'jdanielcmedina@gmail.com'].includes(currentUser.email.toLowerCase()));
  const isModerator = currentUser?.isModerator || isAdmin;
  
  // Check if current user is the author of the post
  const isAuthor = currentUser && (currentUser.id || currentUser.$id) === post.userId;
  
  // Only author, moderators and admins can manage settings and delete posts
  const canManageSettings = isAuthor || isAdmin || isModerator;
  const canDeletePost = isAuthor || isAdmin || isModerator;

  // Get current settings (default to true if not set)
  const allowReactions = post.allowReactions !== undefined ? post.allowReactions : true;
  const allowComments = post.allowComments !== undefined ? post.allowComments : true;

  const category = CATEGORY_CONFIG[post.category] || CATEGORY_CONFIG.other;
  const Icon = category.icon;

  // Normalize imageUrl to mediaUrls array for consistent handling
  // Appwrite URLs are already full URLs, or use getPostFileUrl for file IDs
  // Static maps are now generated and stored in Appwrite Storage when post is created
  const rawMediaUrls = post.mediaUrls || (post.imageUrl ? [post.imageUrl] : []);
  const mediaUrls = (rawMediaUrls || []).map((url) => {
    if (!url) return null;
    if (typeof url === 'string' && (url.startsWith('http://') || url.startsWith('https://'))) {
      return url;
    }
    // Otherwise, assume it's a file ID and use getPostFileUrl (bucket "posts")
    return getPostFileUrl(String(url));
  }).filter(Boolean);

  // Check if we should show category icon overlay (for static maps with coordinates)
  // Show icon ONLY if:
  // 1. Post has coordinates (latitude and longitude)
  // 2. Post has mediaUrls (the static map that was auto-generated and stored in Appwrite Storage)
  // 3. The post is marked as isStaticMap (generated when no user files were uploaded)
  const showCategoryIcon = post.latitude && 
                           post.longitude && 
                           mediaUrls.length > 0 &&
                           post.isStaticMap === true; // Only show badge for static maps
  
  // Get author name - prioritize name over username
  const getAuthorName = () => {
    if (post.profiles?.name) return post.profiles.name;
    if (post.profiles?.username) return post.profiles.username;
    if (currentUser && (currentUser.id || currentUser.$id) === post.userId) {
      return currentUser.name || currentUser.username || currentUser.email?.split('@')[0] || 'Utilizador';
    }
    return 'Utilizador';
  };
  
  // Construct avatar URL - Appwrite URLs are already full URLs, or use getFileUrl for file IDs
  const avatarUrl = post.profiles?.avatarUrl || null;
  
  const authorName = getAuthorName();
  const authorInitial = authorName.charAt(0).toUpperCase();
  const timeAgo = (post.createdAt || post.$createdAt)
    ? formatDistanceToNow(new Date(post.createdAt || post.$createdAt), { addSuffix: true, locale: pt })
    : 'Agora';
  
  // Check if post was edited (updatedAt !== createdAt)
  const isEdited = post.updatedAt && post.createdAt && 
    new Date(post.updatedAt).getTime() !== new Date(post.createdAt).getTime();

  const handleReact = (type) => {
    // Check if user is authenticated
    if (!user && !currentUser) {
      // Show login modal if callback provided
      if (onShowLogin) {
        onShowLogin();
      } else {
        // Fallback: show alert
        alert('Precisas de fazer login para reagir a publicações. Regista-te ou faz login para participar!');
      }
      return;
    }
    
    // Optimistic update
    if (localReaction === type) {
      // Remove reaction
      setLocalReaction(null);
      if (type === 'like') setLikeCount(prev => Math.max(0, prev - 1));
      else setDislikeCount(prev => Math.max(0, prev - 1));
    } else {
      // Change or add reaction
      if (localReaction === 'like') setLikeCount(prev => Math.max(0, prev - 1));
      if (localReaction === 'dislike') setDislikeCount(prev => Math.max(0, prev - 1));
      
      setLocalReaction(type);
      if (type === 'like') setLikeCount(prev => prev + 1);
      else setDislikeCount(prev => prev + 1);
    }
    
    // Call parent handler which will update state and sync with server
    if (onReact) onReact(post.id || post.$id, type);
  };
  
  const handleToggleCommentsClick = () => {
    // Check if user is authenticated before showing comments
    if (!user && !currentUser) {
      // Show login modal if callback provided
      if (onShowLogin) {
        onShowLogin();
      } else {
        // Fallback: show alert
        alert('Precisas de fazer login para comentar. Regista-te ou faz login para participar!');
      }
      return;
    }
    
    // User is authenticated, proceed with toggling comments
    if (onToggleComments) {
      onToggleComments();
    }
  };

  const handleToggleReactions = async () => {
    if (isUpdatingSettings) return;
    
    try {
      setIsUpdatingSettings(true);
      const newValue = !allowReactions;
      
      if (post.isPinned) {
        // Update pinned message
        const result = await updatePinnedMessage(post.id || post.$id, {
          allowReactions: newValue
        });
        
        if (result.success && onPostSettingsChanged) {
          onPostSettingsChanged(post.id || post.$id, { allowReactions: newValue });
        }
      } else {
        // Update regular post
        const result = await updatePost(post.id || post.$id, {
          allowReactions: newValue
        });
        
        if (result.success && onPostSettingsChanged) {
          onPostSettingsChanged(post.id || post.$id, { allowReactions: newValue });
        }
      }
    } catch (error) {
      console.error('Error toggling reactions:', error);
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  const handleToggleComments = async () => {
    if (isUpdatingSettings) return;
    
    try {
      setIsUpdatingSettings(true);
      const newValue = !allowComments;
      
      if (post.isPinned) {
        // Update pinned message
        const result = await updatePinnedMessage(post.id || post.$id, {
          allowComments: newValue
        });
        
        if (result.success && onPostSettingsChanged) {
          onPostSettingsChanged(post.id || post.$id, { allowComments: newValue });
        }
      } else {
        // Update regular post
        const result = await updatePost(post.id || post.$id, {
          allowComments: newValue
        });
        
        if (result.success && onPostSettingsChanged) {
          onPostSettingsChanged(post.id || post.$id, { allowComments: newValue });
        }
      }
    } catch (error) {
      console.error('Error toggling comments:', error);
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  const navigate = useNavigate();

  const handleShare = () => {
    setShowShareModal(true);
  };

  const getShareData = () => {
    const postId = post.id || post.$id;
    const siteUrl = getSiteUrl();
    const postUrl = `${siteUrl}/post/${postId}`;
    const postTitle = post.description?.substring(0, 100) || 'Publicação no OPSTOP';
    const postDescription = post.description || '';
    const postImage = mediaUrls.length > 0 ? mediaUrls[0] : null;
    
    return { postUrl, postTitle, postDescription, postImage };
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      layout
    >
      <Card className="bg-card border-border overflow-hidden hover:shadow-lg transition-shadow">
        <CardContent className="p-5 md:p-6">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <Avatar className="h-11 w-11 flex-shrink-0">
                <AvatarImage src={avatarUrl} />
                <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                  {authorInitial}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => {
                      // Prefer userId over email for better performance
                      const userId = post.profiles?.id || post.userId;
                      const email = post.profiles?.email;
                      
                      if (onViewProfile) {
                        // Pass both userId and email, component will prefer userId
                        onViewProfile(email, userId);
                      }
                    }}
                    className="font-bold text-foreground text-sm hover:text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 rounded"
                  >
                    {authorName}
                  </button>
                  {post.profiles?.isAuthorityAgent && (
                    <Shield className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                  <Clock className="h-3 w-3" />
                  <span>há {timeAgo.replace('há ', '')}</span>
                  {isEdited && (
                    <span className="text-muted-foreground/70 italic">(editado)</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              {post.isPinned && (
                <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/40 text-xs font-bold px-3.5 py-1.5 flex items-center gap-1.5 !transition-none" variant="outline">
                  <Pin className="h-3.5 w-3.5" />
                  FIXO
                </Badge>
              )}
              <Badge className={`${category.color} text-xs font-bold px-3.5 py-1.5 flex items-center gap-1.5 !transition-none`} variant="outline">
                <Icon className="h-3.5 w-3.5" />
                {category.label.toUpperCase()}
              </Badge>
              {currentUser && String(post.userId) === String(currentUser?.id || currentUser?.$id) && (
                <>
                  <motion.button
                    onClick={() => setShowEditModal(true)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="p-1.5 rounded-md text-primary hover:bg-primary/10 transition-colors"
                    title="Editar publicação"
                  >
                    <Pencil className="h-4 w-4" />
                  </motion.button>
                  <motion.button
                    onClick={() => setShowDeleteConfirm(true)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="p-1.5 rounded-md text-red-500 hover:bg-red-500/10 transition-colors"
                    title="Eliminar publicação"
                  >
                    <Trash2 className="h-4 w-4" />
                  </motion.button>
                </>
              )}
              {user && (
                <ReportButton 
                  targetType="post" 
                  targetId={post.id || post.$id} 
                />
              )}
              {canManageSettings && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                      title="Definições da publicação"
                      disabled={isUpdatingSettings}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </motion.button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                      Definições da Publicação
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={handleToggleReactions}
                      disabled={isUpdatingSettings}
                      className="cursor-pointer"
                    >
                      <ThumbsUp className="h-4 w-4 mr-2" />
                      <span className="flex-1">Permitir Reações</span>
                      {allowReactions ? (
                        <span className="text-green-500 text-xs">✓</span>
                      ) : (
                        <span className="text-muted-foreground text-xs">✗</span>
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={handleToggleComments}
                      disabled={isUpdatingSettings}
                      className="cursor-pointer"
                    >
                      <MessageCircle className="h-4 w-4 mr-2" />
                      <span className="flex-1">Permitir Comentários</span>
                      {allowComments ? (
                        <span className="text-green-500 text-xs">✓</span>
                      ) : (
                        <span className="text-muted-foreground text-xs">✗</span>
                      )}
                    </DropdownMenuItem>
                    {canDeletePost && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setShowDeleteConfirm(true)}
                          disabled={isUpdatingSettings}
                          className="cursor-pointer text-destructive focus:text-destructive"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          <span>Apagar Publicação</span>
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>

          {/* Body */}
          <div className="mb-5">
            <h3 className="text-lg font-extrabold text-foreground mb-3 leading-snug">
              {category.label} {post.address ? `em ${post.address.split(',')[0]}` : ''}
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              {post.description}
            </p>

            {/* Media / Static map (now stored in Appwrite Storage) */}
            {mediaUrls.length > 0 && (
              <div className="mb-4">
                {mediaUrls.length === 1 ? (
                  <div className="relative">
                    <button
                      onClick={() => {
                        setMediaViewerIndex(0);
                        setShowMediaViewer(true);
                      }}
                      className="w-full cursor-pointer rounded-lg overflow-hidden focus:outline-none focus:ring-2 focus:ring-primary/50"
                    >
                      {mediaUrls[0]?.includes('.mp4') || mediaUrls[0]?.includes('.webm') || mediaUrls[0]?.includes('.mov') ? (
                        <video 
                          src={mediaUrls[0]} 
                          className="w-full h-48 object-cover hover:opacity-90 transition-opacity"
                          muted
                        />
                      ) : (
                        <img 
                          src={mediaUrls[0]} 
                          alt="Media"
                          className="w-full h-48 object-cover hover:opacity-90 transition-opacity"
                        />
                      )}
                    </button>
                    {/* Show category icon overlay for posts with coordinates (static maps) */}
                    {showCategoryIcon && (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className={`${category.color} rounded-full p-3 shadow-lg border-2 border-background/60`}>
                          <Icon className="h-6 w-6" />
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                      <div className={`grid gap-2 ${
                        mediaUrls.length === 2 ? 'grid-cols-2' :
                        mediaUrls.length === 3 ? 'grid-cols-2' :
                        mediaUrls.length === 4 ? 'grid-cols-2' :
                        'grid-cols-3'
                      }`}>
                        {mediaUrls.slice(0, 4).map((url, idx) => {
                          const isVideo = url?.includes('.mp4') || url?.includes('.webm') || url?.includes('.mov');
                          const isLast = idx === 3 && mediaUrls.length > 4;
                          return (
                            <button
                              key={idx}
                              onClick={() => {
                                setMediaViewerIndex(idx);
                                setShowMediaViewer(true);
                              }}
                              className="relative cursor-pointer rounded-lg overflow-hidden focus:outline-none focus:ring-2 focus:ring-primary/50"
                            >
                              {isVideo ? (
                                <video 
                                  src={url} 
                                  className="w-full h-32 object-cover hover:opacity-90 transition-opacity"
                                  muted
                                />
                              ) : (
                                <img 
                                  src={url} 
                                  alt={`Media ${idx + 1}`}
                                  className="w-full h-32 object-cover hover:opacity-90 transition-opacity"
                                />
                              )}
                              {isLast && (
                                <div className="absolute inset-0 bg-black/60 rounded-lg flex items-center justify-center">
                                  <span className="text-white font-bold text-lg">
                                    +{mediaUrls.length - 4}
                                  </span>
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
              </div>
            )}

            {/* Location Bar */}
            {post.address && (
              <button
                onClick={() => onOpenMap && onOpenMap(post)}
                className="bg-muted/50 rounded-lg px-4 py-3 flex items-center gap-2.5 text-sm hover:bg-muted transition-colors w-full focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                <MapPin className="h-4 w-4 text-primary flex-shrink-0" />
                <span className="text-foreground truncate">{post.address}</span>
              </button>
            )}
          </div>

          {/* Footer - Improved grouping */}
          <div className="flex items-center justify-between pt-4 border-t border-border gap-4">
            <div className="flex items-center gap-4">
              {/* Reactions Group */}
              {post.allowReactions !== false && (
                <div className="flex items-center gap-2">
                  <motion.button
                    onClick={() => handleReact('like')}
                    whileHover={{ scale: user || currentUser ? 1.05 : 1 }}
                    whileTap={{ scale: user || currentUser ? 0.95 : 1 }}
                    disabled={!user && !currentUser}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                      !user && !currentUser 
                        ? 'opacity-50 cursor-not-allowed' 
                        : localReaction === 'like'
                        ? 'bg-green-500/20 text-green-500 border border-green-500/40'
                        : 'text-muted-foreground hover:text-green-500 hover:bg-muted/50'
                    }`}
                    title={!user && !currentUser ? 'Faz login para reagir' : ''}
                  >
                    <ThumbsUp className={`h-4 w-4 ${localReaction === 'like' ? 'fill-current' : ''}`} />
                    <span className={`text-sm font-semibold ${localReaction === 'like' ? 'text-green-500' : ''}`}>{likeCount ?? 0}</span>
                  </motion.button>

                  <motion.button
                    onClick={() => handleReact('dislike')}
                    whileHover={{ scale: user || currentUser ? 1.05 : 1 }}
                    whileTap={{ scale: user || currentUser ? 0.95 : 1 }}
                    disabled={!user && !currentUser}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                      !user && !currentUser 
                        ? 'opacity-50 cursor-not-allowed' 
                        : localReaction === 'dislike'
                        ? 'bg-red-500/20 text-red-500 border border-red-500/40'
                        : 'text-muted-foreground hover:text-red-500 hover:bg-muted/50'
                    }`}
                    title={!user && !currentUser ? 'Faz login para reagir' : ''}
                  >
                    <ThumbsDown className={`h-4 w-4 ${localReaction === 'dislike' ? 'fill-current' : ''}`} />
                    <span className={`text-sm font-semibold ${localReaction === 'dislike' ? 'text-red-500' : ''}`}>{dislikeCount ?? 0}</span>
                  </motion.button>
                </div>
              )}

              {/* Comments Group */}
              {post.allowComments !== false && (
                <div className="flex items-center gap-3">
                  <motion.button
                    onClick={handleToggleCommentsClick}
                    whileHover={{ scale: user || currentUser ? 1.05 : 1 }}
                    whileTap={{ scale: user || currentUser ? 0.95 : 1 }}
                    disabled={!user && !currentUser}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                      !user && !currentUser 
                        ? 'opacity-50 cursor-not-allowed' 
                        : showComments 
                        ? 'text-primary bg-primary/10' 
                        : 'text-muted-foreground hover:text-primary hover:bg-muted/50'
                    }`}
                    title={!user && !currentUser ? 'Faz login para comentar' : ''}
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span className="text-sm font-semibold">{post.commentCount || post.commentsCount || post.comments?.length || 0}</span>
                    {showComments ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </motion.button>
                </div>
              )}
            </div>

            {/* Share Button - Always visible */}
            <motion.button
              onClick={handleShare}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors text-muted-foreground hover:text-primary hover:bg-muted/50 focus:outline-none focus:ring-2 focus:ring-primary/50"
              title="Partilhar publicação"
            >
              <Share2 className="h-4 w-4" />
            </motion.button>
          </div>

          {/* Top Comment - Show if exists and comments are not expanded */}
          {post.allowComments !== false && !showComments && post.topComment && (
            <div 
              className="pt-4 mt-4 border-t border-border cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => onToggleComments && onToggleComments()}
            >
              <div className="flex gap-3">
                <Avatar className="h-8 w-8 flex-shrink-0">
                  <AvatarImage 
                    src={
                      (() => {
                        const avatarUrl = post.topComment.profile?.avatarUrl || post.topComment.author?.avatar || null;
                        if (!avatarUrl || avatarUrl.trim() === '') return null;
                        if (avatarUrl.startsWith('http://') || avatarUrl.startsWith('https://')) return avatarUrl;
                        return `${API_BASE_URL}${avatarUrl.startsWith('/') ? avatarUrl : '/' + avatarUrl}`;
                      })()
                    } 
                  />
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                    {((post.topComment.profile?.name || post.topComment.profile?.username || post.topComment.author?.name || post.topComment.author?.username || 'U')).charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="bg-muted/50 rounded-xl px-3 py-2">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-xs font-medium text-foreground">{post.topComment.profile?.name || post.topComment.profile?.username || post.topComment.author?.name || post.topComment.author?.username || 'Anónimo'}</p>
                      {(post.topComment.reactions?.counts?.like || post.topComment.likeCount || 0) > 0 && (
                        <div className="flex items-center gap-1 text-xs">
                          <ThumbsUp className="h-3 w-3 fill-current text-green-500" />
                          <span className="text-green-500 font-semibold">{post.topComment.reactions?.counts?.like || post.topComment.likeCount || 0}</span>
                        </div>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground break-words line-clamp-2">{post.topComment.content}</p>
                  </div>
                  {post.topComment.createdAt && (
                    <p className="text-xs text-muted-foreground mt-1 ml-11">
                      {formatDistanceToNow(new Date(post.topComment.createdAt), { addSuffix: true, locale: pt }).replace('há ', '')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Comments Section */}
          <AnimatePresence>
            {post.allowComments !== false && showComments && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="pt-4 mt-4 border-t border-border">
                  <CommentSection 
                    postId={post.id || post.$id} 
                    user={user || currentUser}
                    onCommentAdded={onCommentAdded}
                    isVisible={showComments}
                    initialComments={post.comments}
                    onViewProfile={onViewProfile}
                    onShowLogin={onShowLogin}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    
      {/* Media Viewer */}
      {showMediaViewer && (
        <MediaViewer
          mediaUrls={mediaUrls}
          initialIndex={mediaViewerIndex}
          onClose={() => setShowMediaViewer(false)}
          targetType="post"
          targetId={post.id || post.$id}
          user={user}
        />
      )}

      {/* Edit Post Modal */}
      <EditPostModal
        open={showEditModal}
        onClose={() => setShowEditModal(false)}
        post={post}
        user={user}
        onSuccess={() => {
          if (onPostUpdated) onPostUpdated();
          setShowEditModal(false);
        }}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={() => {
          if (onDeletePost) {
            onDeletePost(post.id || post.$id);
          }
        }}
        title="Eliminar Publicação"
        message="Tens a certeza que queres eliminar esta publicação? Ela será marcada como inativa e não aparecerá no feed."
        confirmText="Eliminar"
        cancelText="Cancelar"
        variant="destructive"
      />

      {/* Share Modal */}
      <ShareModal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
        {...getShareData()}
      />
    </motion.div>
  );
}
