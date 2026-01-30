import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getCommentFileUrl } from '@/config/appwrite';
import { Send, Loader2, ThumbsUp, ThumbsDown, Camera, X, Trash2, Pencil } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { pt } from 'date-fns/locale';
import { motion, AnimatePresence } from 'framer-motion';
import { getComments, createComment, deleteComment } from '@/services/appwriteComments';
import { toggleReaction } from '@/services/appwriteReactions';
import ReportButton from '@/components/common/ReportButton';
import AlertModal from '@/components/common/AlertModal';
import EditCommentModal from './EditCommentModal';
import ConfirmModal from '@/components/common/ConfirmModal';

function CommentItem({ comment, user, profiles, reactions, onReact, onDeleteComment, onCommentUpdated, onViewProfile }) {
  const commentId = comment.id || comment.$id;
  const commentReactions = reactions?.[commentId] || { counts: { like: 0, dislike: 0 }, userReaction: null };
  const likeCount = commentReactions.counts?.like || 0;
  const dislikeCount = commentReactions.counts?.dislike || 0;
  const userReaction = commentReactions.userReaction;

  const timeAgo = (comment.createdAt || comment.$createdAt)
    ? formatDistanceToNow(new Date(comment.createdAt || comment.$createdAt), { addSuffix: true, locale: pt })
    : '';
  
  // Check if comment was edited (updatedAt !== createdAt)
  const isEdited = comment.updatedAt && comment.createdAt && 
    new Date(comment.updatedAt).getTime() !== new Date(comment.createdAt).getTime();
  
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  // Get profile from comment.profile (comes from backend) or from profiles map (for compatibility)
  const authorProfile = comment.profile || profiles[comment.userId] || null;
  const authorName = authorProfile?.name || authorProfile?.username || 'Anónimo';
  const authorInitial = authorName.charAt(0).toUpperCase();
  
  // Construct avatar URL - Appwrite URLs are already full URLs
  const authorAvatarUrl = authorProfile?.avatarUrl || null;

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
            {onViewProfile && authorProfile ? (
              <button
                onClick={() => {
                  const userId = authorProfile.id || comment.userId;
                  const email = authorProfile.email;
                  onViewProfile(email, userId);
                }}
                className="text-xs font-medium text-foreground hover:text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 rounded"
              >
                {authorName}
              </button>
            ) : (
              <p className="text-xs font-medium text-foreground">{authorName}</p>
            )}
            <p className="text-sm text-muted-foreground break-words">{comment.content}</p>
            {comment.imageUrl && (
              <div className="mt-2">
                <img 
                  src={comment.imageUrl.startsWith('http') || comment.imageUrl.startsWith('https')
                    ? comment.imageUrl
                    : getCommentFileUrl(comment.imageUrl)} 
                  alt="Comment attachment" 
                  className="max-w-full h-auto rounded-lg max-h-64 object-contain" 
                />
              </div>
            )}
          </div>
          <div className="flex items-center gap-3 mt-2 px-1 flex-wrap">
            <span className="text-xs text-muted-foreground">{timeAgo}</span>
            {isEdited && (
              <span className="text-xs text-muted-foreground/70 italic">(editado)</span>
            )}
            {user && (
              <>
                <ReportButton 
                  targetType="comment" 
                  targetId={commentId} 
                />
                {String(comment.userId) === String(user?.id || user?.$id) && (
                  <>
                    {onCommentUpdated && (
                      <motion.button
                        onClick={() => setShowEditModal(true)}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="p-1 rounded-md text-primary hover:bg-primary/10 transition-colors"
                        title="Editar comentário"
                      >
                        <Pencil className="h-3 w-3" />
                      </motion.button>
                    )}
                    {onDeleteComment && (
                      <motion.button
                        onClick={() => setShowDeleteConfirm(true)}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="p-1 rounded-md text-red-500 hover:bg-red-500/10 transition-colors"
                        title="Eliminar comentário"
                      >
                        <Trash2 className="h-3 w-3" />
                      </motion.button>
                    )}
                  </>
                )}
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
      
      {/* Edit Comment Modal */}
      {showEditModal && (
        <EditCommentModal
          open={showEditModal}
          onClose={() => setShowEditModal(false)}
          comment={comment}
          user={user}
          onSuccess={() => {
            if (onCommentUpdated) onCommentUpdated(commentId);
            setShowEditModal(false);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={() => {
          if (onDeleteComment) {
            onDeleteComment(commentId);
          }
        }}
        title="Eliminar Comentário"
        message="Tens a certeza que queres eliminar este comentário? Ele será marcado como inativo e não aparecerá no feed."
        confirmText="Eliminar"
        cancelText="Cancelar"
        variant="destructive"
      />
    </div>
  );
}

export default function CommentSection({ postId, user, onViewProfile, onCommentAdded, isVisible = true, initialComments = null, onShowLogin }) {
  const [comments, setComments] = useState([]);
  const [profiles, setProfiles] = useState({});
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [commentReactions, setCommentReactions] = useState({});
  const [userCommentReactions, setUserCommentReactions] = useState({});
  const [commentImages, setCommentImages] = useState([]); // Array of { file, preview }
  const fileInputRef = React.useRef(null);
  const [alertModal, setAlertModal] = useState({ open: false, title: '', message: '', type: 'info' });


  // Load comments when component mounts, postId changes, or when made visible
  // Always load from API when visible - initialComments is just for initial state
  useEffect(() => {
    if (isVisible && postId) {
      // Always load comments from API when section becomes visible
      // This ensures we get the latest comments even if initialComments was provided
      loadComments();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId, isVisible]);

  // Auto-refresh comments every 10 seconds when visible (silent refresh - no loading state)
  useEffect(() => {
    if (!isVisible || !postId) return;

    const interval = setInterval(() => {
      loadComments(false); // Silent refresh - don't show loading spinner
    }, 10000); // Refresh every 10 seconds

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVisible, postId]);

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
      
      const result = await getComments(postId);
      
      if (result.success) {
        const commentsData = result.comments || [];
        processCommentsData(commentsData);
      } else {
        console.error('❌ Failed to load comments:', result.error);
      }
    } catch (error) {
      console.error('❌ Error loading comments:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Reactions are now loaded with comments, no separate function needed

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    const newImages = files
      .filter(file => file.type.startsWith('image/') || file.type.startsWith('video/'))
      .map(file => ({
        file,
        preview: URL.createObjectURL(file)
      }));
    
    if (newImages.length > 0) {
      setCommentImages(prev => [...prev, ...newImages]);
    }
    
    // Reset input to allow selecting same file again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeCommentImage = (index) => {
    setCommentImages(prev => {
      const newImages = [...prev];
      if (newImages[index]?.preview) {
        URL.revokeObjectURL(newImages[index].preview);
      }
      newImages.splice(index, 1);
      return newImages;
    });
  };

  const removeAllCommentImages = () => {
    commentImages.forEach(img => {
      if (img.preview) {
        URL.revokeObjectURL(img.preview);
      }
    });
    setCommentImages([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async () => {
    if (!newComment.trim() || isSubmitting) return;
    
    // Check if user is authenticated
    if (!user) {
      if (onShowLogin) {
        onShowLogin();
      } else {
        alert('Precisas de fazer login para comentar. Regista-te ou faz login para participar!');
      }
      return;
    }
    
    setIsSubmitting(true);
    try {
      const files = commentImages.map(img => img.file);
      const result = await createComment(postId, newComment, null, files.length > 0 ? files : null);
      
      if (result.success && result.comment) {
        // Add comment optimistically to the list
        const newCommentObj = {
          ...result.comment,
          // Ensure reactions structure exists
          reactions: result.comment.reactions || { counts: { like: 0, dislike: 0 }, userReaction: null }
        };
        
        // Add to comments state immediately (optimistic update)
        setComments(prev => [...prev, newCommentObj]);
        
        // Update profiles map
        if (newCommentObj.profile) {
          setProfiles(prev => ({
            ...prev,
            [newCommentObj.userId]: newCommentObj.profile
          }));
        }
        
        // Update reactions map
        if (newCommentObj.reactions) {
          setCommentReactions(prev => ({
            ...prev,
            [newCommentObj.id || newCommentObj.$id]: newCommentObj.reactions
          }));
        }
        
        // Clear input
        setNewComment('');
        removeAllCommentImages();
        
        // Notify parent if callback exists (but don't force refresh)
        if (onCommentAdded) {
          onCommentAdded();
        }
      }
    } catch (error) {
      console.error('Error creating comment:', error);
      setAlertModal({ 
        open: true, 
        title: 'Erro', 
        message: 'Erro ao criar comentário. Tenta novamente.', 
        type: 'error' 
      });
    } finally {
      setIsSubmitting(false);
    }
  };


  const handleCommentReact = async (commentId, reactionType) => {
    if (!user || (!user.id && !user.$id)) {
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

      // Call Appwrite service
      await toggleReaction('comment', commentId, reactionType);

      // Silently reload reactions after a delay (don't block UI)
      setTimeout(async () => {
        try {
          await loadComments(false); // Silent refresh
        } catch (error) {
          // Ignore error, optimistic update already done
        }
      }, 500);
    } catch (error) {
      console.error('Error handling comment reaction:', error);
      // Reload comments to revert optimistic update
      await loadComments();
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!user || (!user.id && !user.$id)) return;

    try {
      const result = await deleteComment(commentId);
      
      if (result.success) {
        // Remove comment from local state (optimistic update)
        setComments(prev => prev.filter(c => String(c.id || c.$id) !== String(commentId)));
        
        // Notify parent if callback exists
        if (onCommentAdded) {
          onCommentAdded();
        }
      } else {
        throw new Error(result.error?.message || 'Erro ao eliminar comentário');
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
      setAlertModal({ 
        open: true, 
        title: 'Erro', 
        message: error.message || 'Erro ao eliminar comentário. Tenta novamente.', 
        type: 'error' 
      });
      // Reload comments to revert
      await loadComments();
    }
  };

  const handleCommentUpdated = async (commentId) => {
    // Silently reload comments to get updated data (no loading spinner)
    await loadComments(false);
    
    // Notify parent if callback exists
    if (onCommentAdded) {
      onCommentAdded();
    }
  };

  // Only root comments (no replies)
  // Filter out comments that have a parentCommentId (replies)
  const rootComments = comments.filter(c => {
    const hasParent = c.parentCommentId && c.parentCommentId !== null && c.parentCommentId !== '';
    return !hasParent;
  });

  return (
    <div className="px-4 py-4 border-t border-border bg-muted/20">
      {/* New Comment Input */}
      {user ? (
        <div className="flex gap-3 mb-4">
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarImage 
              src={user.avatarUrl || null} 
            />
            <AvatarFallback className="bg-primary text-primary-foreground text-xs">
              {(user.name || user.username || user.id || 'U').charAt(0).toUpperCase()}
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
                multiple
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
            {commentImages.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {commentImages.map((img, index) => (
                  <div key={index} className="relative inline-block">
                    {img.file.type?.startsWith('video/') ? (
                      <video src={img.preview} controls className="max-w-xs max-h-48 rounded-lg" />
                    ) : (
                      <img src={img.preview} alt={`Preview ${index + 1}`} className="max-w-xs max-h-48 rounded-lg object-contain" />
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => removeCommentImage(index)}
                      className="absolute top-1 right-1 h-6 w-6 p-0"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="mb-4 p-4 rounded-lg bg-muted/50 border border-border text-center">
          <p className="text-sm text-muted-foreground mb-3">
            Faz login ou regista-te para comentar e participar na conversa!
          </p>
          <Button
            onClick={() => {
              if (onShowLogin) {
                onShowLogin();
              }
            }}
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
          >
            Fazer Login / Registar
          </Button>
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
              onDeleteComment={handleDeleteComment}
              onCommentUpdated={handleCommentUpdated}
              onViewProfile={onViewProfile}
            />
          ))
        ) : (
          <p className="text-center text-muted-foreground text-sm py-2">
            Ainda não há comentários
          </p>
        )}
      </div>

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
