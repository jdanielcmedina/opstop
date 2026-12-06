import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Loader2, Shield, Trash2, Users, Flag, FileText, Ban, CheckCircle2, XCircle,
  History, AlertTriangle, Pencil, Save, X, Megaphone,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/hooks/useAuth';
import api, { API_BASE_URL } from '@/config/api';
import { AGE_BRACKETS, DISTRICTS, GENDERS, VEHICLE_TYPES } from '@/utils/profileOptions';
import AdsAdminPanel from '@/components/ads/AdsAdminPanel';

function isStaff(user) {
  const role = (user?.role || '').toLowerCase();
  return role === 'admin' || role === 'moderator';
}

function avatarSrc(url) {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  return `${API_BASE_URL}${url.startsWith('/') ? url : `/${url}`}`;
}

const emptyEdit = {
  username: '', name: '', role: 'user', gender: 'prefer_not_to_say', age_bracket: '',
  vehicle_type: '', residence_district: '', city: '', concelho: '', subscription_status: 'free',
};

export default function Admin() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState('users');
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [flags, setFlags] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [overview, setOverview] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [detail, setDetail] = useState(null);
  const [edit, setEdit] = useState(emptyEdit);
  const [editing, setEditing] = useState(false);

  const isAdmin = (user?.role || '').toLowerCase() === 'admin';

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate('/login'); return; }
    if (!isStaff(user)) { navigate('/'); return; }
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading]);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [repRes, postRes, ovRes, logRes, flagRes] = await Promise.all([
        api.get('/reports?status=pending&limit=50').catch(() => ({ data: { reports: [] } })),
        api.get('/posts?limit=40').catch(() => ({ data: { posts: [] } })),
        api.get('/admin/overview').catch(() => ({ data: { overview: null } })),
        api.get('/admin/logs?type=login&limit=40').catch(() => ({ data: { logs: [] } })),
        api.get('/admin/moderation/flags').catch(() => ({ data: { flagged: [], conflicts: [] } })),
      ]);
      setReports(repRes.data.reports || []);
      setPosts(postRes.data.posts || []);
      setOverview(ovRes.data.overview || null);
      setLogs(logRes.data.logs || []);
      setFlags(flagRes.data.flagged || []);
      setConflicts(flagRes.data.conflicts || []);
      if (isAdmin) {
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
    if (!isAdmin) return;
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

  const openUser = async (userId) => {
    setBusyId(userId);
    setEditing(false);
    try {
      const res = await api.get(`/admin/users/${userId}`);
      setSelectedUser(userId);
      setDetail(res.data);
      const u = res.data.user || {};
      setEdit({
        username: u.username || '',
        name: u.name || '',
        role: u.role || 'user',
        gender: u.gender || 'prefer_not_to_say',
        age_bracket: u.age_bracket || '',
        vehicle_type: u.vehicle_type || '',
        residence_district: u.residence_district || '',
        city: u.city || '',
        concelho: u.concelho || '',
        subscription_status: u.subscription_status || 'free',
      });
      setTab('users');
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao abrir utilizador');
    } finally {
      setBusyId(null);
    }
  };

  const saveUser = async () => {
    if (!selectedUser || !isAdmin) return;
    setBusyId('save');
    try {
      await api.patch(`/users/${selectedUser}`, edit);
      await openUser(selectedUser);
      setEditing(false);
      await searchUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao guardar');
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
      setFlags((prev) => prev.filter((f) => !(f.type === 'post' && f.id === postId)));
      if (detail) {
        setDetail((d) => ({ ...d, posts: (d.posts || []).filter((p) => p.id !== postId) }));
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao apagar publicação');
    } finally {
      setBusyId(null);
    }
  };

  const banUser = async (userId, ban) => {
    if (!isAdmin) return;
    setBusyId(userId);
    try {
      await api.patch(`/users/${userId}`, { is_banned: ban ? 1 : 0, ban_reason: ban ? 'Banido pela moderação' : null });
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, is_banned: ban ? 1 : 0 } : u)));
      if (detail?.user?.id === userId) {
        setDetail((d) => ({ ...d, user: { ...d.user, is_banned: ban ? 1 : 0 } }));
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao banir');
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || !user) {
    return <div className="min-h-[100dvh] flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }
  if (!isStaff(user)) return null;

  return (
    <div className="min-h-[100dvh] bg-background pb-16">
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border safe-area-top">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/')}><ArrowLeft className="h-5 w-5" /></Button>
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
        {overview && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-center">
            {[
              ['Users', overview.users],
              ['Posts', overview.posts],
              ['Comentários', overview.comments],
              ['Denúncias', overview.pendingReports],
              ['Logins 24h', overview.logins24h],
            ].map(([label, val]) => (
              <Card key={label} className="shadow-none border-border/50">
                <CardContent className="py-3">
                  <p className="text-lg font-bold">{val ?? 0}</p>
                  <p className="text-[11px] text-muted-foreground">{label}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {error && <div className="text-sm text-destructive border border-destructive/30 rounded-lg p-3">{String(error)}</div>}

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className={`grid w-full ${isAdmin ? 'grid-cols-6' : 'grid-cols-4'} h-auto`}>
            {isAdmin && <TabsTrigger value="users" className="text-xs"><Users className="h-3.5 w-3.5 mr-1" />Users</TabsTrigger>}
            {isAdmin && <TabsTrigger value="ads" className="text-xs"><Megaphone className="h-3.5 w-3.5 mr-1" />Ads</TabsTrigger>}
            <TabsTrigger value="moderation" className="text-xs"><AlertTriangle className="h-3.5 w-3.5 mr-1" />Moderação</TabsTrigger>
            <TabsTrigger value="reports" className="text-xs"><Flag className="h-3.5 w-3.5 mr-1" />Denúncias</TabsTrigger>
            <TabsTrigger value="posts" className="text-xs"><FileText className="h-3.5 w-3.5 mr-1" />Posts</TabsTrigger>
            <TabsTrigger value="logs" className="text-xs"><History className="h-3.5 w-3.5 mr-1" />Logs</TabsTrigger>
          </TabsList>

          {isAdmin && (
            <TabsContent value="ads" className="mt-4">
              <AdsAdminPanel />
            </TabsContent>
          )}

          {isAdmin && (
            <TabsContent value="users" className="space-y-3 mt-4">
              <div className="flex gap-2">
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Pesquisar username / email" onKeyDown={(e) => e.key === 'Enter' && searchUsers()} />
                <Button onClick={searchUsers} disabled={busyId === 'search'}>{busyId === 'search' ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Pesquisar'}</Button>
              </div>

              {detail && selectedUser && (
                <Card className="shadow-none border-primary/40">
                  <CardHeader className="pb-2">
                    <div className="flex items-start gap-3">
                      <Avatar className="h-14 w-14">
                        <AvatarImage src={avatarSrc(detail.user?.avatarUrl)} />
                        <AvatarFallback>{(detail.user?.username || '?').charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-base">{detail.user?.username}</CardTitle>
                        <CardDescription className="text-xs break-all">
                          {detail.user?.email} · última visita: {detail.user?.lastVisitLabel || '—'}
                          {detail.user?.last_login_ip ? ` · IP ${detail.user.last_login_ip}` : ''}
                        </CardDescription>
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => { setDetail(null); setSelectedUser(null); }}><X className="h-4 w-4" /></Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => setEditing((v) => !v)}>
                        <Pencil className="h-4 w-4 mr-1" /> {editing ? 'Cancelar edição' : 'Editar'}
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => banUser(selectedUser, !detail.user?.is_banned)}>
                        <Ban className="h-4 w-4 mr-1" /> {detail.user?.is_banned ? 'Desbanir' : 'Banir'}
                      </Button>
                    </div>

                    {editing ? (
                      <div className="grid sm:grid-cols-2 gap-3">
                        {[
                          ['username', 'Username'],
                          ['name', 'Nome'],
                          ['city', 'Cidade'],
                          ['concelho', 'Concelho'],
                        ].map(([k, label]) => (
                          <div key={k} className="space-y-1">
                            <Label className="text-xs">{label}</Label>
                            <Input value={edit[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} />
                          </div>
                        ))}
                        <div className="space-y-1">
                          <Label className="text-xs">Distrito</Label>
                          <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={edit.residence_district} onChange={(e) => setEdit({ ...edit, residence_district: e.target.value })}>
                            <option value="">—</option>
                            {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Sexo</Label>
                          <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={edit.gender} onChange={(e) => setEdit({ ...edit, gender: e.target.value })}>
                            {GENDERS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Faixa etária</Label>
                          <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={edit.age_bracket} onChange={(e) => setEdit({ ...edit, age_bracket: e.target.value })}>
                            <option value="">—</option>
                            {AGE_BRACKETS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Veículo</Label>
                          <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={edit.vehicle_type} onChange={(e) => setEdit({ ...edit, vehicle_type: e.target.value })}>
                            <option value="">—</option>
                            {VEHICLE_TYPES.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Role</Label>
                          <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })}>
                            <option value="user">user</option>
                            <option value="moderator">moderator</option>
                            <option value="admin">admin</option>
                          </select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Subscrição</Label>
                          <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={edit.subscription_status} onChange={(e) => setEdit({ ...edit, subscription_status: e.target.value })}>
                            <option value="free">free</option>
                            <option value="plus">plus</option>
                            <option value="premium">premium</option>
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <Button onClick={saveUser} disabled={busyId === 'save'}>
                            {busyId === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Save className="h-4 w-4 mr-1" /> Guardar</>}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-2 text-xs text-muted-foreground">
                        <p>Sexo: <span className="text-foreground">{detail.user?.gender || '—'}</span></p>
                        <p>Idade: <span className="text-foreground">{detail.user?.age_bracket || '—'}</span></p>
                        <p>Veículo: <span className="text-foreground">{detail.user?.vehicle_type || '—'}</span></p>
                        <p>Distrito: <span className="text-foreground">{detail.user?.residence_district || '—'}</span></p>
                        <p>Cidade: <span className="text-foreground">{detail.user?.city || '—'}</span></p>
                        <p>Plano: <span className="text-foreground">{detail.user?.subscription_status || '—'}</span></p>
                      </div>
                    )}

                    <div>
                      <p className="text-sm font-semibold mb-2">Publicações ({detail.stats?.posts ?? 0})</p>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {(detail.posts || []).length === 0 && <p className="text-xs text-muted-foreground">Sem posts</p>}
                        {(detail.posts || []).map((p) => (
                          <div key={p.id} className="text-xs border border-border/50 rounded-lg p-2 flex gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="font-medium">{p.category} · {p.createdAt}</p>
                              <p className="text-muted-foreground line-clamp-2">{p.description}</p>
                            </div>
                            <Button size="sm" variant="destructive" onClick={() => deletePost(p.id)}><Trash2 className="h-3 w-3" /></Button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-sm font-semibold mb-2">Comentários ({detail.stats?.comments ?? 0})</p>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {(detail.comments || []).length === 0 && <p className="text-xs text-muted-foreground">Sem comentários</p>}
                        {(detail.comments || []).map((c) => (
                          <div key={c.id} className="text-xs border border-border/50 rounded-lg p-2">
                            <p className="text-muted-foreground">{c.createdAt}</p>
                            <p>{c.content}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-sm font-semibold mb-2">Últimos logins</p>
                      <div className="space-y-1 max-h-40 overflow-y-auto text-xs">
                        {(detail.logins || []).length === 0 && <p className="text-muted-foreground">Sem registos ainda</p>}
                        {(detail.logins || []).map((l) => (
                          <div key={l.id} className="flex justify-between gap-2 border-b border-border/40 py-1">
                            <span>{l.createdAt}</span>
                            <span className="text-muted-foreground">{l.ip || '—'}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {users.map((u) => (
                <Card key={u.id} className="shadow-none border-border/60 cursor-pointer hover:border-primary/40" onClick={() => openUser(u.id)}>
                  <CardContent className="py-3 flex items-center gap-3">
                    <Avatar className="h-11 w-11">
                      <AvatarImage src={avatarSrc(u.avatarUrl)} />
                      <AvatarFallback>{(u.username || '?').charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">{u.username || u.name || u.id}</p>
                      <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                      <p className="text-[11px] mt-0.5">
                        {u.role} · visita: {u.lastVisitLabel || 'nunca'}
                        {u.last_login_ip ? ` · ${u.last_login_ip}` : ''}
                        {u.is_banned ? ' · BANIDO' : ''}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          )}

          <TabsContent value="moderation" className="space-y-3 mt-4">
            <Card className="shadow-none border-border/60">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Palavras / conteúdo ofensivo</CardTitle>
                <CardDescription>Scan automático de posts e comentários recentes</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {flags.length === 0 && <p className="text-sm text-muted-foreground">Nada detetado nas amostras recentes.</p>}
                {flags.map((f) => (
                  <div key={`${f.type}-${f.id}`} className="border border-border/50 rounded-lg p-3 text-sm space-y-1">
                    <p className="font-medium">{f.type} · keyword “{f.keyword}” · {f.severity}</p>
                    <p className="text-muted-foreground text-xs">{f.preview}</p>
                    <div className="flex gap-2 pt-1">
                      {f.userId && <Button size="sm" variant="outline" onClick={() => openUser(f.userId)}>Ver user</Button>}
                      {f.type === 'post' && (
                        <Button size="sm" variant="destructive" onClick={() => deletePost(f.id)}>Apagar</Button>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="shadow-none border-border/60">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Possíveis conflitos entre membros</CardTitle>
                <CardDescription>Pares com denúncias cruzadas / repetidas</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {conflicts.length === 0 && <p className="text-sm text-muted-foreground">Sem conflitos detetados.</p>}
                {conflicts.map((c) => (
                  <div key={`${c.userA}-${c.userB}`} className="border border-border/50 rounded-lg p-3 text-sm flex flex-wrap gap-2 items-center justify-between">
                    <p>{c.reportCount} denúncias · último motivo: {c.lastReason || '—'}</p>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => openUser(c.userA)}>User A</Button>
                      <Button size="sm" variant="outline" onClick={() => openUser(c.userB)}>User B</Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reports" className="space-y-3 mt-4">
            {reports.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">Sem denúncias pendentes.</p>
            ) : reports.map((r) => (
              <Card key={r.id} className="shadow-none border-border/60">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">{r.targetType || r.target_type} · {r.reason}</CardTitle>
                  <CardDescription className="text-xs">Por {r.reporterUsername || r.reporterName || 'anónimo'} · {r.createdAt || r.created_at}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">{r.targetPreview || r.description || '—'}</p>
                  <div className="flex gap-2 flex-wrap">
                    <Button size="sm" disabled={busyId === r.id} onClick={() => resolveReport(r.id, 'resolved')}><CheckCircle2 className="h-4 w-4 mr-1" /> Resolver</Button>
                    <Button size="sm" variant="outline" disabled={busyId === r.id} onClick={() => resolveReport(r.id, 'dismissed')}><XCircle className="h-4 w-4 mr-1" /> Dispensar</Button>
                    {(r.targetType || r.target_type) === 'post' && (
                      <Button size="sm" variant="destructive" onClick={() => deletePost(r.targetId || r.target_id)}><Trash2 className="h-4 w-4 mr-1" /> Apagar alvo</Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="posts" className="space-y-3 mt-4">
            {posts.map((p) => {
              const id = p.id || p.$id;
              return (
                <Card key={id} className="shadow-none border-border/60">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">{p.category} · {p.district || '—'}</CardTitle>
                    <CardDescription className="text-xs">{p.createdAt || p.$createdAt}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <p className="text-sm line-clamp-3">{p.description}</p>
                    <div className="flex gap-2">
                      <Button size="sm" variant="destructive" disabled={busyId === id} onClick={() => deletePost(id)}>
                        {busyId === id ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Trash2 className="h-4 w-4 mr-1" /> Apagar</>}
                      </Button>
                      {p.userId && <Button size="sm" variant="outline" onClick={() => openUser(p.userId)}>Autor</Button>}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </TabsContent>

          <TabsContent value="logs" className="space-y-3 mt-4">
            <Card className="shadow-none border-border/60">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Logins recentes</CardTitle>
                <CardDescription>IP, dispositivo e momento</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {logs.length === 0 && <p className="text-sm text-muted-foreground">Sem logs ainda (passam a registar-se nos próximos logins).</p>}
                {logs.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    className="w-full text-left border border-border/50 rounded-lg p-3 hover:bg-muted/40"
                    onClick={() => l.userId && openUser(l.userId)}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={avatarSrc(l.avatarUrl)} />
                        <AvatarFallback>{(l.username || '?').charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0 text-sm">
                        <p className="font-medium truncate">{l.username || l.userId}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {l.createdAt} · IP {l.ip || '—'}
                          {l.email ? ` · ${l.email}` : ''}
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate">{l.userAgent || ''}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
