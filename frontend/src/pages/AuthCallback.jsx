import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import api from '@/config/api';
import { storage } from '@/utils/storage';
import { useAuth } from '@/hooks/useAuth';

function decodeJwtPayload(token) {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export default function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { checkAuth } = useAuth();
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');
    const email = searchParams.get('email') || '';

    if (!token) {
      setStatus('error');
      setError('Link inválido ou expirado.');
      return;
    }

    const completeAuth = async () => {
      try {
        const payload = decodeJwtPayload(token);
        const isMagic = payload?.typ === 'magic';
        const isSessionJwt = token.split('.').length === 3 && !isMagic;

        if (isSessionJwt) {
          localStorage.setItem('auth_token', token);
          const response = await api.get('/auth/check');
          if (!response.data.success || !response.data.authenticated) {
            throw new Error('Token inválido ou expirado.');
          }
          if (response.data.user) {
            storage.setUser(response.data.user);
            storage.setUserProfile(response.data.user);
          }
          await checkAuth();
          setStatus('success');
          setTimeout(() => navigate('/'), 1200);
          return;
        }

        // Magic link (signed JWT with typ=magic) or opaque token
        const response = await api.post('/auth/magic-link/verify', {
          token,
          email: email || payload?.email || '',
        });

        if (!response.data.success || !response.data.token) {
          throw new Error(response.data.error?.message || 'Erro ao validar o link.');
        }

        localStorage.setItem('auth_token', response.data.token);
        if (response.data.user) {
          storage.setUser(response.data.user);
          storage.setUserProfile(response.data.user);
        }
        await checkAuth();
        setStatus('success');
        setTimeout(() => navigate('/'), 1200);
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
  }, [searchParams, navigate, checkAuth]);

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
              <h1 className="text-2xl font-bold text-foreground mb-2">Autenticação bem-sucedida!</h1>
              <p className="text-muted-foreground">A redirecionar...</p>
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
              <h1 className="text-2xl font-bold text-foreground mb-2">Erro na autenticação</h1>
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
