import React from 'react';
import { Badge } from "@/components/ui/badge";
import { Star, Award } from 'lucide-react';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";

const REPUTATION_LEVELS = {
  novato: { label: 'Novato', color: 'bg-slate-500', textColor: 'text-slate-300', min: 0, max: 99 },
  bronze: { label: 'Bronze', color: 'bg-amber-700', textColor: 'text-amber-300', min: 100, max: 249 },
  prata: { label: 'Prata', color: 'bg-slate-400', textColor: 'text-slate-200', min: 250, max: 499 },
  ouro: { label: 'Ouro', color: 'bg-yellow-500', textColor: 'text-yellow-200', min: 500, max: 999 },
  platina: { label: 'Platina', color: 'bg-cyan-400', textColor: 'text-cyan-200', min: 1000, max: 2499 },
  diamante: { label: 'Diamante', color: 'bg-purple-500', textColor: 'text-purple-200', min: 2500, max: Infinity }
};

export default function ReputationBadge({ reputationScore, reputationLevel, size = 'sm', showScore = true }) {
  const score = reputationScore || 0;
  
  // Calculate level based on score
  let level = REPUTATION_LEVELS.novato;
  if (reputationLevel) {
    level = REPUTATION_LEVELS[reputationLevel] || REPUTATION_LEVELS.novato;
  } else {
    // Auto-calculate level from score
    if (score >= 2500) level = REPUTATION_LEVELS.diamante;
    else if (score >= 1000) level = REPUTATION_LEVELS.platina;
    else if (score >= 500) level = REPUTATION_LEVELS.ouro;
    else if (score >= 250) level = REPUTATION_LEVELS.prata;
    else if (score >= 100) level = REPUTATION_LEVELS.bronze;
  }
  
  return (
    <HoverCard>
      <HoverCardTrigger asChild>
        <Badge 
          className={`${level.color} text-white border-0 cursor-pointer flex items-center gap-1 ${
            size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-3 py-1'
          }`}
        >
          <Star className={size === 'sm' ? 'h-3 w-3' : 'h-4 w-4'} fill="currentColor" />
          {showScore && <span className="font-bold">{score}</span>}
        </Badge>
      </HoverCardTrigger>
      <HoverCardContent className="bg-slate-900 border-slate-800 text-white w-64">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Award className={`h-5 w-5 ${level.textColor}`} />
            <span className="font-semibold">{level.label}</span>
          </div>
          <div className="text-sm text-slate-400">
            <p className="mb-2">Pontuação de Reputação: <span className="text-white font-bold">{score}</span></p>
            <div className="space-y-1 text-xs">
              <p>• Posts validados: +10 pontos</p>
              <p>• Posts invalidados: -5 pontos</p>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-800">
            <p className="text-xs text-slate-500">
              Próximo nível: {Object.values(REPUTATION_LEVELS).find(l => l.min > score)?.label || 'Máximo'}
            </p>
          </div>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}
