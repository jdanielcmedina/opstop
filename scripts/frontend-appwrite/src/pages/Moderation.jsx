import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Shield, Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import { useAppwriteAuth } from '@/hooks/useAppwriteAuth';
import { getPosts } from '@/services/appwritePosts';
import { deletePostAsModerator, deleteCommentAsModerator, checkModeratorStatus } from '@/services/appwriteModeration';
import ModerationModal from '@/components/common/ModerationModal';
import AlertModal from '@/components/common/AlertModal';

export default function Moderation() {
  const navigate = useNavigate();
  const { user, userProfile, loading: authLoading } = useAppwriteAuth();
  const [loading, setLoading] = useState(true);
  const [isModerator, setIsModerator] = useState(false);
  const [moderatorDistricts, setModeratorDistricts] = useState([]);
  const [posts, setPosts] = useState([]);
  const [selectedPost, setSelectedPost] = useState(null);
  const [showModerationModal, setShowModerationModal] = useState(false);
  const [moderationType, setModerationType] = useState(null); // 'post' or 'comment'
  const [alertModal, setAlertModal] = useState({ open: false, title: '', message: '', type: 'info' });

  useEffect(() => {
    if (!authLoading) {
      loadModeratorStatus();
    }
  }, [user, userProfile, authLoading]);

  useEffect(() => {
    if (isModerator && moderatorDistricts.length > 0) {
      loadPosts();
    }
  }, [isModerator, moderatorDistricts]);

  const loadModeratorStatus = async () => {
    try {
      const response = await checkModeratorStatus();
      if (response.success !== false) {
        setIsModerator(response.isModerator || response.isAdmin);
        setModeratorDistricts(response.districts || []);
        
        if (!response.isModerator && !response.isAdmin) {
          // Redirect if not moderator
          setAlertModal({
            open: true,
            title: 'Acesso Negado',
            message: 'Não tens permissão para aceder a esta página.',
            type: 'error',
            onClose: () => navigate('/')
          });
          return;
        }
      }
    } catch (error) {
      console.error('Error loading moderator status:', error);
      setAlertModal({
        open: true,
        title: 'Erro',
        message: 'Erro ao verificar status de moderador.',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const loadPosts = async () => {
    try {
      setLoading(true);
      
      // Load posts from all districts this moderator can moderate
      const districtsParam = moderatorDistricts.join(',');
      const { posts: loadedPosts } = await getPosts({
        category: 'all',
        districts: districtsParam,
        limit: 50
      });

      setPosts(loadedPosts || []);
    } catch (error) {
      console.error('Error loading posts:', error);
      setAlertModal({
        open: true,
        title: 'Erro',
        message: 'Erro ao carregar publicações.',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleModeratePost = (post) => {
    setSelectedPost(post);
    setModerationType('post');
    setShowModerationModal(true);
  };

  const handleModerateComment = (comment, post) => {
    setSelectedPost({ ...post, comment });
    setModerationType('comment');
    setShowModerationModal(true);
  };

  const handleConfirmModeration = async (reason) => {
    try {
      if (moderationType === 'post') {
        await deletePostAsModerator(selectedPost.id, reason);
        setAlertModal({
          open: true,
          title: 'Sucesso',
          message: 'Publicação eliminada com sucesso.',
          type: 'success'
        });
      } else if (moderationType === 'comment') {
        await deleteCommentAsModerator(selectedPost.comment.id, reason);
        setAlertModal({
          open: true,
          title: 'Sucesso',
          message: 'Comentário eliminado com sucesso.',
          type: 'success'
        });
      }
      
      setShowModerationModal(false);
      setSelectedPost(null);
      loadPosts(); // Reload posts
    } catch (error) {
      console.error('Error moderating:', error);
      setAlertModal({
        open: true,
        title: 'Erro',
        message: error.response?.data?.error?.message || 'Erro ao eliminar conteúdo.',
        type: 'error'
      });
    }
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isModerator) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="bg-card border-border max-w-md">
          <CardContent className="p-6 text-center">
            <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-foreground mb-2">Acesso Negado</h2>
            <p className="text-muted-foreground mb-4">Não tens permissão para aceder a esta página.</p>
            <Button onClick={() => navigate('/')} variant="outline">
              Voltar ao Início
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/')}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold text-foreground">Moderação</h1>
          </div>
          {moderatorDistricts.length > 0 && (
            <div className="flex flex-wrap gap-2 ml-auto">
              {moderatorDistricts.map((district, index) => (
                <Badge key={index} variant="outline" className="text-xs">
                  {district}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        <div className="space-y-4">
          {posts.length === 0 ? (
            <Card className="bg-card border-border">
              <CardContent className="p-6 text-center text-muted-foreground">
                Nenhuma publicação encontrada nos teus distritos de moderação.
              </CardContent>
            </Card>
          ) : (
            posts.map((post) => (
              <Card key={post.id} className="bg-card border-border">
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <CardTitle className="text-lg text-foreground mb-2">{post.title || 'Sem título'}</CardTitle>
                      <p className="text-sm text-muted-foreground mb-2">{post.description}</p>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="text-xs">{post.category}</Badge>
                        <Badge variant="outline" className="text-xs">{post.district}</Badge>
                        {post.profiles && (
                          <Badge variant="outline" className="text-xs">
                            @{post.profiles.username}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Button
                      onClick={() => handleModeratePost(post)}
                      variant="destructive"
                      size="sm"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Eliminar
                    </Button>
                  </div>
                </CardHeader>

                {/* Comments */}
                {post.comments && post.comments.length > 0 && (
                  <CardContent className="pt-0 border-t border-border mt-4">
                    <h3 className="text-sm font-semibold text-foreground mb-3">Comentários</h3>
                    <div className="space-y-3">
                      {post.comments.map((comment) => (
                        <div key={comment.id} className="flex items-start justify-between gap-4 p-3 bg-muted/30 rounded-lg">
                          <div className="flex-1">
                            <p className="text-sm text-foreground mb-1">{comment.content}</p>
                            {comment.profile && (
                              <p className="text-xs text-muted-foreground">@{comment.profile.username}</p>
                            )}
                          </div>
                          <Button
                            onClick={() => handleModerateComment(comment, post)}
                            variant="destructive"
                            size="sm"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                )}
              </Card>
            ))
          )}
        </div>
      </main>

      {/* Moderation Modal */}
      <ModerationModal
        open={showModerationModal}
        onClose={() => {
          setShowModerationModal(false);
          setSelectedPost(null);
        }}
        onConfirm={handleConfirmModeration}
        title={moderationType === 'post' ? 'Eliminar Publicação' : 'Eliminar Comentário'}
        message={moderationType === 'post' 
          ? 'Tens a certeza que queres eliminar esta publicação? O utilizador será notificado.'
          : 'Tens a certeza que queres eliminar este comentário? O utilizador será notificado.'}
        targetType={moderationType === 'post' ? 'publicação' : 'comentário'}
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
