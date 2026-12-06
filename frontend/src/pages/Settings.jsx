import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Mail, Loader2, CheckCircle2, Trash2, Upload, Camera, Crown } from 'lucide-react';
import { PREMIUM_ENABLED } from '@/config/features';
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
import { AGE_BRACKETS, DISTRICTS, GENDERS, VEHICLE_TYPES } from '@/utils/profileOptions';

export default function Settings() {
  const navigate = useNavigate();
  const { user, userProfile, checkAuth, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');

  const [newEmail, setNewEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [emailSuccess, setEmailSuccess] = useState('');
  const [isChangingEmail, setIsChangingEmail] = useState(false);

  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarError, setAvatarError] = useState('');
  const [avatarSuccess, setAvatarSuccess] = useState('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState(null);
  const [showCropModal, setShowCropModal] = useState(false);
  const avatarInputRef = useRef(null);

  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [gender, setGender] = useState('prefer_not_to_say');
  const [ageBracket, setAgeBracket] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [district, setDistrict] = useState('');
  const [city, setCity] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await api.get('/users/me');
        if (response.data.success && response.data.user) {
          const u = response.data.user;
          const avatarUrl = u.avatarUrl;
          if (avatarUrl) {
            const fullUrl = avatarUrl.startsWith('http')
              ? avatarUrl
              : `${API_BASE_URL}${avatarUrl}`;
            setAvatarPreview(fullUrl);
          }
          setGender(u.gender || 'prefer_not_to_say');
          setAgeBracket(u.age_bracket || '');
          setVehicleType(u.vehicle_type || '');
          setDistrict(u.residence_district || '');
          setCity(u.city || u.concelho || '');
        }
      } catch (error) {
        console.error('Error loading profile:', error);
      }
    };
    if (user) loadProfile();
  }, [user]);

  const handleAvatarFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAvatarError('Por favor, seleciona uma imagem.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('A imagem é demasiado grande. Máximo: 5MB');
      return;
    }
    setAvatarFile(file);
    setAvatarError('');
    const reader = new FileReader();
    reader.onloadend = () => {
      setCropImageSrc(reader.result);
      setShowCropModal(true);
    };
    reader.readAsDataURL(file);
  };

  const handleCropComplete = async (croppedImageBase64) => {
    try {
      const response = await fetch(croppedImageBase64);
      const blob = await response.blob();
      const file = new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
      setAvatarFile(file);
      setAvatarPreview(croppedImageBase64);
      setShowCropModal(false);
      setCropImageSrc(null);
      await handleUploadAvatar(file);
    } catch (error) {
      setAvatarError('Erro ao processar imagem cortada');
    }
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
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data.success) {
        setAvatarSuccess('Avatar atualizado com sucesso!');
        setAvatarFile(null);
        if (res.data.user?.avatarUrl) {
          const avatarUrl = res.data.user.avatarUrl;
          const fullUrl = avatarUrl.startsWith('http') ? avatarUrl : `${API_BASE_URL}${avatarUrl}`;
          setAvatarPreview(fullUrl);
        }
        await checkAuth();
      } else {
        setAvatarError(res.data.error?.message || 'Erro ao atualizar avatar');
      }
    } catch (err) {
      setAvatarError(err.response?.data?.error?.message || err.message || 'Erro ao atualizar avatar');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleEmailChange = async (e) => {
    e.preventDefault();
    setEmailError('');
    setEmailSuccess('');
    const trimmed = newEmail.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setEmailError('Introduz um email válido.');
      return;
    }
    setIsChangingEmail(true);
    try {
      const res = await api.post('/auth/magic-link', {
        email: trimmed,
        mode: 'login',
      });
      if (res.data.success) {
        setEmailSuccess('Para alterares o email de acesso, usa o magic link no novo email após contactares o suporte, ou regista uma nova conta. Enviámos um link se a conta já existir.');
      } else {
        setEmailError(res.data.error?.message || 'Não foi possível processar o pedido.');
      }
    } catch (err) {
      setEmailError(err.response?.data?.error?.message || err.message || 'Erro ao processar pedido');
    } finally {
      setIsChangingEmail(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'ELIMINAR') {
      setDeleteError('Escreve ELIMINAR para confirmar.');
      return;
    }
    setIsDeleting(true);
    setDeleteError('');
    try {
      await api.delete('/users/me');
      await logout?.();
      localStorage.removeItem('token');
      localStorage.removeItem('opstop_token');
      navigate('/');
    } catch (err) {
      setDeleteError(err.response?.data?.error?.message || 'Erro ao eliminar conta');
    } finally {
      setIsDeleting(false);
    }
  };

  const displayName = userProfile?.username || user?.username || user?.email?.split('@')[0] || 'Utilizador';
  const plan = (userProfile?.subscription_status || user?.subscription_status || 'free').toLowerCase();

  if (!user) return null;

  return (
    <div className="min-h-[100dvh] bg-background pb-24 max-w-3xl mx-auto w-full">
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b border-border safe-area-top">
        <div className="px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-bold">Definições</h1>
        </div>
      </header>

      <div className="px-4 pt-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className={`grid w-full mb-4 ${PREMIUM_ENABLED ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <TabsTrigger value="profile">Perfil</TabsTrigger>
            <TabsTrigger value="account">Conta</TabsTrigger>
            {PREMIUM_ENABLED && <TabsTrigger value="plan">Plano</TabsTrigger>}
          </TabsList>

          <TabsContent value="profile" className="space-y-4">
            <Card className="border-border/60 shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Fotografia</CardTitle>
                <CardDescription>Atualiza o teu avatar</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={avatarPreview} />
                    <AvatarFallback className="bg-primary text-primary-foreground text-xl font-bold">
                      {displayName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col gap-2">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAvatarFileChange}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => avatarInputRef.current?.click()}
                      disabled={isUploadingAvatar}
                    >
                      {isUploadingAvatar ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4 mr-2" />}
                      Escolher foto
                    </Button>
                    {avatarFile && (
                      <Button size="sm" onClick={() => handleUploadAvatar()} disabled={isUploadingAvatar}>
                        <Upload className="h-4 w-4 mr-2" /> Enviar
                      </Button>
                    )}
                  </div>
                </div>
                {avatarError && <p className="text-sm text-destructive">{avatarError}</p>}
                {avatarSuccess && (
                  <p className="text-sm text-accent flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4" /> {avatarSuccess}
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/60 shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Dados do condutor</CardTitle>
                <CardDescription>Distrito, veículo, faixa etária e género</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Distrito</Label>
                    <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={district} onChange={(e) => setDistrict(e.target.value)}>
                      <option value="">—</option>
                      {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Cidade / concelho</Label>
                    <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Cidade" />
                  </div>
                  <div className="space-y-1">
                    <Label>Sexo</Label>
                    <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={gender} onChange={(e) => setGender(e.target.value)}>
                      {GENDERS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>Faixa etária</Label>
                    <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={ageBracket} onChange={(e) => setAgeBracket(e.target.value)}>
                      <option value="">—</option>
                      {AGE_BRACKETS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Tipo de veículo</Label>
                    <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm" value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}>
                      <option value="">—</option>
                      {VEHICLE_TYPES.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                    </select>
                  </div>
                </div>
                {profileErr && <p className="text-sm text-destructive">{profileErr}</p>}
                {profileMsg && <p className="text-sm text-accent">{profileMsg}</p>}
                <Button
                  className="w-full"
                  disabled={profileSaving}
                  onClick={async () => {
                    setProfileSaving(true);
                    setProfileErr('');
                    setProfileMsg('');
                    try {
                      await api.put('/users/me', {
                        gender,
                        age_bracket: ageBracket,
                        vehicle_type: vehicleType,
                        residence_district: district,
                        city,
                        concelho: city,
                      });
                      setProfileMsg('Perfil atualizado.');
                      await checkAuth?.();
                    } catch (err) {
                      setProfileErr(err.response?.data?.error || err.message || 'Erro ao guardar');
                    } finally {
                      setProfileSaving(false);
                    }
                  }}
                >
                  {profileSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Guardar dados'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="account" className="space-y-4">
            <Card className="border-border/60 shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Acesso</CardTitle>
                <CardDescription>
                  A OPSTOP usa apenas magic link por email — sem password e sem Google.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>
                  Email atual: <span className="text-foreground font-medium">{user.email}</span>
                </p>
                <p>
                  A sessão permanece ativa durante meses (renovada automaticamente enquanto usas a app). O magic link de entrada expira em 15 minutos.
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/60 shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Email de login</CardTitle>
                <CardDescription>Pedidos de acesso por magic link</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleEmailChange} className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="newEmail">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="newEmail"
                        type="email"
                        className="pl-10"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                        placeholder={user.email}
                      />
                    </div>
                  </div>
                  {emailError && <p className="text-sm text-destructive">{emailError}</p>}
                  {emailSuccess && <p className="text-sm text-accent">{emailSuccess}</p>}
                  <Button type="submit" disabled={isChangingEmail} className="w-full">
                    {isChangingEmail ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Pedir link de acesso'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card className="border-destructive/40 shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-destructive">Zona de perigo</CardTitle>
                <CardDescription>Eliminar permanentemente a conta e dados associados</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  value={deleteConfirm}
                  onChange={(e) => setDeleteConfirm(e.target.value)}
                  placeholder='Escreve ELIMINAR'
                />
                {deleteError && <p className="text-sm text-destructive">{deleteError}</p>}
                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={handleDeleteAccount}
                  disabled={isDeleting}
                >
                  {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Trash2 className="h-4 w-4 mr-2" /> Eliminar conta</>}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {PREMIUM_ENABLED && (
            <TabsContent value="plan" className="space-y-4">
              <Card className="border-border/60 shadow-none">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Crown className="h-4 w-4 text-primary" /> Plano atual
                  </CardTitle>
                  <CardDescription>
                    Estás no plano <span className="text-foreground font-semibold uppercase">{plan}</span>
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild className="w-full">
                    <Link to="/subscription">Ver planos Premium</Link>
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>

      <AvatarCropModal
        open={showCropModal}
        onClose={() => setShowCropModal(false)}
        imageSrc={cropImageSrc}
        onCropComplete={handleCropComplete}
      />
    </div>
  );
}
