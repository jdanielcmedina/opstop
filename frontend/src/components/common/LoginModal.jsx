import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Loader2, Mail, Lock, ArrowLeft, ArrowRight } from 'lucide-react';
import api from '@/config/api';
import { storage } from '@/utils/storage';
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
  const { user, checkAuth } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [step, setStep] = useState(1); // 1: email, 2: password/magic link
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);
  const [magicLinkLoading, setMagicLinkLoading] = useState(false);
  const [magicLinkSuccess, setMagicLinkSuccess] = useState(false);

  // Close modal if user becomes authenticated
  useEffect(() => {
    if (user && open) {
      onOpenChange(false);
      if (onSuccess) onSuccess();
    }
  }, [user, open, onOpenChange, onSuccess]);

  // Reset form when modal closes
  useEffect(() => {
    if (!open) {
      setEmail('');
      setPassword('');
      setUsername('');
      setError('');
      setIsLogin(true);
      setStep(1);
      setAcceptedTerms(false);
      setShowForgotPassword(false);
      setForgotPasswordEmail('');
      setForgotPasswordSuccess(false);
      setMagicLinkSuccess(false);
    }
  }, [open]);

  const handleGoogleAuth = async () => {
    try {
      setIsLoading(true);
      setError('');
      
      const res = await api.get('/auth/google');
      if (res.data.success && res.data.authUrl) {
        // Redirect to Google OAuth
        window.location.href = res.data.authUrl;
      } else {
        setError(res.data.error?.message || 'Erro ao iniciar autenticação Google');
        setIsLoading(false);
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Erro ao iniciar autenticação Google';
      setError(msg);
      setIsLoading(false);
    }
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!email?.trim()) {
      setError('Introduz o teu email.');
      return;
    }

    // For registration, go directly to step 2
    if (!isLogin) {
      setStep(2);
      return;
    }

    // For login, check if user exists and go to step 2
    setStep(2);
  };

  const handleSendMagicLink = async () => {
    setError('');
    setMagicLinkSuccess(false);
    setMagicLinkLoading(true);

    try {
      const res = await api.post('/auth/magic-link', { email: email.trim() });
      
      if (res.data.success) {
        setMagicLinkSuccess(true);
        setError('');
      } else {
        setError(res.data.error?.message || 'Erro ao enviar link.');
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Erro ao enviar link.';
      setError(msg);
    } finally {
      setMagicLinkLoading(false);
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!password) {
      setError('Introduz a tua password.');
      return;
    }
    
    setIsLoading(true);

    try {
      const res = await api.post('/auth/login', { email: email.trim(), password: password.trim() });
      if (res.data.success && res.data.token) {
        localStorage.setItem('auth_token', res.data.token);
        if (res.data.user) {
          storage.setUser(res.data.user);
          storage.setUserProfile(res.data.user);
        }
        await checkAuth();
        onOpenChange(false);
        if (onSuccess) onSuccess();
      } else {
        setError(res.data.error?.message || 'Erro ao fazer login.');
      }
    } catch (err) {
      const errorCode = err.response?.data?.error?.code;
      const errorMessage = err.response?.data?.error?.message || err.message || 'Ocorreu um erro. Tenta novamente.';
      
      if (errorCode === 'GOOGLE_ACCOUNT_ONLY') {
        setError(errorMessage);
      } else {
        setError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!password) {
      setError('Introduz a tua password.');
      return;
    }
    if (password.length < 8) {
      setError('A password deve ter pelo menos 8 caracteres.');
      return;
    }
    if (!acceptedTerms) {
      setError('Deves aceitar os Termos e Condições para criar uma conta.');
      return;
    }
    
    setIsLoading(true);

    try {
      const res = await api.post('/auth/register', {
        email: email.trim(),
        password,
        username: username?.trim() || undefined,
      });
      if (res.data.success && res.data.token) {
        localStorage.setItem('auth_token', res.data.token);
        if (res.data.user) {
          storage.setUser(res.data.user);
          storage.setUserProfile(res.data.user);
        }
        await checkAuth();
        onOpenChange(false);
        if (onSuccess) onSuccess();
      } else {
        setError(res.data.error?.message || 'Erro ao criar conta.');
      }
    } catch (err) {
      const errorMessage = err.response?.data?.error?.message || err.message || 'Ocorreu um erro. Tenta novamente.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError('');
    setForgotPasswordSuccess(false);
    
    if (!forgotPasswordEmail?.trim()) {
      setError('Introduz o teu email.');
      return;
    }
    
    setForgotPasswordLoading(true);
    
    try {
      const res = await api.post('/auth/forgot-password', { 
        email: forgotPasswordEmail.trim() 
      });
      
      if (res.data.success) {
        setForgotPasswordSuccess(true);
        setError('');
      } else {
        setError(res.data.error?.message || 'Erro ao processar pedido.');
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Erro ao processar pedido.';
      setError(msg);
    } finally {
      setForgotPasswordLoading(false);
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
              {isLogin
                ? 'Entra na OPSTOP para ver e partilhar alertas de trânsito.'
                : 'Cria a tua conta OPSTOP para aceder ao feed e ao mapa.'}
            </DialogDescription>
          </DialogHeader>

          {showForgotPassword ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Recuperar Password</h3>
                <p className="text-sm text-muted-foreground">
                  Introduz o teu email e receberás um link para redefinir a tua password.
                </p>
              </div>

              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="forgot-email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="forgot-email"
                      type="email"
                      value={forgotPasswordEmail}
                      onChange={(e) => setForgotPasswordEmail(e.target.value)}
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

                {forgotPasswordSuccess && (
                  <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm p-3 rounded-lg">
                    Se o email existir, receberás um link de recuperação.
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowForgotPassword(false);
                      setForgotPasswordEmail('');
                      setError('');
                      setForgotPasswordSuccess(false);
                    }}
                    className="flex-1"
                  >
                    Voltar
                  </Button>
                  <Button
                    type="submit"
                    disabled={forgotPasswordLoading || forgotPasswordSuccess}
                    className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                  >
                    {forgotPasswordLoading ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      'Enviar'
                    )}
                  </Button>
                </div>
              </form>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex gap-2 bg-muted/50 rounded-lg p-1">
                <button
                  type="button"
                  onClick={() => { setIsLogin(true); setError(''); setStep(1); }}
                  className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                    isLogin ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => { setIsLogin(false); setError(''); setStep(1); }}
                  className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                    !isLogin ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Registar
                </button>
              </div>

              {/* Google Auth Button - Only show on step 1 */}
              {step === 1 && (
                <>
                  <Button
                    type="button"
                    onClick={handleGoogleAuth}
                    disabled={isLoading}
                    variant="outline"
                    className="w-full h-12 border-border hover:bg-muted/50 font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:text-foreground"
                  >
                    {isLoading ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <div className="flex items-center justify-center gap-3 text-foreground">
                        <svg className="w-5 h-5" viewBox="0 0 24 24">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                        </svg>
                        <span>Continuar com Google</span>
                      </div>
                    )}
                  </Button>

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-border" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-card px-2 text-muted-foreground">ou</span>
                    </div>
                  </div>
                </>
              )}

              {/* Step 1: Email */}
              {step === 1 && (
                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  {!isLogin && (
                    <div className="space-y-2">
                      <Label htmlFor="username">Nome de utilizador</Label>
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
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm p-3 rounded-lg">
                      {error}
                    </div>
                  )}

                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoading ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <div className="flex items-center justify-center gap-2">
                        Continuar
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    )}
                  </Button>
                </form>
              )}

              {/* Step 2: Password or Magic Link (Login only) */}
              {step === 2 && isLogin && (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => { setStep(1); setError(''); setMagicLinkSuccess(false); }}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Voltar
                  </button>

                  <div className="space-y-2">
                    <Label>Email</Label>
                    <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-foreground">{email}</span>
                    </div>
                  </div>

                  <form onSubmit={handlePasswordLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="password">Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="password"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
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

                    <Button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Entrar'}
                    </Button>
                  </form>

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-border" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-card px-2 text-muted-foreground">ou</span>
                    </div>
                  </div>

                  <Button
                    type="button"
                    onClick={handleSendMagicLink}
                    disabled={magicLinkLoading || magicLinkSuccess}
                    variant="outline"
                    className="w-full h-12 border-border hover:bg-muted/50 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {magicLinkLoading ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : magicLinkSuccess ? (
                      <div className="flex items-center justify-center gap-2">
                        <Mail className="h-4 w-4" />
                        Link enviado!
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2">
                        <Mail className="h-4 w-4" />
                        Enviar link por email
                      </div>
                    )}
                  </Button>

                  {magicLinkSuccess && (
                    <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm p-3 rounded-lg">
                      Se o email existir, receberás um link de acesso. Verifica a tua caixa de entrada.
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="text-xs text-primary hover:text-primary/90 font-medium w-full text-center"
                  >
                    Esqueci-me da password
                  </button>
                </div>
              )}

              {/* Step 2: Password (Registration) */}
              {step === 2 && !isLogin && (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => { setStep(1); setError(''); }}
                    className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Voltar
                  </button>

                  <div className="space-y-2">
                    <Label>Email</Label>
                    <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-foreground">{email}</span>
                    </div>
                  </div>

                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="password">Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="password"
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="pl-10"
                          required
                          minLength={8}
                        />
                      </div>
                    </div>

                    <div className="flex items-start gap-2 pt-2">
                      <Checkbox
                        id="terms"
                        checked={acceptedTerms}
                        onCheckedChange={(c) => setAcceptedTerms(c)}
                        className="mt-0.5"
                      />
                      <Label htmlFor="terms" className="text-xs leading-relaxed cursor-pointer text-muted-foreground">
                        Aceito os{' '}
                        <button type="button" onClick={() => setShowTermsModal(true)} className="text-primary hover:text-primary/90 underline font-medium">
                          Termos e Condições
                        </button>
                      </Label>
                    </div>

                    {error && (
                      <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm p-3 rounded-lg">
                        {error}
                      </div>
                    )}

                    <Button
                      type="submit"
                      disabled={isLoading || !acceptedTerms}
                      className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Criar Conta'}
                    </Button>
                  </form>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      <TermsModal open={showTermsModal} onOpenChange={setShowTermsModal} />
    </>
  );
}
