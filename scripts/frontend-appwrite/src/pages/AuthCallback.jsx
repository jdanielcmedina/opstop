import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';
import { useAppwriteAuth } from '@/hooks/useAppwriteAuth';
import { account } from '@/config/appwrite';

export default function AuthCallback() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { checkAuth } = useAppwriteAuth();
  const [status, setStatus] = useState('loading'); // loading, success, error
  const [error, setError] = useState('');

  useEffect(() => {
    const completeAuth = async () => {
      try {
        // Check for error in URL params (from OAuth failure redirect)
        const errorParam = searchParams.get('error');
        if (errorParam) {
          try {
            const errorData = JSON.parse(decodeURIComponent(errorParam));
            setStatus('error');
            if (errorData.type === 'user_oauth2_unauthorized' || errorData.code === 401) {
              setError('Erro na configuração do Google OAuth. Verifica as credenciais no Appwrite Console. Se o problema persistir, contacta o administrador.');
            } else {
              setError(errorData.message || 'Erro ao associar conta Google.');
            }
            return;
          } catch (parseError) {
            // If can't parse, use raw error
            setStatus('error');
            setError('Erro ao associar conta Google.');
            return;
          }
        }

        // Appwrite OAuth callback - check for userId and secret in URL
        const userId = searchParams.get('userId');
        const secret = searchParams.get('secret');

        if (userId && secret) {
          // Complete OAuth session
          try {
            await account.createSession(userId, secret);
            
            // Check auth to get user data (flag will be cleared in checkAuth after successful auth)
            await checkAuth();

            setStatus('success');

            // Redirect based on where user came from (settings or login)
            const redirectTo = searchParams.get('redirect') || '/';
            setTimeout(() => {
              navigate(redirectTo);
            }, 1500);
          } catch (error) {
            console.error('Error creating session:', error);
            throw new Error('Erro ao completar autenticação.');
          }
        } else {
          // Check if already authenticated
          try {
            await account.get();
            await checkAuth();
            setStatus('success');
            const redirectTo = searchParams.get('redirect') || '/';
            setTimeout(() => {
              navigate(redirectTo);
            }, 1500);
          } catch (error) {
            setStatus('error');
            setError('Link inválido ou expirado.');
          }
        }
      } catch (error) {
        console.error('Auth callback error:', error);
        setStatus('error');
        const errorMessage = error.message || 'Erro ao completar autenticação.';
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
