import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from "@/components/ui/button";
import PostCard from '@/components/feed/PostCard';
import LoginModal from '@/components/common/LoginModal';
import { getPostById } from '@/services/appwritePosts';
import { getReactions } from '@/services/appwriteReactions';
import { useAppwriteAuth } from '@/hooks/useAppwriteAuth';
import { getSiteUrl } from '@/config/appwrite';

export default function PostView() {
  const { postId } = useParams();
  const navigate = useNavigate();
  const { user, userProfile } = useAppwriteAuth();
  const [post, setPost] = useState(null);
  const [reactions, setReactions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showLoginModal, setShowLoginModal] = useState(false);

  useEffect(() => {
    loadPost();
  }, [postId]);

  const loadPost = async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await getPostById(postId);
      
      if (result.success && result.post) {
        setPost(result.post);

        // Load reactions
        const postReactions = await getReactions('post', [result.post.id || result.post.$id]);
        setReactions(postReactions[result.post.id || result.post.$id] || { counts: { like: 0, dislike: 0 }, userReaction: null });
      } else {
        setError(result.error?.message || 'Publicação não encontrada');
      }
    } catch (err) {
      console.error('Error loading post:', err);
      setError('Erro ao carregar publicação');
    } finally {
      setLoading(false);
    }
  };

  // Update document title and meta tags for sharing
  useEffect(() => {
    if (post) {
      const title = `${post.category || 'Publicação'} - OPSTOP`;
      document.title = title;

      // Update Open Graph meta tags
      const updateMetaTag = (property, content) => {
        let meta = document.querySelector(`meta[property="${property}"]`);
        if (!meta) {
          meta = document.createElement('meta');
          meta.setAttribute('property', property);
          document.head.appendChild(meta);
        }
        meta.setAttribute('content', content);
      };

      const updateMetaName = (name, content) => {
        let meta = document.querySelector(`meta[name="${name}"]`);
        if (!meta) {
          meta = document.createElement('meta');
          meta.setAttribute('name', name);
          document.head.appendChild(meta);
        }
        meta.setAttribute('content', content);
      };

      const siteUrl = getSiteUrl();
      const postUrl = `${siteUrl}/post/${postId}`;
      const description = post.description?.substring(0, 200) || 'Publicação no OPSTOP';
      const imageUrl = post.mediaUrls && post.mediaUrls.length > 0 
        ? post.mediaUrls[0] 
        : (post.imageUrl || `${siteUrl}/icon-512x512.png`);

      updateMetaTag('og:title', title);
      updateMetaTag('og:description', description);
      updateMetaTag('og:image', imageUrl);
      updateMetaTag('og:url', postUrl);
      updateMetaTag('og:type', 'article');

      updateMetaName('twitter:card', 'summary_large_image');
      updateMetaName('twitter:title', title);
      updateMetaName('twitter:description', description);
      updateMetaName('twitter:image', imageUrl);
    }
  }, [post, postId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-xl font-bold text-foreground">Publicação</h1>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 py-6">
          <div className="text-center py-12">
            <p className="text-muted-foreground">{error || 'Publicação não encontrada'}</p>
            <Button
              onClick={() => navigate('/')}
              className="mt-4"
            >
              Voltar ao Feed
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold text-foreground">Publicação</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <PostCard
          post={post}
          reactions={reactions}
          onReact={async (postId, reactionType) => {
            // Reload reactions after reaction
            const updatedReactions = await getReactions('post', [postId]);
            setReactions(updatedReactions[postId] || { counts: { like: 0, dislike: 0 }, userReaction: null });
          }}
          onToggleComments={() => {}}
          showComments={true} // Always show comments on single post view
          onViewProfile={(email, userId) => {
            if (email) {
              navigate(`/profile?email=${encodeURIComponent(email)}`);
            } else if (userId) {
              navigate(`/profile?userId=${userId}`);
            }
          }}
          user={user || userProfile}
          currentUser={user || userProfile}
          onCommentAdded={() => {
            // Reload post to update comment count
            loadPost();
          }}
          onDeletePost={(postId) => {
            navigate('/');
          }}
          onPostUpdated={() => {
            loadPost();
          }}
          onPostSettingsChanged={(postId, settings) => {
            setPost(prev => ({
              ...prev,
              allowReactions: settings.allowReactions !== undefined ? settings.allowReactions : prev.allowReactions,
              allowComments: settings.allowComments !== undefined ? settings.allowComments : prev.allowComments
            }));
          }}
          onShowLogin={() => setShowLoginModal(true)}
        />
      </main>

      {/* Login Modal */}
      {showLoginModal && (
        <LoginModal
          open={showLoginModal}
          onOpenChange={setShowLoginModal}
        />
      )}
    </div>
  );
}
