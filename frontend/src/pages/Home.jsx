import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Plus, 
  Map as MapIcon, 
  List, 
  Loader2,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import PostCard from '@/components/feed/PostCard';
import MapView from '@/components/map/MapView';
import CreatePostModal from '@/components/feed/CreatePostModal';
import FilterBar from '@/components/common/FilterBar';
import Sidebar from '@/components/common/Sidebar';
import Header from '@/components/common/Header';
import ProfileModal from '@/components/profile/ProfileModal';
import LoginModal from '@/components/common/LoginModal';
import { useAuth } from '@/hooks/useAuth';
import { getPosts, getReactions, getCommentCount, getTopComments } from '@/services/posts';
import { saveFavoriteDistricts } from '@/services/userPreferences';
import { calculateDistance } from '@/utils/distance';
import api from '@/config/api';
import { storage } from '@/utils/storage';
import { toggleReaction } from '@/services/reactions';

export default function Home() {
  const { user, userProfile, loading: authLoading, logout, checkAuth } = useAuth();
  
  // Load preferences from localStorage
  const prefs = storage.getPreferences() || {};
  const [view, setView] = useState(prefs.view || 'feed');
  const [filter, setFilter] = useState(prefs.filter || 'all');
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userReactions, setUserReactions] = useState({});
  const [reactionsMap, setReactionsMap] = useState({});
  const [authorsReputation, setAuthorsReputation] = useState({});
  const [selectedDistricts, setSelectedDistricts] = useState(prefs.selectedDistricts || []);
  
  // Advanced filters
  const [sortBy, setSortBy] = useState(prefs.sortBy || 'recent');
  
  // Load favorite districts from user profile when user logs in
  useEffect(() => {
    if (userProfile && userProfile.favoriteDistricts && userProfile.favoriteDistricts.length > 0) {
      const currentPrefs = storage.getPreferences() || {};
      setSelectedDistricts(userProfile.favoriteDistricts);
      storage.setPreferences({
        ...currentPrefs,
        selectedDistricts: userProfile.favoriteDistricts
      });
    }
  }, [userProfile]);
  
  // Save preferences to localStorage when they change
  useEffect(() => {
    storage.setPreferences({
      view,
      filter,
      selectedDistricts,
      sortBy
    });
    
    // Save to database if user is authenticated
    if (user && user.id && selectedDistricts.length > 0) {
      saveFavoriteDistricts(user.id, selectedDistricts);
    }
  }, [view, filter, selectedDistricts, sortBy, user]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedMapPost, setSelectedMapPost] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [commentStates, setCommentStates] = useState({});
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedProfileEmail, setSelectedProfileEmail] = useState(null);
  const [selectedProfileUserId, setSelectedProfileUserId] = useState(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  
  // Force re-check auth when login modal closes to ensure state is updated
  useEffect(() => {
    if (!showLoginModal && !authLoading) {
      // Small delay to ensure auth state has propagated after login
      const timer = setTimeout(() => {
        checkAuth();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [showLoginModal, authLoading]); // Removed checkAuth from dependencies

  useEffect(() => {
    // Load posts regardless of authentication (backend allows optional auth)
    if (!authLoading) {
      loadPosts();
    }
  }, [filter, selectedDistricts, authLoading, sortBy]);

  // Re-check auth when component mounts or user changes (only once)
  useEffect(() => {
    if (!authLoading && !user) {
      checkAuth();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run on mount, removed dependencies to prevent loops

  // Get user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        (error) => console.log('Location error:', error),
        { enableHighAccuracy: true }
      );
    }
  }, []);

  const loadPosts = async () => {
    try {
      setIsLoading(true);
      
      const { posts: loadedPosts } = await getPosts({
        category: filter,
        districts: selectedDistricts,
        limit: 20,
        sortBy: sortBy
      });

      // Backend already returns reactions, commentCount, and topComment in each post
      // Build reactions map from posts data - ALWAYS use backend data
      const reactionsMapData = {};
      const userReactionsMapData = {};
      
      loadedPosts.forEach(post => {
        const postId = String(post.id || post.$id);
        
        // ALWAYS use reactions from backend response (backend is source of truth)
        // Always initialize reactionsMapData for every post, even if post.reactions is missing
        reactionsMapData[postId] = post.reactions ? {
          counts: {
            like: post.reactions.counts?.like || 0,
            dislike: post.reactions.counts?.dislike || 0
          },
          userReaction: post.reactions.userReaction || null
        } : { counts: { like: 0, dislike: 0 }, userReaction: null };
        
        if (post.reactions?.userReaction) {
          userReactionsMapData[postId] = post.reactions.userReaction;
        }
        
        // Ensure commentCount is set (backend provides it)
        if (typeof post.commentCount === 'undefined') {
          post.commentCount = 0;
        }
      });
      
      // Force update reactions map with backend data
      setReactionsMap(reactionsMapData);
      setUserReactions(userReactionsMapData);
      setPosts(loadedPosts);

      // Load authors reputation (already included in posts.profiles)
      const authorsData = {};
      loadedPosts.forEach(post => {
        if (post.profiles && (post.profiles.id || post.profiles.$id)) {
          authorsData[post.userId] = post.profiles;
        }
      });
      setAuthorsReputation(authorsData);
    } catch (error) {
      console.error('Error loading posts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!user) {
      setShowLoginModal(true);
      return;
    }
    try {
      await api.delete(`/posts/${postId}`);
      setPosts((prev) => prev.filter((p) => String(p.id || p.$id) !== String(postId)));
      setReactionsMap((prev) => {
        const next = { ...prev };
        delete next[postId];
        return next;
      });
    } catch (error) {
      console.error('Error deleting post:', error);
      alert(error.response?.data?.error || 'Não foi possível apagar a publicação.');
      throw error;
    }
  };

  const handleReact = async (postId, reactionType) => {
    // Wait for auth to load
    if (authLoading) {
      return;
    }

    // Check if user is authenticated
    if (!user || !user.id) {
      // Show login modal or redirect
      setShowLoginModal(true);
      return;
    }

    try {
      const post = posts.find(p => p.id === postId || p.$id === postId);
      if (!post) return;

      const currentReaction = reactionsMap[postId]?.userReaction;
      const currentCounts = reactionsMap[postId]?.counts || { like: 0, dislike: 0 };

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
          // Remove old reaction count
          newCounts[currentReaction] = Math.max(0, newCounts[currentReaction] - 1);
        }
        newUserReaction = reactionType;
        newCounts[reactionType] = (newCounts[reactionType] || 0) + 1;
      }

      setReactionsMap(prev => ({
        ...prev,
        [postId]: {
          counts: newCounts,
          userReaction: newUserReaction
        }
      }));

      setUserReactions(prev => {
        if (newUserReaction) {
          return { ...prev, [postId]: newUserReaction };
        } else {
          const updated = { ...prev };
          delete updated[postId];
          return updated;
        }
      });

      // Call API - optimistic update already done above, just confirm with server
      try {
        await toggleReaction('post', postId, reactionType);
        // Refresh reactions from server to ensure sync
        const updatedReactions = await getReactions([postId]);
        if (updatedReactions[postId]) {
          setReactionsMap(prev => ({
            ...prev,
            [postId]: updatedReactions[postId]
          }));
          if (updatedReactions[postId].userReaction) {
            setUserReactions(prev => ({
              ...prev,
              [postId]: updatedReactions[postId].userReaction
            }));
          } else {
            setUserReactions(prev => {
              const updated = { ...prev };
              delete updated[postId];
              return updated;
            });
          }
        }
      } catch (apiError) {
        console.error('Error toggling reaction:', apiError);
        // Revert optimistic update on error
        const postIdStr = String(postId);
        setReactionsMap(prev => ({
          ...prev,
          [postIdStr]: {
            counts: currentCounts,
            userReaction: currentReaction
          }
        }));
      }
    } catch (error) {
      console.error('Error handling reaction:', error);
      // Revert optimistic update by reloading reactions
      const updatedReactions = await getReactions([postId]);
      if (updatedReactions[postId]) {
        setReactionsMap(prev => ({
          ...prev,
          [postId]: updatedReactions[postId]
        }));
      }
    }
  };

  const handleRefresh = () => {
    loadPosts();
  };

  const handleToggleComments = (postId) => {
    const postIdStr = String(postId);
    setCommentStates(prev => ({
      ...prev,
      [postIdStr]: !prev[postIdStr]
    }));
  };

  const handleOpenMap = (post) => {
    setSelectedMapPost(post);
    setView('map');
  };

  const handleCreatePost = async () => {
    await loadPosts();
  };


  // Filter and sort posts
  const filteredAndSortedPosts = useMemo(() => {
    let filtered = posts;
    
    // Category filter
    if (filter !== 'all') {
      filtered = filtered.filter(p => p.category === filter);
    }
    
    // Sort posts
    const sorted = [...filtered];
    if (sortBy === 'recent') {
      sorted.sort((a, b) => {
        const dateA = (a.createdAt || a.$createdAt) ? new Date(a.createdAt || a.$createdAt).getTime() : 0;
        const dateB = (b.createdAt || b.$createdAt) ? new Date(b.createdAt || b.$createdAt).getTime() : 0;
        return dateB - dateA;
      });
    } else if (sortBy === 'distance' && userLocation) {
      sorted.sort((a, b) => {
        if (!a.latitude || !a.longitude) return 1;
        if (!b.latitude || !b.longitude) return -1;
        
        const distA = calculateDistance(userLocation[0], userLocation[1], a.latitude, a.longitude);
        const distB = calculateDistance(userLocation[0], userLocation[1], b.latitude, b.longitude);
        return distA - distB;
      });
    }
    
    return sorted;
  }, [posts, filter, sortBy, userLocation]);

  return (
    <div className="min-h-screen bg-background flex flex-col w-full max-w-full overflow-x-hidden">
      {/* Header (only for authenticated users) */}
      {!authLoading && user && (
        <Header
          user={user}
          userProfile={userProfile}
          viewMode={view}
          onViewModeChange={setView}
          onRefresh={handleRefresh}
          onLogout={logout}
          onViewProfile={(email, userId) => {
            setSelectedProfileEmail(email);
            setSelectedProfileUserId(userId);
            setShowProfileModal(true);
          }}
          onViewProfileOld={(email) => {
            setSelectedProfileEmail(email);
            setShowProfileModal(true);
          }}
        />
      )}

      {/* Content */}
      <main className="flex-1 relative overflow-y-auto">
        {authLoading ? (
          <div className="flex items-center justify-center h-full min-h-[60vh]">
            <Loader2 className="h-8 w-8 text-primary animate-spin" />
          </div>
        ) : !user ? (
          <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
            {/* Background Image - Full Screen */}
            <div
              className="absolute inset-0 z-0"
              style={{
                backgroundImage:
                  "url('https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1920&q=80')",
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                filter: 'grayscale(1) brightness(0.35)'
              }}
              aria-hidden="true"
            />
            <div className="absolute inset-0 z-0 bg-black/60" aria-hidden="true" />
            
            {/* Content - Centered */}
            <div className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
              <div className="flex flex-col items-center text-center space-y-6">
                <div className="inline-flex items-center gap-3">
                  <div className="bg-primary text-primary-foreground rounded-md px-2.5 py-1.5 font-extrabold text-sm brand-logo">
                    OP
                  </div>
                  <span className="text-3xl sm:text-4xl font-extrabold text-foreground brand-logo">OPSTOP</span>
                </div>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-foreground leading-tight max-w-3xl">
                  Alertas de trânsito em tempo real para a tua zona.
                </h1>
                <p className="text-muted-foreground text-base sm:text-lg max-w-2xl">
                  Junta-te à comunidade e recebe alertas úteis antes de sair de casa.
                  Só utilizadores registados podem aceder ao feed.
                </p>
                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <Button
                    onClick={() => setShowLoginModal(true)}
                    className="h-12 px-8 bg-primary text-primary-foreground hover:bg-primary/90 text-base font-semibold"
                  >
                    <span>Entrar</span>
                    <span className="opacity-50 mx-2">ou</span>
                    <span>Registar</span>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    className="h-12 px-8 text-base font-semibold bg-background/40 border-border text-foreground hover:bg-background/60"
                  >
                    <Link to="/map">Ver mapa</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Filter Bar - Mobile (sticky below header) */}
            <div className="lg:hidden sticky top-16 z-40">
              <FilterBar
                selectedCategory={filter}
                onCategoryChange={setFilter}
                sortBy={sortBy}
                onSortByChange={setSortBy}
                userLocation={userLocation}
              />
            </div>

            <AnimatePresence mode="wait">
              {view === 'feed' ? (
                <motion.div
                  key="feed"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-4 lg:py-6 w-full"
                >
                  {/* Desktop Filter Bar - Full width */}
                  <div className="hidden lg:block mb-6 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8">
                    <FilterBar
                      selectedCategory={filter}
                      onCategoryChange={setFilter}
                      sortBy={sortBy}
                      onSortByChange={setSortBy}
                      userLocation={userLocation}
                    />
                  </div>

                  <div className="flex gap-4 md:gap-6">
                    {/* Main Feed */}
                    <div className="flex-1 max-w-3xl mx-auto lg:mx-0 lg:mr-0 min-w-0">
                      {isLoading ? (
                        <div className="flex justify-center py-12">
                          <Loader2 className="h-8 w-8 text-primary animate-spin" />
                        </div>
                      ) : filteredAndSortedPosts.length === 0 ? (
                        <div className="text-center py-12">
                          <p className="text-muted-foreground">Nenhuma ocorrência encontrada</p>
                        </div>
                      ) : (
                        <div className="space-y-5 md:space-y-6 pb-20 sm:pb-24 lg:pb-8">
                          <AnimatePresence>
                            {filteredAndSortedPosts.map((post) => {
                              const postId = String(post.id || post.$id);
                              // reactionsMap is always initialized with backend data in loadPosts
                              // Use reactionsMap if it exists (has latest state including optimistic updates)
                              // Fallback to post.reactions if reactionsMap doesn't have this postId yet
                              const postReactions = reactionsMap[postId] || post.reactions || { counts: { like: 0, dislike: 0 }, userReaction: null };
                              
                              return (
                                <PostCard
                                  key={postId}
                                  post={post}
                                  reactions={postReactions}
                                onReact={handleReact}
                                onToggleComments={() => handleToggleComments(postId)}
                                showComments={commentStates[postId] || false}
                                onOpenMap={handleOpenMap}
                                onViewProfile={(email, userId) => {
                                  setSelectedProfileEmail(email);
                                  setSelectedProfileUserId(userId);
                                  setShowProfileModal(true);
                                }}
                                user={user}
                                currentUser={user || userProfile}
                                onDelete={handleDeletePost}
                                onCommentAdded={async () => {
                                  // Reload posts to get updated comment count
                                  await loadPosts();
                                }}
                              />
                            );
                            })}
                          </AnimatePresence>
                        </div>
                      )}
                    </div>
                    
                    {/* Sidebar - Desktop Only */}
                    <div className="hidden lg:block">
                      <Sidebar
                        selectedDistricts={selectedDistricts}
                        onDistrictsChange={setSelectedDistricts}
                      />
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="map"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0"
                >
                  <MapView
                    posts={filteredAndSortedPosts}
                    selectedPost={selectedMapPost}
                    onSelectPost={setSelectedMapPost}
                    userLocation={userLocation}
                    reactions={reactionsMap}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </main>

      {/* FAB (only for authenticated users) */}
      {!authLoading && user && (
        <motion.div
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 safe-area-bottom"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Button
            onClick={() => setShowCreateModal(true)}
            size="lg"
            className="h-14 w-14 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/30"
          >
            <Plus className="h-6 w-6" />
          </Button>
        </motion.div>
      )}

      {/* Create Post Modal */}
      <CreatePostModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={handleCreatePost}
        user={user}
      />

      {/* Profile Modal */}
      <ProfileModal
        open={showProfileModal}
        onClose={() => {
          setShowProfileModal(false);
          setSelectedProfileEmail(null);
          setSelectedProfileUserId(null);
        }}
        userEmail={selectedProfileEmail || user?.email}
        userId={selectedProfileUserId || user?.id}
      />

      {/* Login Modal */}
      <LoginModal
        open={showLoginModal}
        onOpenChange={setShowLoginModal}
        onSuccess={async () => {
          // Wait for auth state to update
          await new Promise(resolve => setTimeout(resolve, 300));
          // Force check auth again
          await checkAuth();
          // Reload posts
          handleRefresh();
          setShowLoginModal(false);
        }}
      />
    </div>
  );
}
