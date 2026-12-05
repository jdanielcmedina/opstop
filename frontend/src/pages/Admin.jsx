import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Shield, Trash2, Users, Flag, FileText, Ban, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import api from '@/config/api';

function isStaff(user) {
  const role = (user?.role || '').toLowerCase();
  return role === 'admin' || role === 'moderator';
}

export default function Admin() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState('reports');
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    if (!isStaff(user)) {
      navigate('/');
      return;
    }
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [repRes, postRes] = await Promise.all([
        api.get('/reports?status=pending&limit=50').catch(() => ({ data: { reports: [] } })),
        api.get('/posts?limit=40').catch(() => ({ data: { posts: [] } })),
      ]);
      setReports(repRes.data.reports || []);
      setPosts(postRes.data.posts || []);
      if ((user?.role || '').toLowerCase() === 'admin') {
        const usersRes = await api.get('/users?limit=50').catch(() => ({ data: { users: [] } }));
        setUsers(usersRes.data.users || []);
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || err.response?.data?.error || err.message || 'Erro ao carregar painel');
    } finally {
      setLoading(false);
    }
  };

  const searchUsers = async () => {
    if ((user?.role || '').toLowerCase() !== 'admin') return;
    setBusyId('search');
    try {
      const res = await api.get(`/users?limit=50&search=${encodeURIComponent(search.trim())}`);
      setUsers(res.data.users || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Erro na pesquisa');
    } finally {
      setBusyId(null);
    }
  };

  const resolveReport = async (id, status) => {
    setBusyId(id);
    try {
      await api.put(`/reports/${id}`, { status });
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao atualizar denúncia');
    } finally {
      setBusyId(null);
    }
  };

  const deletePost = async (postId) => {
    if (!confirm('Apagar esta publicação?')) return;
    setBusyId(postId);
    try {
      await api.delete(`/posts/${postId}`);
      setPosts((prev) => prev.filter((p) => (p.id || p.$id) !== postId));
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao apagar publicação');
    } finally {
      setBusyId(null);
    }
  };

  const setUserRole = async (userId, role) => {
    if ((user?.role || '').toLowerCase() !== 'admin') return;
    setBusyId(userId);
    try {
      await api.patch(`/users/${userId}`, { role });
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao alterar role');
    } finally {
      setBusyId(null);
    }
  };

  const banUser = async (userId, ban) => {
    if ((user?.role || '').toLowerCase() !== 'admin') return;
    setBusyId(userId);
    try {
      await api.patch(`/users/${userId}`, { is_banned: ban ? 1 : 0, ban_reason: ban ? 'Banido pela moderação' : null });
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, is_banned: ban ? 1 : 0 } : u)));
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao banir');
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isStaff(user)) return null;

  const isAdmin = (user.role || '').toLowerCase() === 'admin';

  return (
    <div className="min-h-[100dvh] bg-background pb-16">
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border safe-area-top">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-lg font-bold flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" /> Painel {isAdmin ? 'Admin' : 'Moderação'}
            </h1>
            <p className="text-xs text-muted-foreground">Acesso: {user.role}</p>
          </div>
          <Button variant="outline" size="sm" className="ml-auto" onClick={loadAll} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Atualizar'}
          </Button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 pt-4 space-y-4">
        {error && (
          <div className="text-sm text-destructive border border-destructive/30 rounded-lg p-3">{String(error)}</div>
        )}

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className={`grid w-full ${isAdmin ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <TabsTrigger value="reports"><Flag className="h-3.5 w-3.5 mr-1" />Denúncias</TabsTrigger>
            <TabsTrigger value="posts"><FileText className="h-3.5 w-3.5 mr-1" />Publicações</TabsTrigger>
            {isAdmin && <TabsTrigger value="users"><Users className="h-3.5 w-3.5 mr-1" />Utilizadores</TabsTrigger>}
          </TabsList>

          <TabsContent value="reports" className="space-y-3 mt-4">
            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
            ) : reports.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Sem denúncias pendentes.</p>
            ) : (
              reports.map((r) => (
                <Card key={r.id} className="shadow-none border-border/60">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">
                      {r.targetType || r.target_type} · {r.reason}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Por {r.reporterUsername || r.reporterName || 'anónimo'} · {r.createdAt || r.created_at}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground">{r.targetPreview || r.description || '—'}</p>
                    <div className="flex gap-2">
                      <Button size="sm" disabled={busyId === r.id} onClick={() => resolveReport(r.id, 'resolved')}>
                        <CheckCircle2 className="h-4 w-4 mr-1" /> Resolver
                      </Button>
                      <Button size="sm" variant="outline" disabled={busyId === r.id} onClick={() => resolveReport(r.id, 'dismissed')}>
                        <XCircle className="h-4 w-4 mr-1" /> Dispensar
                      </Button>
                      {(r.targetType || r.target_type) === 'post' && (
                        <Button size="sm" variant="destructive" disabled={busyId === (r.targetId || r.target_id)} onClick={() => deletePost(r.targetId || r.target_id)}>
                          <Trash2 className="h-4 w-4 mr-1" /> Apagar alvo
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="posts" className="space-y-3 mt-4">
            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin" /></div>
            ) : posts.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Sem publicações.</p>
            ) : (
              posts.map((p) => {
                const id = p.id || p.$id;
                return (
                  <Card key={id} className="shadow-none border-border/60">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">{p.category} · {p.district || '—'}</CardTitle>
                      <CardDescription className="text-xs">{p.createdAt || p.$createdAt}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <p className="text-sm line-clamp-3">{p.description}</p>
                      <Button size="sm" variant="destructive" disabled={busyId === id} onClick={() => deletePost(id)}>
                        {busyId === id ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Trash2 className="h-4 w-4 mr-1" /> Apagar</>}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </TabsContent>

          {isAdmin && (
            <TabsContent value="users" className="space-y-3 mt-4">
              <div className="flex gap-2">
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Pesquisar username / email (só admin)"
                  onKeyDown={(e) => e.key === 'Enter' && searchUsers()}
                />
                <Button onClick={searchUsers} disabled={busyId === 'search'}>
                  {busyId === 'search' ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Pesquisar'}
                </Button>
              </div>
              {users.map((u) => (
                <Card key={u.id} className="shadow-none border-border/60">
                  <CardContent className="py-4 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{u.username || u.name || u.id}</p>
                      <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                      <p className="text-xs mt-1">
                        role: <strong>{u.role}</strong>
                        {u.is_banned ? ' · BANIDO' : ''}
                        {u.subscription_status ? ` · ${u.subscription_status}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" disabled={busyId === u.id} onClick={() => setUserRole(u.id, 'user')}>user</Button>
                      <Button size="sm" variant="outline" disabled={busyId === u.id} onClick={() => setUserRole(u.id, 'moderator')}>mod</Button>
                      <Button size="sm" variant="outline" disabled={busyId === u.id} onClick={() => setUserRole(u.id, 'admin')}>admin</Button>
                      <Button size="sm" variant="destructive" disabled={busyId === u.id} onClick={() => banUser(u.id, !u.is_banned)}>
                        <Ban className="h-4 w-4 mr-1" /> {u.is_banned ? 'Desbanir' : 'Banir'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          )}
        </Tabs>
      </div>
    </div>
  );
}
