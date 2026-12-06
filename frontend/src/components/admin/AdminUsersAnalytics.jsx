import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, BarChart3, CalendarPlus, Loader2, MapPin, RefreshCw, Users, Clock,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import api, { API_BASE_URL } from '@/config/api';
import { PREMIUM_ENABLED } from '@/config/features';

function avatarSrc(url) {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  return `${API_BASE_URL}${url.startsWith('/') ? url : `/${url}`}`;
}

function Metric({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-border/50 bg-card p-3">
      <p className="text-xl font-bold tabular-nums">{value ?? 0}</p>
      <p className="text-[11px] text-muted-foreground font-medium">{label}</p>
      {hint ? <p className="text-[10px] text-muted-foreground/80 mt-0.5">{hint}</p> : null}
    </div>
  );
}

function MiniBars({ series, field, colorClass = 'bg-primary' }) {
  const max = Math.max(1, ...series.map((d) => Number(d[field] || 0)));
  return (
    <div className="flex items-end gap-1 h-24">
      {series.map((d) => {
        const v = Number(d[field] || 0);
        const h = Math.max(v > 0 ? 8 : 2, Math.round((v / max) * 88));
        return (
          <div key={`${field}-${d.date}`} className="flex-1 min-w-0 flex flex-col items-center gap-1">
            <div className="w-full flex items-end justify-center h-[88px]" title={`${d.label}: ${v}`}>
              <div className={`w-full max-w-[14px] rounded-t ${colorClass}`} style={{ height: `${h}px`, opacity: v ? 1 : 0.25 }} />
            </div>
            <span className="text-[9px] text-muted-foreground tabular-nums truncate w-full text-center">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

function RankBars({ rows, labelKey, valueKey = 'total' }) {
  const max = Math.max(1, ...rows.map((r) => Number(r[valueKey] || 0)));
  return (
    <div className="space-y-2">
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4">Sem dados.</p>
      ) : rows.map((r) => {
        const v = Number(r[valueKey] || 0);
        const pct = Math.round((v / max) * 100);
        return (
          <div key={`${r[labelKey]}-${v}`} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium truncate">{r[labelKey]}</span>
              <span className="tabular-nums text-muted-foreground shrink-0">
                {v}
                {r.new7d != null ? ` · +${r.new7d}/7d` : ''}
                {r.active7d != null ? ` · ${r.active7d} ativos` : ''}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function UserRow({ u, onOpen, showAccess }) {
  return (
    <button
      type="button"
      onClick={() => onOpen?.(u.id)}
      className="w-full flex items-center gap-3 rounded-lg border border-border/50 px-3 py-2.5 text-left hover:bg-muted/40"
    >
      <Avatar className="h-9 w-9 shrink-0">
        <AvatarImage src={avatarSrc(u.avatarUrl)} />
        <AvatarFallback>{(u.username || u.email || '?').slice(0, 2).toUpperCase()}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium truncate">{u.username || u.name || u.email}</p>
        <p className="text-[11px] text-muted-foreground truncate">
          {u.email}
          {u.district ? ` · ${u.district}` : ''}
          {u.plan ? ` · ${u.plan}` : ''}
          {u.isBanned ? ' · banido' : ''}
        </p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-xs font-medium tabular-nums">{showAccess ? u.lastVisitLabel : (u.createdAt || '').slice(0, 10)}</p>
        <p className="text-[10px] text-muted-foreground">
          {showAccess ? 'último acesso' : 'registo'}
        </p>
      </div>
    </button>
  );
}

export default function AdminUsersAnalytics({ onOpenUser }) {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async (d = days) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/admin/analytics?days=${d}&recent=40`);
      setData(res.data || null);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Erro ao carregar analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(days);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days]);

  const totals = data?.totals || {};
  const series = data?.series || [];
  const chartSeries = useMemo(() => {
    // Compact last 14 points on small screens by showing all but denser labels already short
    return series;
  }, [series]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <div>
          <h2 className="text-base font-semibold flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" /> Analytics de utilizadores
          </h2>
          <p className="text-xs text-muted-foreground">Novos registos, acessos e distribuição por distrito.</p>
        </div>
        <div className="flex items-center gap-2">
          {[14, 30, 60].map((d) => (
            <Button key={d} size="sm" variant={days === d ? 'default' : 'outline'} className="h-8 text-xs" onClick={() => setDays(d)}>
              {d}d
            </Button>
          ))}
          <Button size="sm" variant="outline" className="h-8" onClick={() => load(days)} disabled={loading}>
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          </Button>
        </div>
      </div>

      {error && <div className="text-sm text-destructive border border-destructive/30 rounded-lg p-3">{error}</div>}

      {loading && !data ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            <Metric label="Total users" value={totals.users} />
            <Metric label="Novos hoje" value={totals.newToday} hint={`+${totals.new7d || 0} / 7d · +${totals.new30d || 0} / 30d`} />
            <Metric label="Ativos hoje" value={totals.activeToday} hint={`${totals.active7d || 0} nos últimos 7 dias`} />
            <Metric label="Logins 24h" value={totals.logins24h} hint={`${totals.neverSeen || 0} sem acesso registado`} />
            <Metric label="Com distrito" value={totals.withDistrict} hint="perfil com residence_district" />
          </div>

          <div className="grid lg:grid-cols-3 gap-3">
            <Card className="shadow-none border-border/60 lg:col-span-1">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <CalendarPlus className="h-4 w-4" /> Novos por dia
                </CardTitle>
                <CardDescription className="text-xs">Registos nos últimos {days} dias</CardDescription>
              </CardHeader>
              <CardContent>
                <MiniBars series={chartSeries} field="signups" colorClass="bg-emerald-500" />
              </CardContent>
            </Card>
            <Card className="shadow-none border-border/60 lg:col-span-1">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Activity className="h-4 w-4" /> Logins por dia
                </CardTitle>
                <CardDescription className="text-xs">Eventos em login_logs</CardDescription>
              </CardHeader>
              <CardContent>
                <MiniBars series={chartSeries} field="logins" colorClass="bg-sky-500" />
              </CardContent>
            </Card>
            <Card className="shadow-none border-border/60 lg:col-span-1">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Users className="h-4 w-4" /> Users ativos / dia
                </CardTitle>
                <CardDescription className="text-xs">Com last_seen / last_login nesse dia</CardDescription>
              </CardHeader>
              <CardContent>
                <MiniBars series={chartSeries} field="activeUsers" colorClass="bg-primary" />
              </CardContent>
            </Card>
          </div>

          <div className="grid lg:grid-cols-2 gap-3">
            <Card className="shadow-none border-border/60">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <MapPin className="h-4 w-4" /> Por distrito
                </CardTitle>
                <CardDescription className="text-xs">Distrito de residência no perfil</CardDescription>
              </CardHeader>
              <CardContent>
                <RankBars rows={data?.byDistrict || []} labelKey="district" />
              </CardContent>
            </Card>
            <div className="space-y-3">
              {PREMIUM_ENABLED && (
                <Card className="shadow-none border-border/60">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Por plano</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <RankBars rows={(data?.byPlan || []).map((p) => ({ ...p, label: p.plan }))} labelKey="label" />
                  </CardContent>
                </Card>
              )}
              <Card className="shadow-none border-border/60">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Por veículo</CardTitle>
                </CardHeader>
                <CardContent>
                  <RankBars rows={(data?.byVehicle || []).map((p) => ({ ...p, label: p.vehicle }))} labelKey="label" />
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-3">
            <Card className="shadow-none border-border/60">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <CalendarPlus className="h-4 w-4" /> Últimos registos
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[420px] overflow-y-auto">
                {(data?.recentSignups || []).map((u) => (
                  <UserRow key={u.id} u={u} onOpen={onOpenUser} showAccess={false} />
                ))}
              </CardContent>
            </Card>
            <Card className="shadow-none border-border/60">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Clock className="h-4 w-4" /> Último acesso
                </CardTitle>
                <CardDescription className="text-xs">Ordenado por last_seen / last_login</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 max-h-[420px] overflow-y-auto">
                {(data?.lastAccess || []).length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4">Ainda sem acessos registados. Os próximos logins/API calls atualizam last_seen.</p>
                ) : (data?.lastAccess || []).map((u) => (
                  <UserRow key={u.id} u={u} onOpen={onOpenUser} showAccess />
                ))}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
