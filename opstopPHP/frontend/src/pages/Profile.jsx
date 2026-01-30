import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from "../components/ui/button";
import { ArrowLeft } from 'lucide-react';
import UserProfile from '../components/profile/UserProfile';

export default function Profile() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const userEmail = searchParams.get('email');
  const userId = searchParams.get('userId');

  if (!userEmail && !userId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Email ou ID de utilizador não especificado</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold text-foreground">Perfil de Utilizador</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <UserProfile userEmail={userEmail} userId={userId} />
      </main>
    </div>
  );
}
