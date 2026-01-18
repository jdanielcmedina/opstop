import React, { useState } from 'react';
import { Filter, SortAsc, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export default function AdvancedFilters({
  sortBy,
  onSortByChange,
  userLocation,
  iconOnly = false
}) {
  const [isOpen, setIsOpen] = useState(false);

  const sortOptions = [
    { value: 'recent', label: 'Mais Recentes', icon: SortAsc },
    { value: 'distance', label: 'Distância', icon: MapPin }
  ];

  return (
    <div className="relative">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
              {iconOnly ? (
            <button
              className="flex items-center justify-center p-2.5 rounded-full font-semibold text-sm transition-all duration-200 flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-primary/50 bg-muted text-muted-foreground border border-border hover:border-primary/30 hover:bg-muted/80 hover:text-foreground"
              title="Ordenar"
            >
              <Filter className="h-4 w-4" />
            </button>
          ) : (
            <Button
              variant="outline"
              className="flex items-center gap-2"
            >
              <Filter className="h-4 w-4" />
              <span className="hidden sm:inline">Ordenar</span>
              <span className="sm:hidden">Ordenar</span>
            </Button>
          )}
        </PopoverTrigger>
        <PopoverContent className="w-80 p-0" align="start">
          <Card className="border-0 shadow-none">
            <CardContent className="p-4 space-y-4">
              {/* Sort By */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-foreground">Ordenar por</label>
                <div className="flex gap-2">
                  {sortOptions.map((option) => {
                    const Icon = option.icon;
                    const isSelected = sortBy === option.value;
                    return (
                      <button
                        key={option.value}
                        onClick={() => {
                          onSortByChange(option.value);
                          setIsOpen(false);
                        }}
                        className={`
                          flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm
                          transition-colors border
                          ${
                            isSelected
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'
                          }
                        `}
                        disabled={option.value === 'distance' && !userLocation}
                        title={option.value === 'distance' && !userLocation ? 'Ativa a localização para ordenar por distância' : ''}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </PopoverContent>
      </Popover>
    </div>
  );
}
