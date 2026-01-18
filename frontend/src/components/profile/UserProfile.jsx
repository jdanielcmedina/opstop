import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { 
  Shield, 
  Award,
  CheckCircle,
  XCircle,
  Loader2,
  Star,
  MessageCircle
} from 'lucide-react';
import api from '@/config/api';
import { useAuth } from '@/hooks/useAuth';

const REPUTATION_LEVELS = {
  novato: { label: 'Novato', color: 'bg-slate-500', min: 0, max: 99 },
  bronze: { label: 'Bronze', color: 'bg-amber-700', min: 100, max: 249 },
  prata: { label: 'Prata', color: 'bg-slate-400', min: 250, max: 499 },
  ouro: { label: 'Ouro', color: 'bg-yellow-500', min: 500, max: 999 },
  platina: { label: 'Platina', color: 'bg-cyan-400', min: 1000, max: 2499 },
  diamante: { label: 'Diamante', color: 'bg-purple-500', min: 2500, max: Infinity }
};

export default function UserProfile({ userEmail, userId }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [profileUser, setProfileUser] = useState(null);
  const [userPosts, setUserPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, [userEmail, userId, user]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      
      let response;
      
      // Check if this is the current user's own profile
      const isOwnProfile = (userId && user?.id && (String(userId) === String(user.id))) || 
                          (userEmail && user?.email && userEmail.toLowerCase() === user.email.toLowerCase());
      
      if (isOwnProfile) {
        // Use /users/me for own profile
        response = await api.get('/users/me');
      } else if (userId) {
        // If userId is provided, use it (preferred method)
        response = await api.get(`/users/${userId}`);
      } else if (userEmail) {
        // Fallback to email lookup
        response = await api.get(`/users/email/${encodeURIComponent(userEmail)}`);
      } else {
        throw new Error('Email ou ID de utilizador é necessário');
      }
      
      if (response.data.success && response.data.user) {
        setProfileUser(response.data.user);

        // Load user posts
        try {
          const postsResponse = await api.get(`/posts?userId=${response.data.user.id}&limit=10`);
          if (postsResponse.data.success) {
            setUserPosts(postsResponse.data.posts || []);
          }
        } catch (postsError) {
          console.error('Error loading user posts:', postsError);
          setUserPosts([]);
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
        <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-400">Utilizador não encontrado</p>
      </div>
    );
  }

  const levelKey = (profileUser.level || 'novato').toLowerCase();
  const reputationLevel = REPUTATION_LEVELS[levelKey] || REPUTATION_LEVELS.novato;
  const reputationScore = profileUser.points || 0;
  const username = profileUser.username || userEmail.split('@')[0];
  const initial = username.charAt(0).toUpperCase();

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-slate-900 border-slate-800">
        <CardContent className="p-6">
          <div className="flex items-start gap-6">
            <Avatar className="h-24 w-24">
              <AvatarImage src={profileUser.avatarUrl} />
              <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-bold">
                {initial}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-2xl font-bold text-white">{username}</h2>
                {profileUser.isAuthorityAgent && (
                  <Badge className="bg-primary/20 text-primary border-primary/30">
                    <Shield className="h-3 w-3 mr-1" />
                    {profileUser.authorityType || 'Agente'}
                  </Badge>
                )}
                {profileUser.subscriptionPlan === 'premium' && (
                  <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">
                    <Star className="h-3 w-3 mr-1" />
                    PREMIUM
                  </Badge>
                )}
              </div>
              
              {user && profileUser && user.id !== profileUser.id && (
                <div className="mb-4">
                  <Button
                    onClick={() => navigate(`/messages?userId=${profileUser.id}`)}
                    className="bg-primary hover:bg-primary/90"
                  >
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Enviar Mensagem
                  </Button>
                </div>
              )}
              
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-500" />
                  <span className="text-sm text-slate-300">
                    {reputationLevel.label}
                  </span>
                  <Badge className={`${reputationLevel.color} text-xs`}>
                    {reputationScore} pts
                  </Badge>
                </div>
                <div className="text-sm text-slate-400">
                  {userPosts.length} publicações
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-slate-900 border-slate-800">
          <TabsTrigger value="overview" className="text-slate-400 data-[state=active]:text-white">
            Visão Geral
          </TabsTrigger>
          <TabsTrigger value="posts" className="text-slate-400 data-[state=active]:text-white">
            Publicações
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <Card className="bg-slate-900 border-slate-800">
            <CardContent className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-slate-800/50 rounded-lg">
                  <div className="text-2xl font-bold text-white mb-1">{reputationScore}</div>
                  <div className="text-xs text-slate-400">Pontos</div>
                </div>
                <div className="text-center p-4 bg-slate-800/50 rounded-lg">
                  <div className="text-2xl font-bold text-white mb-1">{userPosts.length}</div>
                  <div className="text-xs text-slate-400">Publicações</div>
                </div>
                <div className="text-center p-4 bg-slate-800/50 rounded-lg">
                  <div className="text-2xl font-bold text-white mb-1">0</div>
                  <div className="text-xs text-slate-400">Validações</div>
                </div>
                <div className="text-center p-4 bg-slate-800/50 rounded-lg">
                  <div className="text-2xl font-bold text-white mb-1">0</div>
                  <div className="text-xs text-slate-400">Comentários</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="posts" className="mt-4">
          <div className="space-y-4">
            {userPosts.length === 0 ? (
              <Card className="bg-slate-900 border-slate-800">
                <CardContent className="p-6 text-center text-slate-400">
                  Nenhuma publicação ainda
                </CardContent>
              </Card>
            ) : (
              userPosts.map((post) => (
                <Card key={post.id || post.$id} className="bg-slate-900 border-slate-800">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <p className="text-white font-medium mb-1">{post.description?.substring(0, 100)}...</p>
                        <p className="text-xs text-slate-400">{post.address || post.district}</p>
                      </div>
                      <Badge className="text-xs">{post.category}</Badge>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
