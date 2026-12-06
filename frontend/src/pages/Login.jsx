import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Mail, ArrowLeft } from 'lucide-react';
import api from '@/config/api';
import { useAuth } from '@/hooks/useAuth';

export default function Login() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      navigate('/');
    }
  }, [user, authLoading, navigate]);

  const handleSend = async (e) => {
    e.preventDefault();
    setError('');
    setSent(false);
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Introduz o teu email.');
      return;
    }
    setIsLoading(true);
    try {
      const response = await api.post('/auth/magic-link', {
        email: trimmed,
        mode: 'login',
      });
      if (response.data.success) {
        setSent(true);
      } else {
        setError(response.data.error?.message || 'Erro ao enviar link');
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Erro ao enviar link');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Link>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-foreground">Entrar na OPSTOP</h1>
          <p className="text-muted-foreground text-sm">
            Acesso por magic link. Sem password e sem Google.
          </p>
        </div>

        {sent ? (
          <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm p-4 rounded-lg space-y-2">
            <p>Link enviado para <strong className="text-foreground">{email}</strong>.</p>
            <p>Abre o email e clica para entrares.</p>
            <p className="text-amber-700 dark:text-amber-400/90 text-xs leading-relaxed border-t border-green-500/20 pt-2">
              Não encontras o email? Verifica a pasta <strong>Spam / Lixo eletrónico / Promoções</strong>
              e marca o remetente como seguro para as próximas vezes.
            </p>
            <Button type="button" variant="outline" className="w-full mt-2" onClick={() => setSent(false)}>
              Usar outro email
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSend} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@exemplo.com"
                  className="pl-10"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm p-3 rounded-lg">
                {error}
              </div>
            )}

            <Button type="submit" disabled={isLoading} className="w-full h-12">
              {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Enviar link de acesso'}
            </Button>
            <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
              O email pode cair em <strong className="text-foreground/80">Spam</strong> ou Promoções —
              verifica essas pastas se não o vires na caixa de entrada.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
