import React from 'react';
import { Shield, AlertTriangle, Car, Radio, Construction, MoreHorizontal, CheckCircle2, Filter } from 'lucide-react';
import AdvancedFilters from './AdvancedFilters';

const CATEGORIES = [
  { id: 'all', label: 'Todos', icon: Filter, color: 'hsl(var(--primary))' },
  { id: 'stop', label: 'STOP', icon: Shield, color: '#ec4899' },
  { id: 'accident', label: 'Acidente', icon: AlertTriangle, color: '#f59e0b' },
  { id: 'roubados', label: 'Roubado', icon: Car, color: '#a855f7' },
  { id: 'condicionamentos', label: 'Trânsito', icon: Construction, color: '#eab308' },
  { id: 'radar', label: 'Radar', icon: Radio, color: 'hsl(var(--primary))' },
  { id: 'other', label: 'Outro', icon: MoreHorizontal, color: '#6b7280' },
  { id: 'verified', label: 'Verificados', icon: CheckCircle2, color: '#10b981' },
];

const chipBase =
  'flex items-center gap-1 px-2.5 py-1 rounded-full font-medium text-xs whitespace-nowrap transition-colors flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-primary/50';

export default function FilterBar({
  selectedCategory,
  onCategoryChange,
  sortBy,
  onSortByChange,
  userLocation,
  embedded = false,
}) {
  const renderChips = (extraClass = '') =>
    CATEGORIES.map((category) => {
      const Icon = category.icon;
      const isActive = selectedCategory === category.id;

      return (
        <button
          key={category.id}
          onClick={() => onCategoryChange(category.id)}
          className={`${chipBase} ${extraClass} ${
            isActive
              ? 'bg-primary text-primary-foreground border border-primary shadow-sm'
              : 'bg-muted/80 text-muted-foreground border border-border hover:border-primary/30 hover:text-foreground'
          }`}
        >
          <Icon
            className={`h-3 w-3 flex-shrink-0 ${isActive ? 'text-white' : ''}`}
            style={!isActive ? { color: category.color } : {}}
          />
          <span>{category.label}</span>
        </button>
      );
    });

  const sortControl =
    sortBy !== undefined ? (
      <AdvancedFilters
        sortBy={sortBy}
        onSortByChange={onSortByChange}
        userLocation={userLocation}
        iconOnly={true}
        compact
      />
    ) : null;

  return (
    <div
      className={
        embedded
          ? 'bg-transparent'
          : 'bg-background/95 border-b border-border/50 backdrop-blur-sm'
      }
    >
      <div className="max-w-[1600px] mx-auto px-3 sm:px-4 lg:px-6">
        {/* Desktop: wrap chips in one compact row */}
        <div className="hidden lg:flex items-center flex-wrap gap-1.5 py-1.5 justify-start">
          {renderChips()}
          {sortControl}
        </div>

        {/* Mobile: horizontal scroll */}
        <div className="lg:hidden">
          <div className="overflow-x-auto scrollbar-hide py-1.5 -mx-3 sm:-mx-4 px-3 sm:px-4 touch-pan-x">
            <div className="flex items-center gap-1.5 min-w-max">
              {renderChips('active:scale-95')}
              {sortControl}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
