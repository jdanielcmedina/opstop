import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft, Loader2, LifeBuoy, Megaphone, Crown, MessageSquare, Send, X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import LoginModal from '@/components/common/LoginModal';
import SiteFooter from '@/components/common/SiteFooter';
import { createTicket, getTicket, listTickets, replyTicket, updateTicketStatus } from '@/services/tickets';

import { PREMIUM_ENABLED } from '@/config/features';

const CATEGORIES = [
  { id: 'support', label: 'Suporte', icon: LifeBuoy, hint: 'Conta, app, bugs, RGPD' },
  PREMIUM_ENABLED && { id: 'premium', label: 'Premium / Plus', icon: Crown, hint: 'Quero subscrever o opstop.org' },
  { id: 'ads', label: 'Publicidade', icon: Megaphone, hint: 'Campanhas e parcerias' },
  { id: 'other', label: 'Outro', icon: MessageSquare, hint: 'Outros assuntos' },
].filter(Boolean);

const statusLabel = {
  open: 'Aberto',
  answered: 'Respondido',
  closed: 'Fechado',
};

export default function Support() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { user, checkAuth, loading: authLoading } = useAuth();
  const [showLogin, setShowLogin] = useState(false);
  const [tickets, setTickets] = useState([]);
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [category, setCategory] = useState(() => {
    const raw = params.get('category') || 'support';
    if (!PREMIUM_ENABLED && raw === 'premium') return 'support';
    return raw;
  });
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState('');
  const [composing, setComposing] = useState(params.get('new') === '1' || !!params.get('category'));

  const ticketId = params.get('ticket');

  const load = async () => {
    if (!user) {
      setTickets([]);
      setActive(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const list = await listTickets({ limit: 40 });
      setTickets(list);
      const focusId = ticketId || active?.id;
      if (focusId) {
        const detail = await getTicket(focusId);
        setActive(detail);
        setComposing(false);
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Erro ao carregar tickets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, authLoading, ticketId]);

  const openTicket = async (id) => {
    setBusy(true);
    setError('');
    try {
      const detail = await getTicket(id);
      setActive(detail);
      setComposing(false);
      setParams((p) => {
        const next = new URLSearchParams(p);
        next.set('ticket', id);
        next.delete('new');
        return next;
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao abrir ticket');
    } finally {
      setBusy(false);
    }
  };

  const submitNew = async (e) => {
    e.preventDefault();
    if (!user) {
      setShowLogin(true);
      return;
    }
    if (!message.trim()) {
      setError('Escreve a mensagem');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const ticket = await createTicket({
        category,
        subject: subject.trim() || undefined,
        message: message.trim(),
      });
      setMessage('');
      setSubject('');
      setTickets((prev) => [ticket, ...prev.filter((t) => t.id !== ticket.id)]);
      setActive(ticket);
      setComposing(false);
      setParams((p) => {
        const next = new URLSearchParams(p);
        next.set('ticket', ticket.id);
        next.delete('new');
        next.delete('category');
        return next;
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao criar ticket');
    } finally {
      setBusy(false);
    }
  };

  const sendReply = async (e) => {
    e.preventDefault();
    if (!active || !reply.trim()) return;
    setBusy(true);
    setError('');
    try {
      const res = await replyTicket(active.id, reply.trim());
      setActive(res.ticket);
      setReply('');
      setTickets((prev) => prev.map((t) => (t.id === res.ticket.id ? { ...t, ...res.ticket, messages: undefined } : t)));
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao enviar');
    } finally {
      setBusy(false);
    }
  };

  const closeTicket = async () => {
    if (!active) return;
    setBusy(true);
    try {
      const ticket = await updateTicketStatus(active.id, 'closed');
      setActive(ticket);
      setTickets((prev) => prev.map((t) => (t.id === ticket.id ? { ...t, status: 'closed' } : t)));
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao fechar');
    } finally {
      setBusy(false);
    }
  };

  const categoryMeta = useMemo(
    () => CATEGORIES.find((c) => c.id === category) || CATEGORIES[0],
    [category]
  );

  return (
    <div className="min-h-[100dvh] bg-background pb-16 max-w-3xl mx-auto w-full">
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border safe-area-top">
        <div className="px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold flex items-center gap-2">
              <LifeBuoy className="h-5 w-5 text-primary" /> Suporte OPSTOP
            </h1>
            <p className="text-xs text-muted-foreground">Tickets internos · email na 1.ª resposta</p>
          </div>
          {user && (
            <Button size="sm" onClick={() => { setComposing(true); setActive(null); setParams({ new: '1' }); }}>
              Novo
            </Button>
          )}
        </div>
      </header>

      <div className="px-4 pt-4 space-y-4">
        {!user && !authLoading && (
          <Card className="border-primary/30 shadow-none bg-primary/5">
            <CardContent className="py-4 space-y-3 text-center">
              <p className="text-sm text-muted-foreground">
                Entra na tua conta para abrir um ticket de suporte, Premium ou publicidade.
              </p>
              <Button className="w-full h-11" onClick={() => setShowLogin(true)}>Entrar / Registar</Button>
            </CardContent>
          </Card>
        )}

        {error && <p className="text-sm text-destructive border border-destructive/30 rounded-lg p-3">{error}</p>}

        {composing && user && (
          <Card className="shadow-none border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Novo pedido</CardTitle>
              <CardDescription>
                Quando a OPSTOP responder pela primeira vez, recebes <strong>um email</strong>. O resto fica neste canal.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitNew} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {CATEGORIES.map(({ id, label, icon: Icon, hint }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setCategory(id)}
                      className={`text-left rounded-xl border p-3 space-y-1 transition-colors ${
                        category === id ? 'border-primary bg-primary/5' : 'border-border/60 hover:border-primary/40'
                      }`}
                    >
                      <p className="text-sm font-semibold flex items-center gap-1.5">
                        <Icon className="h-3.5 w-3.5" /> {label}
                      </p>
                      <p className="text-[11px] text-muted-foreground">{hint}</p>
                    </button>
                  ))}
                </div>
                <Input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={`Assunto (opcional) · ${categoryMeta.label}`}
                />
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={5}
                  required
                  placeholder={
                    category === 'premium'
                      ? 'Olá! Pretendo subscrever o opstop.org (Plus/Premium). O meu email de conta é…'
                      : category === 'ads'
                        ? 'Olá! Pretendo fazer publicidade / parcerias no opstop.org…'
                        : 'Descreve o teu pedido…'
                  }
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[120px]"
                />
                <div className="flex gap-2">
                  <Button type="submit" className="flex-1 h-11" disabled={busy}>
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enviar pedido'}
                  </Button>
                  <Button type="button" variant="outline" className="h-11" onClick={() => setComposing(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : user && !composing && active ? (
          <Card className="shadow-none border-border/60">
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{active.subject}</CardTitle>
                  <CardDescription>
                    {active.category} · {statusLabel[active.status] || active.status}
                  </CardDescription>
                </div>
                <Button size="sm" variant="ghost" onClick={() => { setActive(null); setParams({}); }}>Lista</Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2 max-h-[50vh] overflow-y-auto">
                {(active.messages || []).map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl p-3 text-sm ${
                      m.isStaff ? 'bg-primary/10 border border-primary/20' : 'bg-muted/40 border border-border/40'
                    }`}
                  >
                    <p className="text-[11px] text-muted-foreground mb-1">
                      {m.isStaff ? 'OPSTOP' : (m.author?.username || 'Tu')} · {m.createdAt}
                    </p>
                    <p className="whitespace-pre-wrap">{m.body}</p>
                  </div>
                ))}
              </div>
              {active.status !== 'closed' ? (
                <form onSubmit={sendReply} className="flex gap-2">
                  <Input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Escrever resposta…" />
                  <Button type="submit" disabled={busy || !reply.trim()}>
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </form>
              ) : (
                <p className="text-xs text-muted-foreground">Ticket fechado.</p>
              )}
              {active.status !== 'closed' && (
                <Button variant="outline" size="sm" onClick={closeTicket} disabled={busy}>Fechar ticket</Button>
              )}
            </CardContent>
          </Card>
        ) : user && !composing ? (
          <div className="space-y-2">
            {tickets.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                Ainda não tens tickets.{' '}
                <button type="button" className="text-primary underline" onClick={() => setComposing(true)}>Abrir o primeiro</button>
              </p>
            )}
            {tickets.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => openTicket(t.id)}
                className="w-full text-left rounded-xl border border-border/60 p-3 hover:border-primary/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-sm truncate">{t.subject}</p>
                  <span className="text-[11px] text-muted-foreground shrink-0">{statusLabel[t.status] || t.status}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">{t.category} · {t.updatedAt}</p>
              </button>
            ))}
          </div>
        ) : null}

        <p className="text-[11px] text-muted-foreground leading-relaxed">
          Preferimos este canal em vez de WhatsApp: fica histórico na conta e a primeira resposta da OPSTOP gera um email único.
          {PREMIUM_ENABLED && (
            <>Podes também ir a <Link to="/subscription" className="text-primary underline">Planos</Link>.</>
          )}
        </p>
        <SiteFooter />
      </div>

      <LoginModal
        open={showLogin}
        onOpenChange={setShowLogin}
        onSuccess={async () => {
          await checkAuth?.();
          setShowLogin(false);
        }}
      />
    </div>
  );
}
