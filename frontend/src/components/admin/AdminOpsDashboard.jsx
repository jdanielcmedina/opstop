import React from 'react';
import {
  AlertTriangle, Ban, Crown, Flag, History, Megaphone, MessageSquare,
  TrendingUp, Users, FileText, ArrowRight, CheckCircle2, LifeBuoy, BarChart3,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PREMIUM_ENABLED } from '@/config/features';

function Metric({ label, value, hint, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left rounded-xl border border-border/50 bg-card p-3 hover:border-primary/40 transition-colors w-full"
    >
      <p className="text-xl font-bold tabular-nums">{value ?? 0}</p>
      <p className="text-[11px] text-muted-foreground font-medium">{label}</p>
      {hint ? <p className="text-[10px] text-muted-foreground/80 mt-0.5">{hint}</p> : null}
    </button>
  );
}

export default function AdminOpsDashboard({ overview, onGoTab, isAdmin }) {
  const o = overview || {};
  const attention = o.attention || [];

  return (
    <div className="space-y-4">
      <Card className="shadow-none border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" /> Centro de operações
          </CardTitle>
          <CardDescription>
            Vista geral para gerir crescimento: filas, conteúdo e publicidade{PREMIUM_ENABLED ? ', planos' : ''}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            <Metric label="Utilizadores" value={o.users} hint={`+${o.newUsersToday || 0} hoje · +${o.newUsers7d || 0} / 7d`} onClick={() => onGoTab(isAdmin ? 'analytics' : 'users')} />
            <Metric label="Ativos 7 dias" value={o.active7d} hint={`${o.newUsers30d || 0} novos / 30d`} onClick={() => onGoTab(isAdmin ? 'analytics' : 'users')} />
            <Metric label="Posts ativos" value={o.posts} hint={`${o.posts24h || 0} nas 24h`} onClick={() => onGoTab('posts')} />
            <Metric label="Comentários" value={o.comments} hint={`${o.comments24h || 0} nas 24h`} onClick={() => onGoTab('comments')} />
            <Metric label="Logins 24h" value={o.logins24h} onClick={() => onGoTab('logs')} />
            <Metric label="Denúncias" value={o.pendingReports} hint="pendentes" onClick={() => onGoTab('reports')} />
            <Metric label="Banidos" value={o.banned} onClick={() => onGoTab('users')} />
            <Metric label="Staff" value={o.staff} onClick={() => onGoTab('users')} />
            {PREMIUM_ENABLED && (
              <Metric label="Pagos (Plus+Prem)" value={o.paidUsers} hint={`${o.pendingPayments || 0} a confirmar`} onClick={() => onGoTab('plans')} />
            )}
            {isAdmin && (
              <>
                <Metric label="Ads ativos" value={o.activeAds} hint={`${o.inactiveAds || 0} inativos`} onClick={() => onGoTab('ads')} />
                <Metric label="Impressões ads" value={o.adViews} onClick={() => onGoTab('ads')} />
                <Metric label="Cliques ads" value={o.adClicks} onClick={() => onGoTab('ads')} />
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-none border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" /> Precisa de atenção
          </CardTitle>
          <CardDescription>Filas e estados que devem ser tratados primeiro.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {attention.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Nada urgente no momento — continua a monitorizar denúncias e logs.
            </div>
          ) : (
            attention.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onGoTab(item.tab)}
                className="w-full flex items-center justify-between gap-3 rounded-lg border border-border/50 px-3 py-2.5 text-left hover:bg-muted/40"
              >
                <div>
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="text-[11px] text-muted-foreground capitalize">prioridade {item.severity}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold tabular-nums">{item.count}</span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </button>
            ))
          )}
        </CardContent>
      </Card>

      <div className="grid sm:grid-cols-2 gap-3">
        <Card className="shadow-none border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Atalhos de gestão</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2">
            {[
              { tab: 'tickets', icon: LifeBuoy, label: 'Tickets suporte' },
              isAdmin && { tab: 'analytics', icon: BarChart3, label: 'Analytics users' },
              isAdmin && { tab: 'users', icon: Users, label: 'Users / ban / roles' },
              isAdmin && PREMIUM_ENABLED && { tab: 'plans', icon: Crown, label: 'Planos & pagamentos' },
              isAdmin && { tab: 'ads', icon: Megaphone, label: 'Publicidade' },
              { tab: 'reports', icon: Flag, label: 'Denúncias' },
              { tab: 'moderation', icon: Ban, label: 'Moderação IA/keywords' },
              { tab: 'posts', icon: FileText, label: 'Posts' },
              { tab: 'comments', icon: MessageSquare, label: 'Comentários' },
              { tab: 'logs', icon: History, label: 'Logins / IP' },
            ].filter(Boolean).map(({ tab, icon: Icon, label }) => (
              <Button key={tab} variant="outline" className="h-auto py-2.5 justify-start gap-2 text-xs" onClick={() => onGoTab(tab)}>
                <Icon className="h-3.5 w-3.5 shrink-0" /> {label}
              </Button>
            ))}
          </CardContent>
        </Card>

        <Card className="shadow-none border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Playbook operacional</CardTitle>
            <CardDescription className="text-xs">Como gerir quando a app cresce</CardDescription>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
            <p>1. Começa sempre pelas <strong className="text-foreground">denúncias</strong> e flags de moderação.</p>
            <p>2. Responde <strong className="text-foreground">tickets</strong> (1.º reply envia email).</p>
            <p>3. Gere <strong className="text-foreground">ads</strong>: criar, medir CTR, desativar campanhas mortas.</p>
            <p>4. Usa pesquisa + filtros (banidos / role) para localizar contas.</p>
            <p>5. Nos logs, cruza IP/dispositivo se houver abuso ou multi-contas.</p>
            {!PREMIUM_ENABLED && (
              <p>Nota: Plus/Premium está desligado durante o BETA.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
