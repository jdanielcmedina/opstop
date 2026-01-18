import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, Mail, User, Shield, Loader2, CheckCircle2, XCircle, Trash2, Upload, Image as ImageIcon, Camera, UserCircle } from 'lucide-react';
import CryptoJS from 'crypto-js';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import AvatarCropModal from '@/components/common/AvatarCropModal';
import { useAuth } from '@/hooks/useAuth';
import api from '@/config/api';
import { API_BASE_URL } from '@/config/api';

export default function Settings() {
  const navigate = useNavigate();
  const { user, userProfile, checkAuth } = useAuth();
  const [activeTab, setActiveTab] = useState('password');
  
  // Password change
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Email change
  const [newEmail, setNewEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [emailSuccess, setEmailSuccess] = useState('');
  const [isChangingEmail, setIsChangingEmail] = useState(false);

  // Avatar upload
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [googlePictureUrl, setGooglePictureUrl] = useState(null);
  const [avatarError, setAvatarError] = useState('');
  const [avatarSuccess, setAvatarSuccess] = useState('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState(null);
  const [showCropModal, setShowCropModal] = useState(false);
  const avatarInputRef = useRef(null);

  // Google account linking
  const [hasGoogleAccount, setHasGoogleAccount] = useState(false);
  const [isLinkingGoogle, setIsLinkingGoogle] = useState(false);
  const [isUnlinkingGoogle, setIsUnlinkingGoogle] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const [googleSuccess, setGoogleSuccess] = useState('');

  // Check if user has Google account linked and get Google picture
  useEffect(() => {
    const checkGoogleAccount = async () => {
      try {
        const response = await api.get('/auth/check');
        if (response.data.success && response.data.authenticated && response.data.user) {
          setHasGoogleAccount(response.data.user.hasGoogleAccount || false);
        }
      } catch (error) {
        console.error('Error checking Google account:', error);
      }
    };
    if (user) {
      checkGoogleAccount();
    }
  }, [user]);

  // Load user profile with avatar
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await api.get('/users/me');
        if (response.data.success && response.data.user) {
          const avatarUrl = response.data.user.avatarUrl;
          if (avatarUrl) {
            // If avatar is a Google picture URL (starts with https://), use it as preview
            if (avatarUrl.startsWith('https://') && !avatarUrl.includes('/uploads/')) {
              setGooglePictureUrl(avatarUrl);
              setAvatarPreview(avatarUrl);
            } else {
              // Local avatar - construct full URL
              const fullUrl = avatarUrl.startsWith('http') 
                ? avatarUrl 
                : `${API_BASE_URL}${avatarUrl}`;
              setAvatarPreview(fullUrl);
            }
          }
        }
      } catch (error) {
        console.error('Error loading profile:', error);
      }
    };
    if (user) {
      loadProfile();
    }
  }, [user]);

  const handleAvatarFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setAvatarError('Por favor, seleciona uma imagem.');
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('A imagem é demasiado grande. Máximo: 5MB');
      return;
    }

    setAvatarFile(file);
    setAvatarError('');

    // Create preview and open crop modal
    const reader = new FileReader();
    reader.onloadend = () => {
      setCropImageSrc(reader.result);
      setShowCropModal(true);
    };
    reader.readAsDataURL(file);
  };

  const getGravatarUrl = (email, size = 200) => {
    if (!email) return null;
    const emailHash = CryptoJS.MD5(email.toLowerCase().trim()).toString();
    return `https://www.gravatar.com/avatar/${emailHash}?s=${size}&d=404`;
  };

  const handleImportGravatar = async () => {
    const userEmail = user?.email || userProfile?.email;
    if (!userEmail) {
      setAvatarError('Email necessário para importar do Gravatar');
      return;
    }

    const gravatarUrl = getGravatarUrl(userEmail, 400);
    if (!gravatarUrl) {
      setAvatarError('Erro ao gerar URL do Gravatar');
      return;
    }

    // Test if Gravatar exists
    try {
      const response = await fetch(gravatarUrl);
      if (!response.ok || response.status === 404) {
        setAvatarError('Gravatar não encontrado para este email. Regista-te em gravatar.com');
        return;
      }

      // Open crop modal with Gravatar image
      setCropImageSrc(gravatarUrl);
      setShowCropModal(true);
    } catch (error) {
      setAvatarError('Erro ao carregar Gravatar');
    }
  };

  const handleCropComplete = async (croppedImageBase64) => {
    try {
      // Convert base64 to blob
      const response = await fetch(croppedImageBase64);
      const blob = await response.blob();
      const file = new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
      
      setAvatarFile(file);
      setAvatarPreview(croppedImageBase64);
      setShowCropModal(false);
      setCropImageSrc(null);

      // Auto-upload after crop
      await handleUploadAvatar(file);
    } catch (error) {
      console.error('Error processing cropped image:', error);
      setAvatarError('Erro ao processar imagem cortada');
    }
  };

  const handleUseGooglePicture = async () => {
    if (!googlePictureUrl) return;

    // Open crop modal with Google picture
    setCropImageSrc(googlePictureUrl);
    setShowCropModal(true);
  };

  const handleUploadAvatar = async (fileToUpload = null) => {
    const file = fileToUpload || avatarFile;
    if (!file) {
      setAvatarError('Por favor, seleciona uma imagem.');
      return;
    }

    setIsUploadingAvatar(true);
    setAvatarError('');
    setAvatarSuccess('');

    try {
      const formData = new FormData();
      formData.append('avatar', file);

      const res = await api.put('/users/me', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.data.success) {
        setAvatarSuccess('Avatar atualizado com sucesso!');
        setAvatarFile(null);
        if (res.data.user?.avatarUrl) {
          const avatarUrl = res.data.user.avatarUrl;
          const fullUrl = avatarUrl.startsWith('http') 
            ? avatarUrl 
            : `${API_BASE_URL}${avatarUrl}`;
          setAvatarPreview(fullUrl);
        }
        await checkAuth();
      } else {
        setAvatarError(res.data.error?.message || 'Erro ao atualizar avatar');
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Erro ao atualizar avatar';
      setAvatarError(msg);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleLinkGoogle = async () => {
    try {
      setIsLinkingGoogle(true);
      setGoogleError('');
      setGoogleSuccess('');

      const res = await api.get('/auth/google');
      if (res.data.success && res.data.authUrl) {
        const FRONTEND_URL = window.location.origin;
        const linkCallbackUrl = `${FRONTEND_URL}/api/auth/google/link`;
        const authUrl = res.data.authUrl.replace(
          /redirect_uri=[^&]+/,
          `redirect_uri=${encodeURIComponent(linkCallbackUrl)}`
        );
        
        const width = 500;
        const height = 600;
        const left = (window.screen.width - width) / 2;
        const top = (window.screen.height - height) / 2;
        
        const popup = window.open(
          authUrl,
          'Google Auth',
          `width=${width},height=${height},left=${left},top=${top}`
        );

        const messageListener = async (event) => {
          if (event.origin !== window.location.origin) return;
          
          if (event.data.type === 'GOOGLE_LINK_CODE') {
            try {
              const linkRes = await api.post('/auth/google/link', { code: event.data.code });
              if (linkRes.data.success) {
                setGoogleSuccess('Conta Google associada com sucesso!');
                setHasGoogleAccount(true);
                // If Google picture is available, suggest it
                if (linkRes.data.googlePicture) {
                  setGooglePictureUrl(linkRes.data.googlePicture);
                  // Optionally auto-use Google picture if no avatar exists
                  if (!user?.avatarUrl && !userProfile?.avatarUrl) {
                    setAvatarPreview(linkRes.data.googlePicture);
                  }
                }
                await checkAuth();
                popup.close();
                window.removeEventListener('message', messageListener);
                setIsLinkingGoogle(false);
              } else {
                setGoogleError(linkRes.data.error?.message || 'Erro ao associar conta Google');
                popup.close();
                window.removeEventListener('message', messageListener);
                setIsLinkingGoogle(false);
              }
            } catch (err) {
              setGoogleError(err.response?.data?.error?.message || 'Erro ao associar conta Google');
              popup.close();
              window.removeEventListener('message', messageListener);
              setIsLinkingGoogle(false);
            }
          } else if (event.data.type === 'GOOGLE_LINK_ERROR') {
            setGoogleError(event.data.message || 'Erro ao associar conta Google');
            popup.close();
            window.removeEventListener('message', messageListener);
            setIsLinkingGoogle(false);
          }
        };

        window.addEventListener('message', messageListener);

        const checkClosed = setInterval(() => {
          if (popup.closed) {
            clearInterval(checkClosed);
            window.removeEventListener('message', messageListener);
            setIsLinkingGoogle(false);
          }
        }, 1000);
      } else {
        setGoogleError(res.data.error?.message || 'Erro ao iniciar autenticação Google');
        setIsLinkingGoogle(false);
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Erro ao associar conta Google';
      setGoogleError(msg);
      setIsLinkingGoogle(false);
    }
  };

  const handleUnlinkGoogle = async () => {
    if (!confirm('Tens a certeza que queres dissociar a conta Google? Vais precisar de usar email e password para entrar.')) {
      return;
    }

    try {
      setIsUnlinkingGoogle(true);
      setGoogleError('');
      setGoogleSuccess('');

      const res = await api.delete('/users/me/google');
      
      if (res.data.success) {
        setGoogleSuccess('Conta Google dissociada com sucesso!');
        setHasGoogleAccount(false);
        await checkAuth();
      } else {
        setGoogleError(res.data.error?.message || 'Erro ao dissociar conta Google');
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Erro ao dissociar conta Google';
      setGoogleError(msg);
    } finally {
      setIsUnlinkingGoogle(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (!newPassword || !confirmPassword) {
      setPasswordError('Todos os campos são obrigatórios');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('A nova password deve ter pelo menos 8 caracteres');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('As passwords não coincidem');
      return;
    }

    setIsChangingPassword(true);

    try {
      const res = await api.post('/users/me/password', {
        newPassword
      });

      if (res.data.success) {
        setPasswordSuccess('Email de confirmação enviado! Verifica a tua caixa de entrada para confirmar a alteração.');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setPasswordError(res.data.error?.message || 'Erro ao solicitar alteração de password');
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Erro ao solicitar alteração de password';
      setPasswordError(msg);
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleEmailChange = async (e) => {
    e.preventDefault();
    setEmailError('');
    setEmailSuccess('');

    if (!newEmail) {
      setEmailError('Novo email é obrigatório');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      setEmailError('Email inválido');
      return;
    }

    setIsChangingEmail(true);

    try {
      const res = await api.post('/users/me/email', {
        newEmail: newEmail.trim()
      });

      if (res.data.success) {
        setEmailSuccess('Email de confirmação enviado para o novo endereço! Verifica a tua caixa de entrada para confirmar a alteração.');
        setNewEmail('');
      } else {
        setEmailError(res.data.error?.message || 'Erro ao solicitar alteração de email');
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Erro ao solicitar alteração de email';
      setEmailError(msg);
    } finally {
      setIsChangingEmail(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Precisas de estar autenticado para aceder às definições.</p>
          <Button onClick={() => navigate('/')} className="bg-primary hover:bg-primary/90 text-primary-foreground">
            Ir para Login
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate('/')}
            className="mb-4 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Voltar
          </Button>
          <h1 className="text-3xl font-extrabold text-foreground">Definições</h1>
          <p className="text-muted-foreground mt-2">Gerir a tua conta e preferências</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="bg-muted border-border">
            <TabsTrigger value="password" className="text-muted-foreground data-[state=active]:text-foreground">
              <Lock className="h-4 w-4 mr-2" />
              Password
            </TabsTrigger>
            <TabsTrigger value="account" className="text-muted-foreground data-[state=active]:text-foreground">
              <User className="h-4 w-4 mr-2" />
              Conta
            </TabsTrigger>
            <TabsTrigger value="profile" className="text-muted-foreground data-[state=active]:text-foreground">
              <Shield className="h-4 w-4 mr-2" />
              Perfil
            </TabsTrigger>
          </TabsList>

          {/* Password Tab */}
          <TabsContent value="password">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground">Alterar Password</CardTitle>
                <CardDescription className="text-muted-foreground">
                  Altera a tua password para manter a conta segura. Receberás um email de confirmação.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePasswordChange} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="newPassword" className="text-foreground">
                      Nova Password
                    </Label>
                    <Input
                      id="newPassword"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                      minLength={8}
                    />
                    <p className="text-xs text-muted-foreground">Mínimo de 8 caracteres</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword" className="text-foreground">
                      Confirmar Nova Password
                    </Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                    />
                  </div>

                  {passwordError && (
                    <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                      <XCircle className="h-4 w-4" />
                      {passwordError}
                    </div>
                  )}

                  {passwordSuccess && (
                    <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/30 rounded-lg text-green-400 text-sm">
                      <CheckCircle2 className="h-4 w-4" />
                      {passwordSuccess}
                    </div>
                  )}

                  <Button
                    type="submit"
                    disabled={isChangingPassword}
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                  >
                    {isChangingPassword ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        A alterar...
                      </>
                    ) : (
                      'Alterar Password'
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Account Tab */}
          <TabsContent value="account">
            <div className="space-y-4">
              {/* Email Change */}
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-foreground">Alterar Email</CardTitle>
                  <CardDescription className="text-muted-foreground">
                    Altera o email da tua conta. Receberás um email de confirmação no novo endereço.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleEmailChange} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="currentEmail" className="text-foreground">
                        Email Atual
                      </Label>
                      <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg border border-border">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm text-foreground">{user?.email || userProfile?.email}</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="newEmail" className="text-foreground">
                        Novo Email
                      </Label>
                      <Input
                        id="newEmail"
                        type="email"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder="novo@email.com"
                        required
                      />
                    </div>


                    {emailError && (
                      <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                        <XCircle className="h-4 w-4" />
                        {emailError}
                      </div>
                    )}

                    {emailSuccess && (
                      <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/30 rounded-lg text-green-400 text-sm">
                        <CheckCircle2 className="h-4 w-4" />
                        {emailSuccess}
                      </div>
                    )}

                    <Button
                      type="submit"
                      disabled={isChangingEmail}
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      {isChangingEmail ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          A alterar...
                        </>
                      ) : (
                        'Alterar Email'
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {/* Google Account */}
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-foreground">Ligações de Conta</CardTitle>
                  <CardDescription className="text-muted-foreground">
                    Associa ou dissocia contas para facilitar o login
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className={`flex items-center justify-between p-4 bg-muted/50 rounded-lg border border-border`}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                        <svg className="w-6 h-6" viewBox="0 0 24 24">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                        </svg>
                      </div>
                      <div>
                        <p className="text-foreground font-medium">Google</p>
                        <p className="text-sm text-muted-foreground">
                          {hasGoogleAccount ? 'Conta associada' : 'Não associada'}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {hasGoogleAccount ? (
                        <Button 
                          variant="outline" 
                          onClick={handleUnlinkGoogle}
                          disabled={isUnlinkingGoogle}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          {isUnlinkingGoogle ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              A dissociar...
                            </>
                          ) : (
                            <>
                              <Trash2 className="h-4 w-4 mr-2" />
                              Dissociar
                            </>
                          )}
                        </Button>
                      ) : (
                        <Button 
                          variant="outline" 
                          onClick={handleLinkGoogle}
                          disabled={isLinkingGoogle}
                          className="text-foreground"
                        >
                          {isLinkingGoogle ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              A associar...
                            </>
                          ) : (
                            'Associar'
                          )}
                        </Button>
                      )}
                    </div>
                  </div>

                  {googleError && (
                    <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                      <XCircle className="h-4 w-4" />
                      {googleError}
                    </div>
                  )}

                  {googleSuccess && (
                    <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/30 rounded-lg text-green-400 text-sm">
                      <CheckCircle2 className="h-4 w-4" />
                      {googleSuccess}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <div className="space-y-4">
              {/* Avatar Upload */}
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-foreground">Foto de Perfil</CardTitle>
                  <CardDescription className="text-muted-foreground">
                    Atualiza a tua foto de perfil
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-6">
                    <Avatar className="h-24 w-24">
                      <AvatarImage src={avatarPreview || user?.avatarUrl || userProfile?.avatarUrl} />
                      <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-bold">
                        {(user?.username || userProfile?.username || user?.email || 'U').charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-3">
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => avatarInputRef.current?.click()}
                          disabled={isUploadingAvatar}
                          className="flex-1"
                        >
                          <Upload className="h-4 w-4 mr-2" />
                          Escolher Ficheiro
                        </Button>
                        {googlePictureUrl && !avatarPreview?.includes('/uploads/') && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={handleUseGooglePicture}
                            disabled={isUploadingAvatar}
                            className="flex-1"
                          >
                            <ImageIcon className="h-4 w-4 mr-2" />
                            Usar Foto do Google
                          </Button>
                        )}
                      </div>
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarFileChange}
                        className="hidden"
                      />
                      <p className="text-xs text-muted-foreground">
                        Formatos aceites: JPG, PNG, GIF, WebP. Máximo: 5MB
                      </p>
                    </div>
                  </div>

                  {avatarError && (
                    <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                      <XCircle className="h-4 w-4" />
                      {avatarError}
                    </div>
                  )}

                  {avatarSuccess && (
                    <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/30 rounded-lg text-green-400 text-sm">
                      <CheckCircle2 className="h-4 w-4" />
                      {avatarSuccess}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Profile Info */}
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-foreground">Informações do Perfil</CardTitle>
                  <CardDescription className="text-muted-foreground">
                    Visualiza as informações da tua conta
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-muted/50 rounded-lg border border-border">
                      <p className="text-sm text-muted-foreground mb-1">Nome de Utilizador</p>
                      <p className="text-foreground font-medium">{userProfile?.username || user?.username || 'N/A'}</p>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg border border-border">
                      <p className="text-sm text-muted-foreground mb-1">Email</p>
                      <p className="text-foreground font-medium">{user?.email || userProfile?.email || 'N/A'}</p>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg border border-border">
                      <p className="text-sm text-muted-foreground mb-1">Conta Google</p>
                      <p className="text-foreground font-medium">{hasGoogleAccount ? 'Associada' : 'Não associada'}</p>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg border border-border">
                      <p className="text-sm text-muted-foreground mb-1">Agente de Autoridade</p>
                      <p className="text-foreground font-medium">{user?.isAuthorityAgent ? 'Sim' : 'Não'}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Avatar Crop Modal */}
      <AvatarCropModal
        open={showCropModal}
        onClose={() => {
          setShowCropModal(false);
          setCropImageSrc(null);
          setAvatarFile(null);
        }}
        imageSrc={cropImageSrc}
        onCropComplete={handleCropComplete}
      />
    </div>
  );
}
