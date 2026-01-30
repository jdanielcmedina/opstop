-- Adicionar coluna position à tabela ads
-- position: 'sidebar' (1:1) ou 'feed' (1:3)
ALTER TABLE ads ADD COLUMN IF NOT EXISTS position VARCHAR(20) DEFAULT 'sidebar' CHECK (position IN ('sidebar', 'feed'));

CREATE INDEX IF NOT EXISTS idx_ads_position ON ads(position);
