import React, { useState, useEffect } from 'react';
import { ThumbsUp, ThumbsDown, MessageCircle, MapPin, Clock, ChevronDown, ChevronUp, Shield, AlertTriangle, Car, Construction, MoreHorizontal, Trash2, Loader2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { API_BASE_URL } from '@/config/api';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { pt } from 'date-fns/locale';
import { Card, CardContent } from '@/components/ui/card';
import { motion, AnimatePresence } from 'framer-motion';
import CommentSection from './CommentSection';
import MediaViewer from './MediaViewer';
import ReportButton from '@/components/common/ReportButton';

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
  onDelete,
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
  const [isDeleting, setIsDeleting] = useState(false);

  const me = currentUser || user;
  const myId = me?.id || me?.$id;
  const role = (me?.role || '').toLowerCase();
  const canDelete =
    !!myId &&
    (String(post.userId) === String(myId) || role === 'admin' || role === 'moderator');

  const handleDelete = async () => {
    if (!onDelete || isDeleting) return;
    if (!confirm('Apagar esta publicação? Esta ação não se pode anular.')) return;
    setIsDeleting(true);
    try {
      await onDelete(post.id || post.$id);
    } finally {
      setIsDeleting(false);
    }
  };

  // Normalize imageUrl to mediaUrls array for consistent handling
  const mediaUrls = post.mediaUrls || (post.imageUrl ? [post.imageUrl] : []);


  const category = CATEGORY_CONFIG[post.category] || CATEGORY_CONFIG.other;
  const Icon = category.icon;
  
  // Get author name - prioritize profile, fallback to current user if it's their post, then email
  const getAuthorName = () => {
    if (post.profiles?.username) return post.profiles.username;
    if (post.profiles?.name) return post.profiles.name;
    if (currentUser && (currentUser.id || currentUser.$id) === post.userId) {
      return currentUser.username || currentUser.name || currentUser.email?.split('@')[0] || 'Utilizador';
    }
    if (post.profiles?.email) return post.profiles.email.split('@')[0];
    return 'Utilizador';
  };
  
  // Construct avatar URL - if it's a local upload, add API_BASE_URL prefix
  const avatarUrl = post.profiles?.avatarUrl 
    ? (post.profiles.avatarUrl.startsWith('http') || post.profiles.avatarUrl.startsWith('https'))
      ? post.profiles.avatarUrl
      : `${API_BASE_URL}${post.profiles.avatarUrl.startsWith('/') ? post.profiles.avatarUrl : '/' + post.profiles.avatarUrl}`
    : null;
  
  const authorName = getAuthorName();
  const authorInitial = authorName.charAt(0).toUpperCase();
  const timeAgo = (post.createdAt || post.$createdAt)
    ? formatDistanceToNow(new Date(post.createdAt || post.$createdAt), { addSuffix: true, locale: pt })
    : 'Agora';

  const handleReact = (type) => {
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
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <Badge className={`${category.color} text-xs font-bold px-3.5 py-1.5 flex items-center gap-1.5 !transition-none`} variant="outline">
                <Icon className="h-3.5 w-3.5" />
                {category.label.toUpperCase()}
              </Badge>
              {canDelete && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isDeleting}
                  title="Apagar publicação"
                  className="p-2 rounded-lg text-destructive hover:bg-destructive/10 focus:outline-none focus:ring-2 focus:ring-destructive/40 disabled:opacity-50"
                >
                  {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                </button>
              )}
              {user && String(post.userId) !== String(myId) && (
                <ReportButton 
                  targetType="post" 
                  targetId={post.id || post.$id} 
                />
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

            {/* Media */}
            {mediaUrls.length > 0 && (
              <div className="mb-4">
                {mediaUrls.length === 1 ? (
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
            {/* Reactions Group */}
            <div className="flex items-center gap-2">
              <motion.button
                onClick={() => handleReact('like')}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                  localReaction === 'like'
                    ? 'bg-green-500/20 text-green-500 border border-green-500/40'
                    : 'text-muted-foreground hover:text-green-500 hover:bg-muted/50'
                }`}
              >
                <ThumbsUp className={`h-4 w-4 ${localReaction === 'like' ? 'fill-current' : ''}`} />
                <span className={`text-sm font-semibold ${localReaction === 'like' ? 'text-green-500' : ''}`}>{likeCount ?? 0}</span>
              </motion.button>

              <motion.button
                onClick={() => handleReact('dislike')}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                  localReaction === 'dislike'
                    ? 'bg-red-500/20 text-red-500 border border-red-500/40'
                    : 'text-muted-foreground hover:text-red-500 hover:bg-muted/50'
                }`}
              >
                <ThumbsDown className={`h-4 w-4 ${localReaction === 'dislike' ? 'fill-current' : ''}`} />
                <span className={`text-sm font-semibold ${localReaction === 'dislike' ? 'text-red-500' : ''}`}>{dislikeCount ?? 0}</span>
              </motion.button>
            </div>

            {/* Comments Group */}
            <div className="flex items-center gap-3">
              <motion.button
                onClick={() => onToggleComments && onToggleComments()}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                  showComments 
                    ? 'text-primary bg-primary/10' 
                    : 'text-muted-foreground hover:text-primary hover:bg-muted/50'
                }`}
              >
                <MessageCircle className="h-4 w-4" />
                <span className="text-sm font-semibold">{post.commentCount || post.commentsCount || post.comments?.length || 0}</span>
                {showComments ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </motion.button>
            </div>
          </div>

          {/* Top Comment - Show if exists and comments are not expanded */}
          {!showComments && post.topComment && (
            <div 
              className="pt-4 mt-4 border-t border-border cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => onToggleComments && onToggleComments()}
            >
              <div className="flex gap-3">
                <Avatar className="h-8 w-8 flex-shrink-0">
                  <AvatarImage 
                    src={
                      (post.topComment.profile?.avatarUrl || post.topComment.author?.avatar)
                        ? ((post.topComment.profile?.avatarUrl || post.topComment.author?.avatar).startsWith('http') || 
                            (post.topComment.profile?.avatarUrl || post.topComment.author?.avatar).startsWith('https'))
                          ? (post.topComment.profile?.avatarUrl || post.topComment.author?.avatar)
                          : `${API_BASE_URL}${post.topComment.profile?.avatarUrl || post.topComment.author?.avatar}`
                        : null
                    } 
                  />
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                    {(post.topComment.profile?.username || post.topComment.author?.username || 'U').charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="bg-muted/50 rounded-xl px-3 py-2">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-xs font-medium text-foreground">{post.topComment.profile?.username || post.topComment.author?.username || 'Anónimo'}</p>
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
            {showComments && (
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
                    user={user}
                    onCommentAdded={onCommentAdded}
                    isVisible={showComments}
                    initialComments={post.comments}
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
        />
      )}
    </motion.div>
  );
}
