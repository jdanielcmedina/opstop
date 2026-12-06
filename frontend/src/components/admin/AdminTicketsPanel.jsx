import React, { useEffect, useState } from 'react';
import { Loader2, LifeBuoy, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getTicket, listTickets, replyTicket, updateTicketStatus, ticketStats } from '@/services/tickets';

const statusLabel = { open: 'Aberto', answered: 'Respondido', closed: 'Fechado' };

export default function AdminTicketsPanel() {
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState(null);
  const [active, setActive] = useState(null);
  const [filter, setFilter] = useState('open');
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [emailNote, setEmailNote] = useState('');

  const load = async (status = filter) => {
    setLoading(true);
    setError('');
    try {
      const [list, st] = await Promise.all([
        listTickets({ status: status === 'all' ? undefined : status, limit: 80 }),
        ticketStats().catch(() => null),
      ]);
      setTickets(list);
      setStats(st);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Erro ao carregar tickets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const open = async (id) => {
    setBusy(true);
    setEmailNote('');
    try {
      const detail = await getTicket(id);
      setActive(detail);
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao abrir');
    } finally {
      setBusy(false);
    }
  };

  const send = async (e) => {
    e.preventDefault();
    if (!active || !reply.trim()) return;
    setBusy(true);
    setEmailNote('');
    try {
      const res = await replyTicket(active.id, reply.trim());
      setActive(res.ticket);
      setReply('');
      if (res.emailSent) {
        setEmailNote('Email de notificação enviado ao utilizador (única vez neste ticket).');
      } else if (!res.ticket?.firstReplyEmailed) {
        setEmailNote('Resposta guardada. Email não enviado (já notificado ou email em falta).');
      } else {
        setEmailNote('Resposta guardada (utilizador já tinha sido notificado por email).');
      }
      await load(filter);
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao responder');
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (status) => {
    if (!active) return;
    setBusy(true);
    try {
      const ticket = await updateTicketStatus(active.id, status);
      setActive(ticket);
      await load(filter);
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao atualizar estado');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <Card className="shadow-none border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <LifeBuoy className="h-4 w-4" /> Tickets de suporte
          </CardTitle>
          <CardDescription>
            Canal interno. A 1.ª resposta da equipa dispara um email único ao utilizador.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-muted px-2.5 py-1">Abertos: {stats?.open ?? '—'}</span>
          <span className="rounded-full bg-muted px-2.5 py-1">Respondidos: {stats?.answered ?? '—'}</span>
          <span className="rounded-full bg-muted px-2.5 py-1">Fechados: {stats?.closed ?? '—'}</span>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-1.5">
        {[
          ['open', 'Abertos'],
          ['answered', 'Respondidos'],
          ['closed', 'Fechados'],
          ['all', 'Todos'],
        ].map(([id, label]) => (
          <Button
            key={id}
            size="sm"
            variant={filter === id ? 'default' : 'outline'}
            className="h-8 text-xs"
            onClick={() => { setFilter(id); load(id); }}
          >
            {label}
          </Button>
        ))}
        <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => load(filter)} disabled={loading}>
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Atualizar'}
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {emailNote && <p className="text-sm text-emerald-600 dark:text-emerald-400">{emailNote}</p>}

      {active ? (
        <Card className="shadow-none border-primary/30">
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="text-base">{active.subject}</CardTitle>
                <CardDescription>
                  {active.user?.email || active.userId} · {active.category} · {statusLabel[active.status]}
                  {active.firstReplyEmailed ? ' · email já enviado' : ' · email ainda não enviado'}
                </CardDescription>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setActive(null)}>Lista</Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2 max-h-[40vh] overflow-y-auto">
              {(active.messages || []).map((m) => (
                <div
                  key={m.id}
                  className={`rounded-lg p-3 text-sm ${m.isStaff ? 'bg-primary/10 border border-primary/20' : 'bg-muted/40 border border-border/40'}`}
                >
                  <p className="text-[11px] text-muted-foreground mb-1">
                    {m.isStaff ? 'Staff' : (m.author?.username || 'User')} · {m.createdAt}
                  </p>
                  <p className="whitespace-pre-wrap">{m.body}</p>
                </div>
              ))}
            </div>
            <form onSubmit={send} className="flex gap-2">
              <Input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Resposta da OPSTOP…" />
              <Button type="submit" disabled={busy || !reply.trim()}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </form>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setStatus('open')} disabled={busy}>Reabrir</Button>
              <Button size="sm" variant="secondary" onClick={() => setStatus('answered')} disabled={busy}>Marcar respondido</Button>
              <Button size="sm" variant="destructive" onClick={() => setStatus('closed')} disabled={busy}>Fechar</Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {loading && <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>}
          {!loading && tickets.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">Sem tickets neste filtro.</p>
          )}
          {tickets.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => open(t.id)}
              className="w-full text-left rounded-xl border border-border/60 p-3 hover:border-primary/40"
            >
              <div className="flex justify-between gap-2">
                <p className="text-sm font-medium truncate">{t.subject}</p>
                <span className="text-[11px] text-muted-foreground">{statusLabel[t.status]}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1 truncate">
                {t.user?.email || t.userId} · {t.category} · {t.updatedAt}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
