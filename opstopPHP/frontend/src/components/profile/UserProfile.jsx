import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from "../ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { 
  Shield, 
  Award,
  CheckCircle,
  XCircle,
  Loader2,
  Star,
  MessageCircle,
  Globe,
  Facebook,
  TrendingUp,
  FileText,
  MessageSquare,
  ThumbsUp,
  Calendar,
  Crown,
  BadgeCheck
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getAvatarUrl } from '../../config/api';
import { getCurrentUserProfile, getUserProfile, getUserStats, getUserMixedFeed, calculateLevel } from '../../services/profile';
import { getPostReactions } from '../../services/reactions';
import PostCard from '../feed/PostCard';

const LEVEL_CONFIG = {
  novato: { label: 'Novato', color: 'bg-slate-500/20 text-slate-400 border-slate-500/30', icon: '🌱' },
  iniciante: { label: 'Iniciante', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30', icon: '📚' },
  intermédio: { label: 'Intermédio', color: 'bg-green-500/20 text-green-400 border-green-500/30', icon: '⭐' },
  avançado: { label: 'Avançado', color: 'bg-purple-500/20 text-purple-400 border-purple-500/30', icon: '🚀' },
  experiente: { label: 'Experiente', color: 'bg-amber-500/20 text-amber-400 border-amber-500/30', icon: '🏆' },
  expert: { label: 'Expert', color: 'bg-orange-500/20 text-orange-400 border-orange-500/30', icon: '💎' },
  mestre: { label: 'Mestre', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', icon: '👑' }
};

export default function UserProfile({ userEmail, userId }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profileUser, setProfileUser] = useState(null);
  const [mixedFeed, setMixedFeed] = useState([]);
  const [reactionsMap, setReactionsMap] = useState({});
  const [userStats, setUserStats] = useState({ posts: 0, comments: 0, likesReceived: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, [userEmail, userId, user]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      
      let result;
      
      const isOwnProfile = (userId && user?.id && user?.$id && (String(userId) === String(user.id) || String(userId) === String(user.$id))) || 
                          (userEmail && user?.email && userEmail.toLowerCase() === user.email.toLowerCase());
      
      if (isOwnProfile) {
        result = await getCurrentUserProfile();
      } else if (userId) {
        result = await getUserProfile(userId);
      } else if (userEmail) {
        result = await getUserProfileByEmail(userEmail);
      } else {
        throw new Error('Email ou ID de utilizador é necessário');
      }
      
      if (result.success && result.user) {
        setProfileUser(result.user);
        const userDocId = result.user.id;

        // Load user stats
        try {
          const statsResult = await getUserStats(userDocId);
          if (statsResult.success) {
            setUserStats(statsResult.stats);
          }
        } catch (statsError) {
          console.error('Error loading user stats:', statsError);
        }

        // Load mixed feed (posts created + commented + reacted)
        try {
          const feedResult = await getUserMixedFeed(userDocId, 50);
          if (feedResult.success && feedResult.posts) {
            setMixedFeed(feedResult.posts);

            // Load reactions for all posts
            const postIds = feedResult.posts.map(p => p.id || p.$id);
            if (postIds.length > 0) {
              try {
                const reactionsData = {};
                await Promise.all(
                  postIds.map(async (postId) => {
                    try {
                      const reaction = await getPostReactions(postId);
                      reactionsData[postId] = reaction;
                    } catch (err) {
                      reactionsData[postId] = { counts: { like: 0, dislike: 0 }, userReaction: null };
                    }
                  })
                );
                setReactionsMap(reactionsData);
              } catch (reactionsError) {
                console.error('Error loading reactions:', reactionsError);
              }
            }
          }
        } catch (feedError) {
          console.error('Error loading mixed feed:', feedError);
          setMixedFeed([]);
        }
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Utilizador não encontrado</p>
      </div>
    );
  }

  // Calculate level based on points (ensure it matches backend calculation)
  const points = profileUser.points || 0;
  const calculatedLevel = calculateLevel(points);
  const levelKey = calculatedLevel.toLowerCase();
  const levelConfig = LEVEL_CONFIG[levelKey] || LEVEL_CONFIG.novato;
  const username = profileUser.username || profileUser.name || (userEmail ? userEmail.split('@')[0] : 'Utilizador');
  const displayName = profileUser.name || username;
  const initial = displayName.charAt(0).toUpperCase();

  // Avatar URL - Appwrite URLs are already full URLs
  const avatarUrl = profileUser.avatarUrl || null;

  const isPremium = profileUser.subscriptionPlan === 'premium';
  const isModerator = profileUser.isModerator || false;
  // Check if user is admin based on isAdmin flag, role, or email
  const isAdmin = profileUser.isAdmin || 
                  profileUser.role === 'admin' ||
                  (profileUser.email && ['daniel@bluestage.net', 'jdanielcmedina@gmail.com'].includes(profileUser.email.toLowerCase()));
  const isAuthority = profileUser.isAuthorityAgent || false;

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header Card - Improved Design */}
      <Card className="bg-gradient-to-br from-card via-card to-card/80 border-border overflow-hidden">
        <CardContent className="p-4 md:p-6">
          <div className="flex flex-col sm:flex-row items-start gap-4 md:gap-6">
            {/* Avatar Section */}
            <div className="relative">
              <Avatar className="h-20 w-20 md:h-28 md:w-28 ring-4 ring-background/50">
                <AvatarImage src={avatarUrl} />
                <AvatarFallback className="bg-primary text-primary-foreground text-2xl md:text-3xl font-bold">
                  {initial}
                </AvatarFallback>
              </Avatar>
              {/* Premium Badge on Avatar */}
              {isPremium && (
                <div className="absolute -bottom-1 -right-1 bg-yellow-500 rounded-full p-1.5">
                  <Crown className="h-3 w-3 md:h-4 md:w-4 text-yellow-900" />
                </div>
              )}
            </div>

            {/* User Info Section */}
            <div className="flex-1 min-w-0 w-full sm:w-auto">
              {/* Name and Badges Row */}
              <div className="flex flex-wrap items-center gap-2 md:gap-3 mb-3">
                <h2 className="text-xl md:text-2xl font-extrabold text-foreground truncate">{displayName}</h2>
                
                {/* Badges */}
                <div className="flex flex-wrap items-center gap-2">
                  {isAdmin && (
                    <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">
                      <BadgeCheck className="h-3 w-3 mr-1" />
                      ADMIN
                    </Badge>
                  )}
                  {isModerator && !isAdmin && (
                    <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-xs">
                      <Shield className="h-3 w-3 mr-1" />
                      MODERADOR
                    </Badge>
                  )}
                  {isPremium && (
                    <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-xs">
                      <Star className="h-3 w-3 mr-1" />
                      PREMIUM
                    </Badge>
                  )}
                  {isAuthority && (
                    <Badge className="bg-primary/20 text-primary border-primary/30 text-xs">
                      <Shield className="h-3 w-3 mr-1" />
                      {profileUser.authorityType || 'AGENTE'}
                    </Badge>
                  )}
                </div>
              </div>

              {/* Username */}
              {profileUser.username && profileUser.username !== displayName && (
                <p className="text-sm text-muted-foreground mb-3">@{profileUser.username}</p>
              )}

              {/* Points and Level - Detailed Display */}
              <div className="flex flex-wrap items-center gap-3 md:gap-4 mb-3">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 md:h-5 md:w-5 text-amber-500" />
                  <span className="text-xs md:text-sm text-muted-foreground">Pontos:</span>
                  <Badge variant="outline" className="text-xs md:text-sm font-bold">
                    {points.toLocaleString('pt-PT')}
                  </Badge>
                </div>
                <Badge className={`${levelConfig.color} text-xs md:text-sm font-medium`}>
                  <span className="mr-1">{levelConfig.icon}</span>
                  {levelConfig.label}
                </Badge>
                {/* Show next level requirement */}
                {points < 5000 && (
                  <div className="text-xs text-muted-foreground">
                    Próximo nível: {(() => {
                      if (points < 100) return `${100 - points} pontos para Iniciante`;
                      if (points < 200) return `${200 - points} pontos para Intermédio`;
                      if (points < 500) return `${500 - points} pontos para Avançado`;
                      if (points < 1000) return `${1000 - points} pontos para Experiente`;
                      if (points < 2000) return `${2000 - points} pontos para Expert`;
                      if (points < 5000) return `${5000 - points} pontos para Mestre`;
                      return 'Nível máximo alcançado';
                    })()}
                  </div>
                )}
              </div>

              {/* Action Button */}
              {user && profileUser && user.id !== profileUser.id && (
                <Button
                  onClick={() => navigate(`/messages?userId=${profileUser.id}`)}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground text-sm mt-2"
                  size="sm"
                >
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Enviar Mensagem
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards - Mobile Friendly Grid */}
      <div className="grid grid-cols-3 gap-3 md:gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-3 md:p-4 text-center">
            <div className="flex flex-col items-center gap-1">
              <FileText className="h-5 w-5 md:h-6 md:w-6 text-primary mb-1" />
              <div className="text-lg md:text-2xl font-bold text-foreground">{userStats.posts}</div>
              <div className="text-xs text-muted-foreground">Publicações</div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-3 md:p-4 text-center">
            <div className="flex flex-col items-center gap-1">
              <MessageSquare className="h-5 w-5 md:h-6 md:w-6 text-blue-500 mb-1" />
              <div className="text-lg md:text-2xl font-bold text-foreground">{userStats.comments}</div>
              <div className="text-xs text-muted-foreground">Comentários</div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-3 md:p-4 text-center">
            <div className="flex flex-col items-center gap-1">
              <ThumbsUp className="h-5 w-5 md:h-6 md:w-6 text-green-500 mb-1" />
              <div className="text-lg md:text-2xl font-bold text-foreground">{userStats.likesReceived || 0}</div>
              <div className="text-xs text-muted-foreground">Likes Recebidos</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Links Section */}
      {(profileUser.website || profileUser.facebook) && (
        <Card className="bg-card border-border">
          <CardContent className="p-4 md:p-6">
            <h3 className="text-sm md:text-base font-semibold text-foreground mb-3">Links Sociais</h3>
            <div className="flex flex-col sm:flex-row gap-3">
              {profileUser.website && (
                <a 
                  href={profileUser.website} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-muted/50 hover:bg-muted border border-border transition-colors group"
                >
                  <Globe className="h-4 w-4 text-primary group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium text-foreground">Website</span>
                </a>
              )}
              {profileUser.facebook && (
                <a 
                  href={profileUser.facebook} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-muted/50 hover:bg-muted border border-border transition-colors group"
                >
                  <Facebook className="h-4 w-4 text-blue-500 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium text-foreground">Facebook</span>
                </a>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Moderator Districts */}
      {isModerator && profileUser.moderatorDistricts && profileUser.moderatorDistricts.length > 0 && (
        <Card className="bg-card border-border">
          <CardContent className="p-4 md:p-6">
            <h3 className="text-sm md:text-base font-semibold text-foreground mb-3">Distritos Moderados</h3>
            <div className="flex flex-wrap gap-2">
              {profileUser.moderatorDistricts.map((district, index) => (
                <Badge key={index} variant="outline" className="text-xs">
                  <Shield className="h-3 w-3 mr-1" />
                  {district}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Join Date */}
      {profileUser.createdAt && (
        <Card className="bg-card border-border">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>Membro desde {new Date(profileUser.createdAt).toLocaleDateString('pt-PT', { year: 'numeric', month: 'long' })}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Mixed Feed - Posts created, commented, and reacted */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-foreground">Atividade</h3>
        {mixedFeed.length === 0 ? (
          <Card className="bg-card border-border">
            <CardContent className="p-6 text-center text-muted-foreground">
              Nenhuma atividade ainda
            </CardContent>
          </Card>
        ) : (
          mixedFeed.map((post) => (
            <PostCard
              key={post.$id || post.id}
              post={post}
              reactions={reactionsMap[post.$id || post.id]}
              onReact={async (postId, reactionType) => {
                // Handle reaction - would need to implement
                console.log('React to post:', postId, reactionType);
              }}
              onToggleComments={() => {}}
              showComments={false}
              onViewProfile={(email, id) => {
                if (email) {
                  navigate(`/profile?email=${encodeURIComponent(email)}`);
                } else if (id) {
                  navigate(`/profile?userId=${id}`);
                }
              }}
              user={user}
              currentUser={user}
            />
          ))
        )}
      </div>
    </div>
  );
}
