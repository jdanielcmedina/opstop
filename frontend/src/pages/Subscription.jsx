import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Crown, Loader2, Map, MessageCircle, Sparkles, Ban } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/hooks/useAuth';
import api from '@/config/api';
import SiteFooter from '@/components/common/SiteFooter';
import LoginModal from '@/components/common/LoginModal';

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: '0 €',
    period: '',
    description: 'Para começar a contribuir na comunidade',
    features: [
      'Feed e mapa básico',
      'Publicar alertas',
      'Mensagens limitadas',
      'Com anúncios ocasionais',
    ],
  },
  {
    id: 'plus',
    name: 'Plus',
    price: '2,99 €',
    period: '/mês',
    description: 'Mais controlo no dia a dia',
    features: [
      'Tudo do Free',
      'Filtros avançados no mapa',
      'Histórico alargado de alertas',
      'Menos anúncios',
      'Distintivo Plus no perfil',
    ],
    highlight: false,
  },
  {
    id: 'premium',
    name: 'Premium',
    price: '5,99 €',
    period: '/mês',
    description: 'Experiência completa sem limites desnecessários',
    features: [
      'Tudo do Plus',
      'Sem anúncios',
      'Estatísticas e focos regionais',
      'Mensagens e anexos prioritários',
      'Suporte prioritário',
      'Distintivo Premium',
    ],
    highlight: true,
  },
];

export default function Subscription() {
  const navigate = useNavigate();
  const { user, checkAuth, loading: authLoading } = useAuth();
  const [current, setCurrent] = useState('free');
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (user) {
      const status = (user.subscription_status || 'free').toLowerCase();
      setCurrent(status);
    }
  }, [user, authLoading]);

  const choosePlan = async (planId) => {
    if (!user) {
      setShowLogin(true);
      return;
    }
    setError('');
    setSuccess('');
    setLoading(planId);
    try {
      const res = await api.post('/subscriptions/select', { plan: planId });
      if (res.data.success) {
        setCurrent(planId);
        setSuccess(
          planId === 'free'
            ? 'Plano Free ativo.'
            : `Pedido de ${planId.toUpperCase()} registado. Ativação após confirmação de pagamento (modo manual nesta fase).`
        );
        await checkAuth?.();
      } else {
        setError(res.data.error?.message || 'Não foi possível atualizar o plano.');
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Erro ao selecionar plano');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background pb-16 max-w-3xl mx-auto w-full">
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border safe-area-top">
        <div className="px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-lg font-bold flex items-center gap-2">
              <Crown className="h-5 w-5 text-primary" /> Planos
            </h1>
            <p className="text-xs text-muted-foreground">Plano atual: {current.toUpperCase()}</p>
          </div>
        </div>
      </header>

      <div className="px-4 pt-4 space-y-3">
        <Card className="border-border/50 shadow-none bg-muted/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" /> O que é Premium?
            </CardTitle>
            <CardDescription>
              Premium desbloqueia ferramentas para quem usa a OPSTOP todos os dias na estrada.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
            <div className="flex gap-2 items-start"><Map className="h-4 w-4 text-primary shrink-0" /> Filtros e camadas avançadas no mapa</div>
            <div className="flex gap-2 items-start"><Ban className="h-4 w-4 text-primary shrink-0" /> Sem anúncios (Premium)</div>
            <div className="flex gap-2 items-start"><MessageCircle className="h-4 w-4 text-primary shrink-0" /> Chat com prioridade</div>
            <div className="flex gap-2 items-start"><Crown className="h-4 w-4 text-primary shrink-0" /> Distintivo e estatísticas</div>
          </CardContent>
        </Card>

        {error && <p className="text-sm text-destructive">{error}</p>}
        {success && <p className="text-sm text-accent">{success}</p>}

        {PLANS.map((plan) => {
          const active = current === plan.id;
          return (
            <Card
              key={plan.id}
              className={`shadow-none ${plan.highlight ? 'border-primary/60' : 'border-border/60'} ${active ? 'ring-1 ring-primary/40' : ''}`}
            >
              <CardHeader className="pb-2">
                <div className="flex items-baseline justify-between gap-2">
                  <CardTitle className="text-base">{plan.name}</CardTitle>
                  <div className="text-right">
                    <span className="text-lg font-bold text-foreground">{plan.price}</span>
                    <span className="text-xs text-muted-foreground">{plan.period}</span>
                  </div>
                </div>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <ul className="space-y-1.5">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  className="w-full h-11"
                  variant={active ? 'outline' : plan.highlight ? 'default' : 'secondary'}
                  disabled={active || loading === plan.id}
                  onClick={() => choosePlan(plan.id)}
                >
                  {loading === plan.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : active ? (
                    'Plano atual'
                  ) : plan.id === 'free' ? (
                    'Mudar para Free'
                  ) : (
                    `Escolher ${plan.name}`
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}

        {!user && !authLoading && (
          <Card className="border-primary/40 shadow-none bg-primary/5">
            <CardContent className="py-4 space-y-3 text-center">
              <p className="text-sm text-muted-foreground">
                Cria conta grátis para escolheres um plano e desbloqueares vantagens.
              </p>
              <Button className="w-full h-11" onClick={() => setShowLogin(true)}>
                Registar / Entrar
              </Button>
            </CardContent>
          </Card>
        )}

        <p className="text-[11px] text-muted-foreground leading-relaxed pb-4">
          Nesta fase o pagamento é registado como pendente para ativação manual / integração futura de gateway.
          Ao selecionar um plano pago, aceitas os Termos relativos a subscrições. Podes voltar ao Free a qualquer momento.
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
