// API Configuration
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Categories with colors
export const CATEGORIES = {
  all: { label: 'Todos', color: '#6b7280' },
  stop: { label: 'Operações', color: '#dc2626' },
  accident: { label: 'Acidentes', color: '#f59e0b' },
  roubados: { label: 'Roubados', color: '#3b82f6' },
  condicionamentos: { label: 'Condicionamentos', color: '#a855f7' },
  other: { label: 'Outros', color: '#6b7280' }
};

// Storage keys
export const STORAGE_KEYS = {
  TOKEN: 'opstop_token',
  USER: 'opstop_user',
  THEME: 'opstop_theme',
  VIEW_MODE: 'opstop_view_mode'
};

// User levels (must match backend)
export const LEVELS = [
  { name: 'Novato', minPoints: 0, color: '#6b7280' },
  { name: 'Membro', minPoints: 50, color: '#3b82f6' },
  { name: 'Ativo', minPoints: 150, color: '#10b981' },
  { name: 'Experiente', minPoints: 300, color: '#f59e0b' },
  { name: 'Veterano', minPoints: 500, color: '#8b5cf6' },
  { name: 'Lenda', minPoints: 1000, color: '#ef4444' }
];

