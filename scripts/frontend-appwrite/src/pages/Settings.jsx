import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, Mail, User, Shield, Loader2, CheckCircle2, XCircle, Trash2, Upload, Image as ImageIcon, Camera, UserCircle, Download, AlertTriangle } from 'lucide-react';
import CryptoJS from 'crypto-js';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import AvatarCropModal from '@/components/common/AvatarCropModal';
import AlertModal from '@/components/common/AlertModal';
import ConfirmModal from '@/components/common/ConfirmModal';
import { useAppwriteAuth } from '@/hooks/useAppwriteAuth';
import { getCurrentUserProfile, updateUserProfile, linkGoogleAccount, unlinkGoogleAccount, changePassword, changeEmail, exportUserData, deleteUserAccount } from '@/services/appwriteProfile';
import { getFileUrl } from '@/config/appwrite';

export default function Settings() {
  const navigate = useNavigate();
  const { user, userProfile, checkAuth } = useAppwriteAuth();
  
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

  // Authority type and links
  const [authorityType, setAuthorityType] = useState('');
  const [website, setWebsite] = useState('');
  const [facebook, setFacebook] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  // Delete account
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState('');

  // Export data
  const [isExportingData, setIsExportingData] = useState(false);

  // Alert modal
  const [alertModal, setAlertModal] = useState({ open: false, title: '', message: '', type: 'info' });
  
  // Confirm modals
  const [showUnlinkGoogleConfirm, setShowUnlinkGoogleConfirm] = useState(false);
  const [showDeleteAccountConfirm1, setShowDeleteAccountConfirm1] = useState(false);
  const [showDeleteAccountConfirm2, setShowDeleteAccountConfirm2] = useState(false);

  // Check if user has Google account linked - use user data from useAppwriteAuth
  useEffect(() => {
    if (user) {
      setHasGoogleAccount(user.hasGoogleAccount || false);
    }
    
    // Check for OAuth error in URL
    const searchParams = new URLSearchParams(window.location.search);
    const errorParam = searchParams.get('error');
    if (errorParam) {
      try {
        const errorData = JSON.parse(decodeURIComponent(errorParam));
        setGoogleError(errorData.message || 'Erro ao associar conta Google');
        // Clean URL
        window.history.replaceState({}, '', window.location.pathname);
      } catch (parseError) {
        setGoogleError('Erro ao associar conta Google');
        window.history.replaceState({}, '', window.location.pathname);
      }
    }
  }, [user]);

  // Load user profile with avatar
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const result = await getCurrentUserProfile();
        if (result.success && result.user) {
          const userData = result.user;
          const avatarUrl = userData.avatarUrl;
          if (avatarUrl) {
            // If avatar is a Google picture URL (starts with https://), use it as preview
            if (avatarUrl.startsWith('https://') && !avatarUrl.includes('/storage/')) {
              setGooglePictureUrl(avatarUrl);
              setAvatarPreview(avatarUrl);
            } else {
              // Appwrite avatar - already full URL
              setAvatarPreview(avatarUrl);
            }
          }
          // Set authority type and links
          setAuthorityType(userData.authorityType || '');
          setWebsite(userData.website || '');
          setFacebook(userData.facebook || '');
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
      const result = await updateUserProfile({}, file);

      if (result.success) {
        setAvatarSuccess('Avatar atualizado com sucesso!');
        setAvatarFile(null);
        if (result.user?.avatarUrl) {
          setAvatarPreview(result.user.avatarUrl);
        }
        await checkAuth();
      } else {
        setAvatarError(result.error?.message || 'Erro ao atualizar avatar');
      }
    } catch (err) {
      const msg = err.message || 'Erro ao atualizar avatar';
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

      const result = await linkGoogleAccount();
      if (result.success) {
        // Appwrite handles the OAuth flow directly, will redirect back
        // No need for popup logic
        setGoogleSuccess('A redirecionar para autenticação Google...');
      } else {
        setGoogleError(result.error?.message || 'Erro ao associar conta Google');
        setIsLinkingGoogle(false);
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Erro ao associar conta Google';
      setGoogleError(msg);
      setIsLinkingGoogle(false);
    }
  };

  const handleUnlinkGoogle = async () => {
    setShowUnlinkGoogleConfirm(true);
  };

  const confirmUnlinkGoogle = async () => {
    try {
      setIsUnlinkingGoogle(true);
      setGoogleError('');
      setGoogleSuccess('');

      if (!user?.id) {
        setGoogleError('Utilizador não encontrado');
        return;
      }
      
      const result = await unlinkGoogleAccount(user.id);
      
      if (result.success) {
        setGoogleSuccess('Conta Google dissociada com sucesso!');
        setHasGoogleAccount(false);
        await checkAuth();
      } else {
        setGoogleError(result.error?.message || 'Erro ao dissociar conta Google');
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
      const result = await changePassword(newPassword);

      if (result.success) {
        setPasswordSuccess(result.message || 'Email de confirmação enviado! Verifica a tua caixa de entrada para confirmar a alteração.');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        setPasswordError(result.error?.message || 'Erro ao solicitar alteração de password');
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
      const result = await changeEmail(newEmail.trim());

      if (result.success) {
        setEmailSuccess(result.message || 'Email de confirmação enviado para o novo endereço! Verifica a tua caixa de entrada para confirmar a alteração.');
        setNewEmail('');
      } else {
        setEmailError(result.error?.message || 'Erro ao solicitar alteração de email');
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Erro ao solicitar alteração de email';
      setEmailError(msg);
    } finally {
      setIsChangingEmail(false);
    }
  };

  const handleUpdateProfileLinks = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    setIsUpdatingProfile(true);

    try {
      const updateData = {};
      if (user?.isAuthorityAgent) {
        updateData.authorityType = authorityType || null;
      }
      if (website !== undefined) {
        updateData.website = website.trim() || null;
      }
      if (facebook !== undefined) {
        updateData.facebook = facebook.trim() || null;
      }

      const result = await updateUserProfile(updateData);

      if (result.success) {
        setProfileSuccess('Perfil atualizado com sucesso!');
        await checkAuth();
      } else {
        setProfileError(result.error?.message || 'Erro ao atualizar perfil');
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Erro ao atualizar perfil';
      setProfileError(msg);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleExportData = async () => {
    setIsExportingData(true);
    try {
      if (!user?.id) {
        setAlertModal({ open: true, title: 'Erro', message: 'Utilizador não encontrado', type: 'error' });
        return;
      }
      
      const result = await exportUserData(user.id);
      
      if (result.success) {
        // Create blob URL and download
        const blob = new Blob([result.data], { type: 'text/html' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `dados_utilizador_${user?.id || 'user'}_${Date.now()}.html`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      } else {
        throw new Error(result.error?.message || 'Erro ao exportar dados');
      }
    } catch (err) {
      console.error('Error exporting data:', err);
      setAlertModal({ open: true, title: 'Erro', message: 'Erro ao exportar dados. Tenta novamente.', type: 'error' });
    } finally {
      setIsExportingData(false);
    }
  };

  const handleDeleteAccount = async () => {
    setShowDeleteAccountConfirm1(true);
  };

  const confirmDeleteAccount1 = async () => {
    setShowDeleteAccountConfirm1(false);
    setShowDeleteAccountConfirm2(true);
  };

  const confirmDeleteAccount2 = async () => {
    setIsDeletingAccount(true);
    setDeleteAccountError('');

    try {
      if (!user?.id) {
        setDeleteAccountError('Utilizador não encontrado');
        return;
      }
      
      const result = await deleteUserAccount(user.id);

      if (result.success) {
        // Show success modal and redirect
        setAlertModal({ 
          open: true, 
          title: 'Sucesso', 
          message: 'Conta eliminada com sucesso.', 
          type: 'success',
          onClose: () => window.location.href = '/'
        });
      } else {
        setDeleteAccountError(result.error?.message || 'Erro ao eliminar conta');
      }
    } catch (err) {
      const msg = err.response?.data?.error?.message || err.message || 'Erro ao eliminar conta';
      setDeleteAccountError(msg);
    } finally {
      setIsDeletingAccount(false);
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

        <div className="space-y-6">
          {/* 1. Foto de Perfil (primeiro) */}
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
                    {googlePictureUrl && !avatarPreview?.includes('/storage/') && (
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

          {/* 2. Informações do Perfil */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">Informações do Perfil</CardTitle>
              <CardDescription className="text-muted-foreground">
                Visualiza e atualiza as informações da tua conta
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

              {/* Authority Type, Website, Facebook Form */}
              <form onSubmit={handleUpdateProfileLinks} className="space-y-4 mt-6 pt-6 border-t border-border">
                {user?.isAuthorityAgent && (
                  <div className="space-y-2">
                    <Label htmlFor="authorityType" className="text-foreground">
                      Tipo de Autoridade *
                    </Label>
                    <select
                      id="authorityType"
                      value={authorityType}
                      onChange={(e) => setAuthorityType(e.target.value)}
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                    >
                      <option value="">Selecione o tipo</option>
                      <option value="GNR">GNR</option>
                      <option value="PSP">PSP</option>
                      <option value="PJ">PJ</option>
                    </select>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="website" className="text-foreground">
                    Website
                  </Label>
                  <Input
                    id="website"
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://exemplo.com"
                    className="bg-background border-border text-foreground"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="facebook" className="text-foreground">
                    Facebook
                  </Label>
                  <Input
                    id="facebook"
                    type="url"
                    value={facebook}
                    onChange={(e) => setFacebook(e.target.value)}
                    placeholder="https://facebook.com/seu-perfil"
                    className="bg-background border-border text-foreground"
                  />
                </div>

                {profileError && (
                  <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                    <XCircle className="h-4 w-4" />
                    {profileError}
                  </div>
                )}

                {profileSuccess && (
                  <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/30 rounded-lg text-green-400 text-sm">
                    <CheckCircle2 className="h-4 w-4" />
                    {profileSuccess}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={isUpdatingProfile}
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  {isUpdatingProfile ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      A atualizar...
                    </>
                  ) : (
                    'Atualizar Perfil'
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* 3. Ligações de Conta */}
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

          {/* 4. Alterar Email */}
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

          {/* 5. Alterar Password */}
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

          {/* 6. Extrair Dados */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-foreground">Extrair Dados</CardTitle>
              <CardDescription className="text-muted-foreground">
                Descarrega todos os teus dados em formato HTML
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                type="button"
                variant="outline"
                onClick={handleExportData}
                disabled={isExportingData}
                className="w-full"
              >
                {isExportingData ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    A exportar...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Descarregar Dados (HTML)
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* 7. Eliminar Conta (último) */}
          <Card className="bg-card border-border border-red-500/30">
            <CardHeader>
              <CardTitle className="text-foreground text-red-500">Eliminar Conta</CardTitle>
              <CardDescription className="text-muted-foreground">
                Esta ação é irreversível. Todos os teus dados serão anonimizados.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-red-500" />
                  <p className="text-sm text-foreground">
                    <strong>Atenção:</strong> Ao eliminar a tua conta, todos os teus dados pessoais serão anonimizados e não poderás recuperar o acesso.
                  </p>
                </div>

                {deleteAccountError && (
                  <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
                    <XCircle className="h-4 w-4" />
                    {deleteAccountError}
                  </div>
                )}

                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleDeleteAccount}
                  disabled={isDeletingAccount}
                  className="w-full"
                >
                  {isDeletingAccount ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      A eliminar...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4 mr-2" />
                      Eliminar Conta
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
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

      {/* Alert Modal */}
      <AlertModal
        open={alertModal.open}
        onClose={() => {
          setAlertModal({ ...alertModal, open: false });
          if (alertModal.onClose) {
            alertModal.onClose();
          }
        }}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
      />

      {/* Unlink Google Confirmation Modal */}
      <ConfirmModal
        open={showUnlinkGoogleConfirm}
        onClose={() => setShowUnlinkGoogleConfirm(false)}
        onConfirm={confirmUnlinkGoogle}
        title="Dissociar Conta Google"
        message="Tens a certeza que queres dissociar a conta Google? Vais precisar de usar email e password para entrar."
        confirmText="Dissociar"
        cancelText="Cancelar"
        variant="default"
      />

      {/* Delete Account Confirmation Modal 1 */}
      <ConfirmModal
        open={showDeleteAccountConfirm1}
        onClose={() => setShowDeleteAccountConfirm1(false)}
        onConfirm={confirmDeleteAccount1}
        title="Eliminar Conta"
        message="Tens a certeza que queres eliminar a tua conta? Esta ação é irreversível e todos os teus dados serão anonimizados."
        confirmText="Continuar"
        cancelText="Cancelar"
        variant="destructive"
      />

      {/* Delete Account Confirmation Modal 2 */}
      <ConfirmModal
        open={showDeleteAccountConfirm2}
        onClose={() => setShowDeleteAccountConfirm2(false)}
        onConfirm={confirmDeleteAccount2}
        title="Última Confirmação"
        message="Última confirmação: tens a certeza absoluta? Esta ação não pode ser desfeita."
        confirmText="Eliminar Conta"
        cancelText="Cancelar"
        variant="destructive"
      />
    </div>
  );
}
