import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import api from '@/config/api';
import { storage } from '@/utils/storage';
import { useAuth } from '@/hooks/useAuth';

export default function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { checkAuth } = useAuth();
  const [status, setStatus] = useState('loading'); // loading, success, error
  const [error, setError] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');

    if (!token) {
      setStatus('error');
      setError('Link inválido ou expirado.');
      return;
    }

    const completeAuth = async () => {
      try {
        // Check if token is a JWT (has 3 parts separated by dots)
        // JWT format: header.payload.signature
        const isJWT = token.split('.').length === 3;

        if (isJWT) {
          // Token is already a JWT (from Google OAuth or direct auth)
          // Store it directly and verify with backend
          localStorage.setItem('auth_token', token);

          // Verify token and get user data
          const response = await api.get('/auth/check');
          
          if (!response.data.success || !response.data.authenticated) {
            throw new Error('Token inválido ou expirado.');
          }

          // Store user data
          if (response.data.user) {
            storage.setUser(response.data.user);
            storage.setUserProfile(response.data.user);
          }

          // Update auth state
          await checkAuth();

          setStatus('success');

          // Redirect to home after a short delay
          setTimeout(() => {
            navigate('/');
          }, 1500);
        } else {
          // Token is a magic link token, validate with backend
          const response = await api.get(`/auth/verify-magic-link?token=${token}`);

          if (!response.data.success) {
            throw new Error(response.data.error?.message || 'Erro ao validar o link.');
          }

          const { token: sessionToken, user: userData } = response.data;

          // Store JWT token
          localStorage.setItem('auth_token', sessionToken);

          // Store user data
          storage.setUser(userData);
          storage.setUserProfile(userData);

          // Update auth state
          await checkAuth();

          setStatus('success');

          // Redirect to home after a short delay
          setTimeout(() => {
            navigate('/');
          }, 1500);
        }
      } catch (error) {
        console.error('Auth callback error:', error);
        setStatus('error');
        const errorMessage = error.response?.data?.error?.message || error.message || 'Erro ao completar autenticação.';
        setError(errorMessage);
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
              <h1 className="text-2xl font-bold text-foreground mb-2">
                A completar autenticação...
              </h1>
              <p className="text-muted-foreground">
                Por favor aguarda enquanto finalizamos o teu login.
              </p>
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
              <h1 className="text-2xl font-bold text-foreground mb-2">
                Autenticação bem-sucedida!
              </h1>
              <p className="text-muted-foreground">
                Estamos a redirecionar-te...
              </p>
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
              <h1 className="text-2xl font-bold text-foreground mb-2">
                Erro na Autenticação
              </h1>
              <p className="text-muted-foreground mb-4">
                {error || 'Não foi possível completar o login. Por favor, tenta novamente.'}
              </p>
              <button
                onClick={() => navigate('/')}
                className="text-primary hover:text-primary/90 font-medium"
              >
                Voltar à página inicial
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
