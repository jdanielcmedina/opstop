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

export default function FilterBar({ 
  selectedCategory, 
  onCategoryChange,
  sortBy,
  onSortByChange,
  userLocation
}) {
  return (
    <div className="bg-background/95 border-b border-border/50 sticky top-16 z-40 backdrop-blur-sm lg:sticky lg:top-16">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Desktop: All buttons in one row */}
        <div className="hidden lg:flex items-center flex-wrap gap-2.5 lg:gap-3 py-4 justify-start overflow-visible px-1">
          {CATEGORIES.map((category) => {
            const Icon = category.icon;
            const isActive = selectedCategory === category.id;

            return (
              <button
                key={category.id}
                onClick={() => onCategoryChange(category.id)}
                className={`
                  flex items-center gap-2 px-4 py-2.5 rounded-full font-semibold text-sm whitespace-nowrap
                  transition-all duration-200 flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-primary/50
                  ${
                    isActive
                      ? 'bg-primary text-primary-foreground border-2 border-white/20 shadow-lg scale-105'
                      : 'bg-muted text-muted-foreground border border-border hover:border-primary/30 hover:scale-105 hover:text-foreground'
                  }
                `}
              >
                <Icon className={`h-4 w-4 flex-shrink-0 ${isActive ? 'text-white' : ''}`} style={!isActive ? { color: category.color } : {}} />
                <span>{category.label}</span>
              </button>
            );
          })}
          {sortBy !== undefined && (
            <AdvancedFilters
              sortBy={sortBy}
              onSortByChange={onSortByChange}
              userLocation={userLocation}
              iconOnly={true}
            />
          )}
        </div>

        {/* Mobile: Horizontal scroll with sort button */}
        <div className="lg:hidden relative">
          <div className="overflow-x-auto scrollbar-hide py-4 -mx-4 sm:-mx-6 px-4 sm:px-6 touch-pan-x">
            <div className="flex items-center gap-2.5 min-w-max">
              {CATEGORIES.map((category) => {
                const Icon = category.icon;
                const isActive = selectedCategory === category.id;

                return (
                  <button
                    key={category.id}
                    onClick={() => onCategoryChange(category.id)}
                    className={`
                      flex items-center gap-2 px-4 py-2.5 rounded-full font-semibold text-sm whitespace-nowrap
                      transition-all duration-200 flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-primary/50
                      ${
                        isActive
                          ? 'bg-primary text-primary-foreground border-2 border-white/20 shadow-lg scale-105'
                          : 'bg-muted text-muted-foreground border border-border active:scale-95'
                      }
                    `}
                  >
                    <Icon className={`h-4 w-4 flex-shrink-0 ${isActive ? 'text-white' : ''}`} style={!isActive ? { color: category.color } : {}} />
                    <span>{category.label}</span>
                  </button>
                );
              })}
              {sortBy !== undefined && (
                <AdvancedFilters
                  sortBy={sortBy}
                  onSortByChange={onSortByChange}
                  userLocation={userLocation}
                  iconOnly={true}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
