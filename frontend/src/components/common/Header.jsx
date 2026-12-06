import React from 'react';
import { RefreshCw, List, Map as MapIcon, Sun, Moon, MessageCircle, Shield } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { API_BASE_URL } from '@/config/api';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function Header({ user, userProfile, viewMode, onViewModeChange, onRefresh, onLogout, onViewProfile }) {
  const { theme, toggleTheme, isDark } = useTheme();
  // Merge user and userProfile for easier access
  const mergedUser = user ? { ...user, ...userProfile } : userProfile;
  // Check if user is authenticated (has id or email)
  const isAuthenticated = mergedUser && ((mergedUser.id || mergedUser.$id) || mergedUser.email);
  const role = (mergedUser?.role || '').toLowerCase();
  const isStaff = role === 'admin' || role === 'moderator';
  const username = mergedUser?.username || mergedUser?.name || mergedUser?.email?.split('@')[0] || 'U';
  // Construct avatar URL - if it's a local upload, add API_BASE_URL prefix
  const avatarUrl = mergedUser?.avatarUrl 
    ? (mergedUser.avatarUrl.startsWith('http') || mergedUser.avatarUrl.startsWith('https'))
      ? mergedUser.avatarUrl
      : `${API_BASE_URL}${mergedUser.avatarUrl}`
    : null;

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border/50 w-full max-w-full safe-area-top">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex items-center justify-between h-14 sm:h-16">
          {/* Logo */}
          <div className="flex items-center gap-3 cursor-pointer">
            <div className="bg-primary text-primary-foreground rounded-md px-2 py-1 font-extrabold text-sm brand-logo">
              OP
            </div>
            <span className="text-lg sm:text-xl font-extrabold text-foreground tracking-tight brand-logo">OPSTOP</span>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 hover:bg-muted rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50"
              title={isDark ? 'Modo claro' : 'Modo escuro'}
            >
              {isDark ? (
                <Sun className="h-5 w-5 text-foreground/70" />
              ) : (
                <Moon className="h-5 w-5 text-foreground/70" />
              )}
            </button>

            {/* Refresh */}
            <button
              onClick={onRefresh}
              className="hidden sm:flex p-2 hover:bg-muted rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50"
              title="Atualizar"
            >
              <RefreshCw className="h-5 w-5 text-muted-foreground" />
            </button>

            {isAuthenticated && (
              <button
                onClick={() => window.location.href = '/messages'}
                className="relative p-2 hover:bg-muted rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50"
                title="Mensagens"
              >
                <MessageCircle className="h-5 w-5 text-muted-foreground" />
              </button>
            )}

            {/* View Switcher - Desktop */}
            <div className="hidden sm:flex items-center bg-muted rounded-lg p-1 gap-1 shadow-sm border border-border/50">
              <button
                onClick={() => onViewModeChange && onViewModeChange('feed')}
                className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                  viewMode === 'feed'
                    ? 'bg-background text-foreground shadow-md border border-border/50'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                <List className="h-4 w-4" />
                <span className="hidden lg:inline">FEED</span>
              </button>
              <button
                onClick={() => onViewModeChange && onViewModeChange('map')}
                className={`flex items-center gap-2 px-4 py-2 rounded-md transition-all font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                  viewMode === 'map'
                    ? 'bg-background text-foreground shadow-md border border-border/50'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                <MapIcon className="h-4 w-4" />
                <span className="hidden lg:inline">MAPA</span>
              </button>
            </div>
            
            {/* Mobile View Switcher - Icon only */}
            <div className="sm:hidden flex items-center bg-muted rounded-lg p-1 gap-1 shadow-sm border border-border/50">
              <button
                onClick={() => onViewModeChange && onViewModeChange('feed')}
                className={`p-2 rounded-md transition-all focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                  viewMode === 'feed'
                    ? 'bg-background text-foreground shadow-md'
                    : 'text-muted-foreground'
                }`}
                title="Feed"
              >
                <List className="h-5 w-5" />
              </button>
              <button
                onClick={() => onViewModeChange && onViewModeChange('map')}
                className={`p-2 rounded-md transition-all focus:outline-none focus:ring-2 focus:ring-primary/50 ${
                  viewMode === 'map'
                    ? 'bg-background text-foreground shadow-md'
                    : 'text-muted-foreground'
                }`}
                title="Mapa"
              >
                <MapIcon className="h-5 w-5" />
              </button>
            </div>

            {/* User Section */}
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 p-1 hover:bg-muted rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={avatarUrl} />
                      <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                        {username.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-popover border-border">
                    <DropdownMenuItem 
                    className="text-foreground cursor-pointer focus:bg-muted"
                    onClick={() => onViewProfile && onViewProfile(mergedUser?.email, mergedUser?.id)}
                  >
                    Perfil
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    className="text-foreground cursor-pointer focus:bg-muted"
                    onClick={() => window.location.href = '/messages'}
                  >
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Mensagens
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    className="text-foreground cursor-pointer focus:bg-muted"
                    onClick={() => window.location.href = '/settings'}
                  >
                    Definições
                  </DropdownMenuItem>
                  {isStaff && (
                    <DropdownMenuItem
                      className="text-foreground cursor-pointer focus:bg-muted"
                      onClick={() => window.location.href = '/admin'}
                    >
                      <Shield className="h-4 w-4 mr-2" />
                      Painel Admin
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem 
                    className="text-foreground cursor-pointer focus:bg-muted"
                    onClick={() => window.location.href = '/support'}
                  >
                    Suporte / Tickets
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    className="text-foreground cursor-pointer focus:bg-muted"
                    onClick={() => window.location.href = '/subscription'}
                  >
                    Planos Premium
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    className="text-destructive cursor-pointer focus:bg-destructive/10" 
                    onClick={onLogout}
                  >
                    Sair
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <button 
                onClick={() => window.location.href = '/login'}
                className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                Entrar
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
