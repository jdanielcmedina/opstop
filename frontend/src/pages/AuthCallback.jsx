import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle, XCircle, Smartphone } from 'lucide-react';
import api from '@/config/api';
import { storage } from '@/utils/storage';
import { useAuth } from '@/hooks/useAuth';

function isStandalonePwa() {
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.navigator.standalone === true
    );
  } catch {
    return false;
  }
}

function persistSession(token, user) {
  if (token) {
    localStorage.setItem('auth_token', token);
    try {
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
    } catch (_) {
      /* ignore */
    }
  }
  if (user) {
    storage.setUser(user);
    storage.setUserProfile(user);
  }
}

export default function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { checkAuth } = useAuth();
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [handoff, setHandoff] = useState('');
  const [standalone] = useState(() => isStandalonePwa());
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const token = searchParams.get('token') || '';
    const email = searchParams.get('email') || '';
    const handoffCode = searchParams.get('handoff') || searchParams.get('code') || '';

    const completeAuth = async () => {
      try {
        // PWA / second context: exchange handoff code
        if (handoffCode && !token) {
          const response = await api.post('/auth/handoff', { code: handoffCode });
          if (!response.data.success || !response.data.token) {
            throw new Error(response.data.error?.message || 'Código de sessão inválido.');
          }
          persistSession(response.data.token, response.data.user);
          await checkAuth({ force: true });
          setStatus('success');
          setTimeout(() => navigate('/', { replace: true }), 900);
          return;
        }

        if (!token) {
          setStatus('error');
          setError('Link inválido ou expirado.');
          return;
        }

        // Guard against React StrictMode / double mount consuming UX twice
        const guardKey = `opstop_magic_done_${token.slice(0, 48)}`;
        const cached = sessionStorage.getItem(guardKey);
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (parsed?.token) {
              persistSession(parsed.token, parsed.user);
              if (parsed.handoff) setHandoff(parsed.handoff);
              await checkAuth({ force: true });
              setStatus('success');
              if (standalone || !parsed.handoff) {
                setTimeout(() => navigate('/', { replace: true }), 900);
              }
              return;
            }
          } catch (_) {
            /* fall through */
          }
        }

        const response = await api.post('/auth/magic-link/verify', {
          token,
          email,
        });

        if (!response.data.success || !response.data.token) {
          throw new Error(response.data.error?.message || 'Erro ao validar o link.');
        }

        persistSession(response.data.token, response.data.user);
        if (response.data.handoff) {
          setHandoff(response.data.handoff);
          try {
            sessionStorage.setItem(
              guardKey,
              JSON.stringify({
                token: response.data.token,
                user: response.data.user,
                handoff: response.data.handoff,
              })
            );
          } catch (_) {
            /* ignore */
          }
        }

        await checkAuth({ force: true });
        setStatus('success');

        // In installed PWA: go straight home. In browser: offer open-in-app handoff.
        if (standalone || !response.data.handoff) {
          setTimeout(() => navigate('/', { replace: true }), 1000);
        }
      } catch (err) {
        console.error('Auth callback error:', err);
        setStatus('error');
        setError(
          err.response?.data?.error?.message ||
            err.message ||
            'Não foi possível completar o login.'
        );
      }
    };

    completeAuth();
  }, [searchParams, navigate, checkAuth, standalone]);

  const openInApp = () => {
    if (!handoff) {
      navigate('/', { replace: true });
      return;
    }
    // Same-origin URL — Android Chrome opens installed PWA when handle_links is preferred
    const url = `${window.location.origin}/auth/magic-link?handoff=${encodeURIComponent(handoff)}`;
    window.location.href = url;
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md text-center space-y-6">
        {status === 'loading' && (
          <>
            <Loader2 className="h-12 w-12 text-primary animate-spin mx-auto" />
            <div>
              <h1 className="text-2xl font-bold text-foreground mb-2">A completar autenticação...</h1>
              <p className="text-muted-foreground">Aguarda enquanto validamos o teu magic link.</p>
            </div>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="flex justify-center">
              <div className="h-16 w-16 rounded-full bg-green-500/20 flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-green-500" />
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground mb-2">Sessão iniciada</h1>
              {!standalone && handoff ? (
                <div className="space-y-4">
                  <p className="text-muted-foreground">
                    Se tens a OPSTOP instalada no telemóvel, abre-a agora para ficares com a sessão ativa na app.
                  </p>
                  <button
                    type="button"
                    onClick={openInApp}
                    className="inline-flex items-center justify-center gap-2 w-full h-12 rounded-xl bg-primary text-primary-foreground font-semibold"
                  >
                    <Smartphone className="h-5 w-5" />
                    Abrir na app OPSTOP
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/', { replace: true })}
                    className="text-sm text-muted-foreground underline"
                  >
                    Continuar neste browser
                  </button>
                </div>
              ) : (
                <p className="text-muted-foreground">A redirecionar...</p>
              )}
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="flex justify-center">
              <div className="h-16 w-16 rounded-full bg-red-500/20 flex items-center justify-center">
                <XCircle className="h-8 w-8 text-red-500" />
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground mb-2">Sessão não válida</h1>
              <p className="text-muted-foreground mb-4">{error}</p>
              <button
                onClick={() => navigate('/login')}
                className="text-primary hover:text-primary/90 font-medium"
              >
                Pedir novo link
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
