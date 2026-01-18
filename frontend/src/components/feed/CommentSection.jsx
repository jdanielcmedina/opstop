import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { API_BASE_URL } from '@/config/api';
import { Send, Loader2, ThumbsUp, ThumbsDown, Camera, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { pt } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import api from '@/config/api';
import { toggleReaction } from '@/services/reactions';
import ReportButton from '@/components/common/ReportButton';

function CommentItem({ comment, user, profiles, reactions, onReact }) {
  const commentId = comment.id || comment.$id;
  const commentReactions = reactions?.[commentId] || { counts: { like: 0, dislike: 0 }, userReaction: null };
  const likeCount = commentReactions.counts?.like || 0;
  const dislikeCount = commentReactions.counts?.dislike || 0;
  const userReaction = commentReactions.userReaction;

  const timeAgo = (comment.createdAt || comment.$createdAt)
    ? formatDistanceToNow(new Date(comment.createdAt || comment.$createdAt), { addSuffix: true, locale: pt })
    : '';
  // Get profile from comment.profile (comes from backend) or from profiles map (for compatibility)
  const authorProfile = comment.profile || profiles[comment.userId] || null;
  const authorInitial = authorProfile?.username?.charAt(0).toUpperCase() || 'U';
  
  // Construct avatar URL - if it's a local upload, add API_BASE_URL prefix
  const authorAvatarUrl = authorProfile?.avatarUrl 
    ? (authorProfile.avatarUrl.startsWith('http') || authorProfile.avatarUrl.startsWith('https'))
      ? authorProfile.avatarUrl
      : `${API_BASE_URL}${authorProfile.avatarUrl}`
    : null;

  return (
    <div className="space-y-2">
      <div className="flex gap-3">
        <Avatar className="h-8 w-8 flex-shrink-0">
          <AvatarImage src={authorAvatarUrl} />
          <AvatarFallback className="bg-primary text-primary-foreground text-xs">
            {authorInitial}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="bg-muted/50 rounded-xl px-3 py-2">
            <p className="text-xs font-medium text-foreground">{authorProfile?.username || 'Anónimo'}</p>
            <p className="text-sm text-muted-foreground break-words">{comment.content}</p>
            {comment.imageUrl && (
              <div className="mt-2">
                <img 
                  src={comment.imageUrl.startsWith('http') || comment.imageUrl.startsWith('https') 
                    ? comment.imageUrl 
                    : `${API_BASE_URL}${comment.imageUrl}`} 
                  alt="Comment attachment" 
                  className="max-w-full h-auto rounded-lg max-h-64 object-contain" 
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-3 mt-2 px-1 flex-wrap">
            <span className="text-xs text-muted-foreground">{timeAgo}</span>
            {user && (
              <>
                <ReportButton 
                  targetType="comment" 
                  targetId={commentId} 
                />
                <div className="flex items-center gap-2 ml-auto">
                  <motion.button
                    onClick={() => onReact && onReact(commentId, 'like')}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors ${
                      userReaction === 'like'
                        ? 'bg-green-500/20 text-green-500'
                        : 'text-muted-foreground hover:text-green-500 hover:bg-muted/50'
                    }`}
                  >
                    <ThumbsUp className={`h-3 w-3 ${userReaction === 'like' ? 'fill-current' : ''}`} />
                    <span>{likeCount > 0 ? likeCount : ''}</span>
                  </motion.button>
                  <motion.button
                    onClick={() => onReact && onReact(commentId, 'dislike')}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs transition-colors ${
                      userReaction === 'dislike'
                        ? 'bg-red-500/20 text-red-500'
                        : 'text-muted-foreground hover:text-red-500 hover:bg-muted/50'
                    }`}
                  >
                    <ThumbsDown className={`h-3 w-3 ${userReaction === 'dislike' ? 'fill-current' : ''}`} />
                    <span>{dislikeCount > 0 ? dislikeCount : ''}</span>
                  </motion.button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CommentSection({ postId, user, onViewProfile, onCommentAdded, isVisible = true, initialComments = null }) {
  const [comments, setComments] = useState(initialComments || []);
  const [profiles, setProfiles] = useState({});
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(!initialComments);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [commentReactions, setCommentReactions] = useState({});
  const [userCommentReactions, setUserCommentReactions] = useState({});
  const [commentImage, setCommentImage] = useState(null);
  const [commentImagePreview, setCommentImagePreview] = useState(null);
  const fileInputRef = React.useRef(null);


  // Load comments when component mounts, postId changes, or when made visible
  // Only load from API if initialComments is null/undefined - if it's an array (even empty []), use it from posts
  useEffect(() => {
    if (isVisible && postId) {
      if (initialComments === null || initialComments === undefined) {
        // Only load from API if initialComments was not provided
        loadComments();
      } else {
        // If we have initial comments (even if empty array []), use them from posts and don't load from API
        processCommentsData(initialComments);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId, isVisible, initialComments]);

  // Auto-refresh comments every 10 seconds when visible (silent refresh - no loading state)
  // Only refresh if we're not using initial comments from posts
  useEffect(() => {
    if (!isVisible || !postId || initialComments !== null) return;

    const interval = setInterval(() => {
      loadComments(false); // Silent refresh - don't show loading spinner
    }, 10000); // Refresh every 10 seconds

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVisible, postId, initialComments]);

  const processCommentsData = (commentsData) => {
    setComments(commentsData);

    // Extract profiles from comments (only root comments, no replies)
    const profilesMap = {};
    commentsData.forEach(comment => {
      if (comment.profile) {
        profilesMap[comment.userId] = comment.profile;
      }
    });
    setProfiles(profilesMap);
    
    // Extract reactions from comments (only root comments, no replies)
    const reactionsMap = {};
    commentsData.forEach(comment => {
      if (comment.reactions) {
        reactionsMap[comment.id || comment.$id] = comment.reactions;
      }
    });
    setCommentReactions(reactionsMap);
    
    // Extract user reactions
    const userReactions = {};
    Object.keys(reactionsMap).forEach(commentId => {
      if (reactionsMap[commentId].userReaction) {
        userReactions[commentId] = reactionsMap[commentId].userReaction;
      }
    });
    setUserCommentReactions(userReactions);
  };

  const loadComments = async (showLoading = true) => {
    try {
      if (showLoading) {
        setIsLoading(true);
      }
      
      const response = await api.get(`/comments/post/${postId}`);
      
      if (response.data.success) {
        const commentsData = response.data.comments || [];
        processCommentsData(commentsData);
      }
    } catch (error) {
      console.error('Error loading comments:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Reactions are now loaded with comments, no separate function needed

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file && (file.type.startsWith('image/') || file.type.startsWith('video/'))) {
      setCommentImage(file);
      setCommentImagePreview(URL.createObjectURL(file));
    }
  };

  const removeCommentImage = () => {
    setCommentImage(null);
    if (commentImagePreview) {
      URL.revokeObjectURL(commentImagePreview);
      setCommentImagePreview(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async () => {
    if (!newComment.trim() || !user || isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('postId', postId);
      formData.append('content', newComment);
      if (commentImage) {
        formData.append('image', commentImage);
      }

      await api.post('/comments', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      setNewComment('');
      removeCommentImage();
      
      // If using initialComments from posts, notify parent to refresh posts (which includes comments)
      // Otherwise, load comments directly
      if (initialComments !== null && initialComments !== undefined) {
        // Using posts data - notify parent to refresh posts
        if (onCommentAdded) {
          onCommentAdded();
        }
      } else {
        // Not using posts data - load comments directly
        await loadComments();
        if (onCommentAdded) {
          onCommentAdded();
        }
      }
    } catch (error) {
      console.error('Error creating comment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };


  const handleCommentReact = async (commentId, reactionType) => {
    if (!user || !user.id) {
      return;
    }

    try {
      const currentReaction = commentReactions[commentId]?.userReaction;
      const currentCounts = commentReactions[commentId]?.counts || { like: 0, dislike: 0 };

      // Optimistic update
      let newUserReaction = null;
      let newCounts = { ...currentCounts };

      if (currentReaction === reactionType) {
        // Remove reaction
        newUserReaction = null;
        newCounts[reactionType] = Math.max(0, newCounts[reactionType] - 1);
      } else {
        // Change or add reaction
        if (currentReaction) {
          newCounts[currentReaction] = Math.max(0, newCounts[currentReaction] - 1);
        }
        newUserReaction = reactionType;
        newCounts[reactionType] = (newCounts[reactionType] || 0) + 1;
      }

      setCommentReactions(prev => ({
        ...prev,
        [commentId]: {
          counts: newCounts,
          userReaction: newUserReaction
        }
      }));

      setUserCommentReactions(prev => {
        if (newUserReaction) {
          return { ...prev, [commentId]: newUserReaction };
        } else {
          const updated = { ...prev };
          delete updated[commentId];
          return updated;
        }
      });

      // Call API
      await toggleReaction('comment', commentId, reactionType);

      // Refresh reactions
      try {
        const response = await api.get(`/reactions/comment/${commentId}`);
        if (response.data.success && response.data.reactions) {
          setCommentReactions(prev => ({
            ...prev,
            [commentId]: response.data.reactions
          }));
        }
      } catch (error) {
        // Ignore error, optimistic update already done
      }
    } catch (error) {
      console.error('Error handling comment reaction:', error);
      // Reload comments to revert
      await loadComments();
    }
  };

  // Only root comments (no replies)
  const rootComments = comments.filter(c => !c.parentCommentId);

  return (
    <div className="px-4 py-4 border-t border-border bg-muted/20">
      {/* New Comment Input */}
      {user && (
        <div className="flex gap-3 mb-4">
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarImage 
              src={
                user.avatar || user.avatarUrl
                  ? ((user.avatar || user.avatarUrl).startsWith('http') || (user.avatar || user.avatarUrl).startsWith('https'))
                    ? (user.avatar || user.avatarUrl)
                    : `${API_BASE_URL}${(user.avatar || user.avatarUrl).startsWith('/') ? (user.avatar || user.avatarUrl) : '/' + (user.avatar || user.avatarUrl)}`
                  : null
              } 
            />
            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
              {user.username?.charAt(0).toUpperCase() || user.id?.charAt(0).toUpperCase() || 'U'}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-2">
            <div className="flex gap-2">
              <Input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Escreve um comentário..."
                className="flex-1 h-9 bg-muted border-border text-foreground text-sm placeholder:text-muted-foreground"
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSubmit()}
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleImageChange}
                className="hidden"
                id="comment-image-input"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 border-border"
              >
                <Camera className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                onClick={handleSubmit}
                disabled={!newComment.trim() || isSubmitting}
                className="h-9 bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
            {commentImagePreview && (
              <div className="relative inline-block">
                {commentImage?.type?.startsWith('video/') ? (
                  <video src={commentImagePreview} controls className="max-w-xs max-h-48 rounded-lg" />
                ) : (
                  <img src={commentImagePreview} alt="Preview" className="max-w-xs max-h-48 rounded-lg object-contain" />
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={removeCommentImage}
                  className="absolute top-1 right-1 h-6 w-6 p-0"
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Comments List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="flex justify-center py-4">
            <Loader2 className="h-5 w-5 text-muted-foreground animate-spin" />
          </div>
        ) : rootComments.length > 0 ? (
          rootComments.map((comment) => (
            <CommentItem
              key={comment.id || comment.$id}
              comment={comment}
              user={user}
              profiles={profiles}
              reactions={commentReactions}
              onReact={handleCommentReact}
            />
          ))
        ) : (
          <p className="text-center text-muted-foreground text-sm py-2">
            Ainda não há comentários
          </p>
        )}
      </div>
    </div>
  );
}
