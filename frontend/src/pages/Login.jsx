import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Mail, Lock, ArrowLeft } from 'lucide-react';
import api from '@/config/api';
import { storage } from '@/utils/storage';
import { useAuth } from '@/hooks/useAuth';

export default function Login() {
  const navigate = useNavigate();
  const { user, loading: authLoading, checkAuth } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [showReset, setShowReset] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    if (!authLoading && user) {
      navigate('/');
    }
  }, [user, authLoading, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await api.post('/auth/login', {
        email,
        password
      });

      if (response.data.success && response.data.token) {
        // Store token
        localStorage.setItem('auth_token', response.data.token);
      
        // Store user data
        if (response.data.user) {
          storage.setUser(response.data.user);
          storage.setUserProfile(response.data.user);
        }

        // Update auth state
        await checkAuth();
      
      // Redirect to home
      navigate('/');
      } else {
        setError(response.data.error?.message || 'Erro ao fazer login');
      }
    } catch (error) {
      if (error.response?.status !== 401) {
        console.error('Login error:', error);
      }
      const errorMessage = error.response?.data?.error?.message || 
                          error.message || 
                          'Erro ao fazer login. Verifica as credenciais.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await api.post('/auth/register', {
        email,
        password,
        username: username || undefined
      });

      if (response.data.success && response.data.token) {
        // Store token
        localStorage.setItem('auth_token', response.data.token);
        
        // Store user data
        if (response.data.user) {
          storage.setUser(response.data.user);
          storage.setUserProfile(response.data.user);
        }

        // Update auth state
        await checkAuth();

        navigate('/');
      } else {
        setError(response.data.error?.message || 'Erro ao criar conta');
      }
    } catch (error) {
      console.error('Registration error:', error);
      const errorMessage = error.response?.data?.error?.message || 
                          error.message || 
                          'Erro ao criar conta. Tenta novamente.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await api.post('/auth/forgot-password', {
        email: resetEmail
      });

      if (response.data.success) {
      setResetSent(true);
      } else {
        setError(response.data.error?.message || 'Erro ao enviar email de recuperação.');
      }
    } catch (error) {
      console.error('Password reset error:', error);
      const errorMessage = error.response?.data?.error?.message || 
                          error.message || 
                          'Erro ao enviar email de recuperação.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Don't render login page if already authenticated
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (user) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Link 
          to="/"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Link>

          <div className="bg-card border border-border rounded-xl p-8 shadow-xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-primary text-primary-foreground rounded-md px-2 py-1 font-extrabold text-sm brand-logo">
              OP
            </div>
            <span className="text-2xl font-extrabold text-foreground brand-logo">OPSTOP</span>
          </div>

          {!showReset ? (
            <>
              <div className="flex gap-2 mb-6 bg-muted/50 rounded-lg p-1">
                <button
                  onClick={() => setIsLogin(true)}
                  className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                    isLogin
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Entrar
                </button>
                <button
                  onClick={() => setIsLogin(false)}
                  className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                    !isLogin
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Registar
                </button>
              </div>

              <form onSubmit={isLogin ? handleLogin : handleRegister} className="space-y-4">
                {!isLogin && (
                  <div className="space-y-2">
                    <Label htmlFor="username" className="text-foreground">
                      Nome de utilizador
                    </Label>
                    <Input
                      id="username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Nome de utilizador"
                      required={!isLogin}
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-foreground">
                    Email
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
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

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-foreground">
                    Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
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

                {isLogin && (
                  <button
                    type="button"
                    onClick={() => setShowReset(true)}
                    className="text-sm text-primary hover:text-primary/90 transition-colors"
                  >
                    Esqueci-me da password
                  </button>
                )}

                {error && (
                  <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm p-3 rounded-lg">
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    isLogin ? 'Entrar' : 'Criar Conta'
                  )}
                </Button>
              </form>
            </>
          ) : (
            <div>
              {resetSent ? (
                <div className="text-center space-y-4">
                  <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm p-4 rounded-lg">
                    Email de recuperação enviado! Verifica a tua caixa de entrada.
                  </div>
                  <Button
                    onClick={() => {
                      setShowReset(false);
                      setResetSent(false);
                      setResetEmail('');
                    }}
                    variant="outline"
                    className="w-full"
                  >
                    Voltar ao login
                  </Button>
                </div>
              ) : (
                <form onSubmit={handlePasswordReset} className="space-y-4">
                  <h2 className="text-xl font-bold text-foreground mb-2">Recuperar Password</h2>
                  <p className="text-sm text-muted-foreground mb-4">
                    Introduz o teu email e enviaremos um link para redefinires a password.
                  </p>

                  <div className="space-y-2">
                    <Label htmlFor="resetEmail" className="text-foreground">
                      Email
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="resetEmail"
                        type="email"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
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

                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowReset(false);
                        setResetEmail('');
                        setError('');
                      }}
                      className="flex-1"
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      disabled={isLoading}
                      className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      {isLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        'Enviar'
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
