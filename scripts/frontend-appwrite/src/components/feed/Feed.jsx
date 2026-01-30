import React, { useState, useEffect } from 'react';
import PostCard from './PostCard';
import { getPosts } from '@/services/appwritePosts';
import { getReactions } from '@/services/appwriteReactions';

export default function Feed({ category = 'all', selectedDistricts = [] }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reactionsMap, setReactionsMap] = useState({});

  useEffect(() => {
    loadPosts();
  }, [category, selectedDistricts]);

  const loadPosts = async () => {
    try {
      setLoading(true);
      
      const { posts: loadedPosts } = await getPosts({
        category,
        districts: selectedDistricts,
        limit: 20
      });

      setPosts(loadedPosts);

      // Load reactions for all posts
      const postIds = loadedPosts.map(p => p.id || p.$id);
      if (postIds.length > 0) {
        const reactions = await getReactions('post', postIds);
        setReactionsMap(reactions);
      }
    } catch (error) {
      console.error('Error loading posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReact = async (postId, reactionType) => {
    // Update UI optimistically
    const currentReactions = reactionsMap[postId] || { counts: { like: 0, dislike: 0 }, userReaction: null };
    const newReactions = { ...currentReactions };
    
    if (currentReactions.userReaction === reactionType) {
      newReactions.userReaction = null;
      newReactions.counts[reactionType] = Math.max(0, (newReactions.counts[reactionType] || 0) - 1);
    } else {
      if (currentReactions.userReaction) {
        newReactions.counts[currentReactions.userReaction] = Math.max(0, (newReactions.counts[currentReactions.userReaction] || 0) - 1);
      }
      newReactions.userReaction = reactionType;
      newReactions.counts[reactionType] = (newReactions.counts[reactionType] || 0) + 1;
    }

    setReactionsMap(prev => ({ ...prev, [postId]: newReactions }));

    // TODO: Call API to save reaction
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-[#00E676]"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {posts.length === 0 ? (
        <div className="text-center py-12 text-slate-400">
          <p>Nenhuma publicação encontrada.</p>
        </div>
      ) : (
        posts.map((post) => (
          <PostCard
            key={post.id || post.$id}
            post={post}
            reactions={reactionsMap[post.id || post.$id]}
            onReact={handleReact}
            onToggleComments={() => {}}
          />
        ))
      )}
    </div>
  );
}
