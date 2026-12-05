import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Mail } from 'lucide-react';
import api from '@/config/api';
import { useAuth } from '@/hooks/useAuth';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import TermsModal from './TermsModal';

export default function LoginModal({ open, onOpenChange, onSuccess }) {
  const { user } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [magicLinkSuccess, setMagicLinkSuccess] = useState(false);

  useEffect(() => {
    if (user && open) {
      onOpenChange(false);
      if (onSuccess) onSuccess();
    }
  }, [user, open, onOpenChange, onSuccess]);

  useEffect(() => {
    if (!open) {
      setEmail('');
      setUsername('');
      setError('');
      setIsLogin(true);
      setAcceptedTerms(false);
      setMagicLinkSuccess(false);
      setIsLoading(false);
    }
  }, [open]);

  const handleSendMagicLink = async (e) => {
    e.preventDefault();
    setError('');
    setMagicLinkSuccess(false);

    const trimmed = email.trim();
    if (!trimmed) {
      setError('Introduz o teu email.');
      return;
    }
    if (!isLogin && !acceptedTerms) {
      setError('Deves aceitar os Termos e Condições.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.post('/auth/magic-link', {
        email: trimmed,
        username: username.trim() || undefined,
        mode: isLogin ? 'login' : 'register',
      });
      if (res.data.success) {
        setMagicLinkSuccess(true);
      } else {
        setError(res.data.error?.message || 'Erro ao enviar link.');
      }
    } catch (err) {
      setError(err.response?.data?.error?.message || err.message || 'Erro ao enviar link.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md p-6">
          <DialogHeader className="pb-4">
            <DialogTitle className="flex items-center gap-3">
              <div className="bg-primary text-primary-foreground rounded-md px-2 py-1 font-extrabold text-sm brand-logo">
                OP
              </div>
              <span className="text-xl font-extrabold text-foreground brand-logo">OPSTOP</span>
            </DialogTitle>
            <DialogDescription>
              Acesso por magic link no email. Sem password e sem Google.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex gap-2 bg-muted/50 rounded-lg p-1">
              <button
                type="button"
                onClick={() => { setIsLogin(true); setError(''); setMagicLinkSuccess(false); }}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  isLogin ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => { setIsLogin(false); setError(''); setMagicLinkSuccess(false); }}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  !isLogin ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Registar
              </button>
            </div>

            {magicLinkSuccess ? (
              <div className="space-y-3">
                <div className="bg-green-500/10 border border-green-500/30 text-green-600 dark:text-green-400 text-sm p-3 rounded-lg">
                  Enviámos um link para <strong className="text-foreground">{email}</strong>.
                  {isLogin
                    ? ' Abre o email e clica no link para entrares.'
                    : ' Confirma o link no email para ativares a conta. Sem confirmação, o registo não fica completo.'}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => setMagicLinkSuccess(false)}
                >
                  Usar outro email
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSendMagicLink} className="space-y-4">
                {!isLogin && (
                  <div className="space-y-2">
                    <Label htmlFor="username">Nome de utilizador (opcional)</Label>
                    <Input
                      id="username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Nome de utilizador"
                    />
                  </div>
                )}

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
                      autoFocus
                    />
                  </div>
                </div>

                {!isLogin && (
                  <div className="flex items-start gap-2 pt-1">
                    <Checkbox
                      id="terms"
                      checked={acceptedTerms}
                      onCheckedChange={(c) => setAcceptedTerms(!!c)}
                      className="mt-0.5"
                    />
                    <Label htmlFor="terms" className="text-xs leading-relaxed cursor-pointer text-muted-foreground">
                      Aceito os{' '}
                      <button
                        type="button"
                        onClick={() => setShowTermsModal(true)}
                        className="text-primary hover:text-primary/90 underline font-medium"
                      >
                        Termos e Condições
                      </button>
                    </Label>
                  </div>
                )}

                {error && (
                  <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm p-3 rounded-lg">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={isLoading || (!isLogin && !acceptedTerms)}
                  className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <span className="flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      Enviar link de acesso
                    </span>
                  )}
                </Button>
              </form>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <TermsModal open={showTermsModal} onOpenChange={setShowTermsModal} />
    </>
  );
}
