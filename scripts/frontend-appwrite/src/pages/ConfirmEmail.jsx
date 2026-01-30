import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, CheckCircle2, XCircle, ArrowLeft } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { account } from '@/config/appwrite';
import { useAppwriteAuth } from '@/hooks/useAppwriteAuth';

export default function ConfirmEmail() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { checkAuth } = useAppwriteAuth();
  const [status, setStatus] = useState('loading'); // loading, success, error
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');

    if (!token) {
      setStatus('error');
      setMessage('Link inválido ou expirado.');
      return;
    }

    const confirmEmail = async () => {
      try {
        // Appwrite email verification is handled via the updateVerification call
        // Verify email with token
        await account.updateVerification(token);
        
        // Get updated user info
        const currentUser = await account.get();
        
        setStatus('success');
        setMessage(`Email verificado com sucesso! O teu email é: ${currentUser.email}`);
        
        // Refresh auth state
        await checkAuth();
        
        // Redirect to settings after 3 seconds
        setTimeout(() => {
          navigate('/settings');
        }, 3000);
      } catch (error) {
        console.error('Email confirmation error:', error);
        setStatus('error');
        const errorMessage = error.response?.data?.error?.message || 
                            error.message || 
                            'Erro ao confirmar alteração de email. O link pode ter expirado.';
        setMessage(errorMessage);
      }
    };

    confirmEmail();
  }, [searchParams, navigate, checkAuth]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-card border border-border rounded-xl p-8 shadow-xl text-center space-y-4">
          {status === 'loading' && (
            <>
              <Loader2 className="h-16 w-16 text-primary mx-auto animate-spin" />
              <h2 className="text-2xl font-bold text-foreground">A confirmar alteração...</h2>
              <p className="text-muted-foreground">Aguarda enquanto confirmamos a alteração do teu email.</p>
            </>
          )}

          {status === 'success' && (
            <>
              <CheckCircle2 className="h-16 w-16 text-green-400 mx-auto" />
              <h2 className="text-2xl font-bold text-foreground">Email Alterado!</h2>
              <p className="text-muted-foreground">{message}</p>
              <p className="text-sm text-muted-foreground">A redirecionar para as definições...</p>
            </>
          )}

          {status === 'error' && (
            <>
              <XCircle className="h-16 w-16 text-red-400 mx-auto" />
              <h2 className="text-2xl font-bold text-foreground">Erro</h2>
              <p className="text-muted-foreground">{message}</p>
              <Button
                onClick={() => navigate('/settings')}
                className="mt-4 bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar às Definições
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
