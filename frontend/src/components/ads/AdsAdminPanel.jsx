import React, { useEffect, useState } from 'react';
import { Loader2, Megaphone, Plus, Save, Trash2, Eye, MousePointerClick } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { createAd, deactivateAd, fetchAdsMetrics, updateAd } from '@/services/ads';
import { DISTRICTS } from '@/utils/profileOptions';

const emptyForm = {
  title: '',
  description: '',
  imageUrl: '',
  link: '',
  target: 'national',
  district: '',
  placement: 'feed',
  active: true,
};

export default function AdsAdminPanel() {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchAdsMetrics();
      setAds(list);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Erro ao carregar anúncios');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const startEdit = (ad) => {
    setEditingId(ad.id);
    setForm({
      title: ad.title || '',
      description: ad.description || ad.body || '',
      imageUrl: ad.imageUrl || ad.image_url || '',
      link: ad.link || ad.targetUrl || ad.linkUrl || '',
      target: ad.target || ad.type || 'national',
      district: ad.district || '',
      placement: ad.placement || 'feed',
      active: ad.isActive !== false && ad.active !== 0,
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError('Título obrigatório');
      return;
    }
    setBusy('save');
    setError('');
    const payload = {
      title: form.title.trim(),
      description: form.description,
      imageUrl: form.imageUrl,
      link: form.link,
      target: form.target,
      district: form.target === 'district' ? form.district : null,
      placement: form.placement,
      active: form.active,
      isActive: form.active,
    };
    try {
      if (editingId) {
        await updateAd(editingId, payload);
      } else {
        await createAd(payload);
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Erro ao guardar');
    } finally {
      setBusy(null);
    }
  };

  const deactivate = async (id) => {
    setBusy(id);
    try {
      await deactivateAd(id);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao desativar');
    } finally {
      setBusy(null);
    }
  };

  const reactivate = async (id) => {
    setBusy(id);
    try {
      await updateAd(id, { active: true, isActive: true });
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao reativar');
    } finally {
      setBusy(null);
    }
  };

  const totals = ads.reduce(
    (acc, a) => {
      acc.views += Number(a.views || a.impressions || 0);
      acc.clicks += Number(a.clicks || 0);
      return acc;
    },
    { views: 0, clicks: 0 }
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        <Card className="shadow-none border-border/50">
          <CardContent className="py-3 flex items-center gap-2">
            <Eye className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-lg font-bold">{totals.views}</p>
              <p className="text-[11px] text-muted-foreground">Impressões</p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-none border-border/50">
          <CardContent className="py-3 flex items-center gap-2">
            <MousePointerClick className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-lg font-bold">{totals.clicks}</p>
              <p className="text-[11px] text-muted-foreground">Cliques</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-none border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Megaphone className="h-4 w-4" />
            {editingId ? 'Editar anúncio' : 'Novo anúncio'}
          </CardTitle>
          <CardDescription>
            Feed ou sidebar · nacional ou por distrito. Pedidos comerciais: tickets em Suporte (categoria Publicidade).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Título</Label>
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label>URL destino</Label>
                <Input value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} placeholder="https://..." />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>URL da imagem</Label>
              <Input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://... ou /media/..." />
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Posição</Label>
                <select
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={form.placement}
                  onChange={(e) => setForm({ ...form, placement: e.target.value })}
                >
                  <option value="feed">Feed</option>
                  <option value="sidebar">Sidebar</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Alcance</Label>
                <select
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={form.target}
                  onChange={(e) => setForm({ ...form, target: e.target.value })}
                >
                  <option value="national">Nacional</option>
                  <option value="district">Distrito</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Distrito</Label>
                <select
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                  value={form.district}
                  disabled={form.target !== 'district'}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                >
                  <option value="">—</option>
                  {DISTRICTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>
            {editingId && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                Ativo
              </label>
            )}
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex gap-2">
              <Button type="submit" disabled={busy === 'save'}>
                {busy === 'save' ? <Loader2 className="h-4 w-4 animate-spin" /> : editingId ? <Save className="h-4 w-4 mr-1" /> : <Plus className="h-4 w-4 mr-1" />}
                {editingId ? 'Guardar' : 'Criar'}
              </Button>
              {editingId && (
                <Button type="button" variant="outline" onClick={resetForm}>Cancelar</Button>
              )}
              <Button type="button" variant="ghost" onClick={load} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Atualizar lista'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-2">
        {loading && ads.length === 0 && (
          <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        )}
        {!loading && ads.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">Ainda não há anúncios.</p>
        )}
        {ads.map((ad) => {
          const active = ad.isActive !== false && Number(ad.active) !== 0;
          const ctr = Number(ad.views || 0) > 0
            ? ((Number(ad.clicks || 0) / Number(ad.views || 1)) * 100).toFixed(1)
            : '0.0';
          return (
            <Card key={ad.id} className={`shadow-none ${active ? 'border-border/60' : 'border-dashed opacity-70'}`}>
              <CardContent className="py-3 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{ad.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {ad.placement || '—'} · {ad.target || 'national'}
                      {ad.district ? ` · ${ad.district}` : ''} · {active ? 'ativo' : 'inativo'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {ad.views || 0} views · {ad.clicks || 0} cliques · CTR {ctr}%
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => startEdit(ad)}>Editar</Button>
                    {active ? (
                      <Button size="sm" variant="destructive" disabled={busy === ad.id} onClick={() => deactivate(ad.id)}>
                        {busy === ad.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                      </Button>
                    ) : (
                      <Button size="sm" variant="secondary" disabled={busy === ad.id} onClick={() => reactivate(ad.id)}>
                        Reativar
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
