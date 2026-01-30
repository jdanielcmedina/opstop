-- SQL para sistema de pontos e melhorias na publicidade
-- Sistema de pontos com histórico de atividades

-- Tabela user_points_activity: histórico de ganhos/perdas de pontos
CREATE TABLE IF NOT EXISTS user_points_activity (
  id SERIAL PRIMARY KEY,
  userid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actiontype VARCHAR(50) NOT NULL, -- 'post_created', 'comment_created', 'reaction_given', 'media_uploaded', 'post_moderated', 'comment_moderated'
  targettype VARCHAR(20), -- 'post', 'comment', 'reaction', 'media'
  targetid INTEGER, -- ID do post, comentário, etc.
  points INTEGER NOT NULL, -- Positivo para ganhos, negativo para perdas
  reason TEXT, -- Motivo da perda (ex: "Publicação moderada")
  createdat TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_points_activity_userid ON user_points_activity(userid);
CREATE INDEX IF NOT EXISTS idx_user_points_activity_actiontype ON user_points_activity(actiontype);
CREATE INDEX IF NOT EXISTS idx_user_points_activity_target ON user_points_activity(targettype, targetid);
CREATE INDEX IF NOT EXISTS idx_user_points_activity_createdat ON user_points_activity(createdat);

-- Adicionar colunas na tabela ads: tipo (nacional/local) e contador de impressões
ALTER TABLE ads ADD COLUMN IF NOT EXISTS adtype VARCHAR(20) DEFAULT 'nacional' CHECK (adtype IN ('nacional', 'local'));
ALTER TABLE ads ADD COLUMN IF NOT EXISTS impressions INTEGER DEFAULT 0;
ALTER TABLE ads ADD COLUMN IF NOT EXISTS district VARCHAR(100); -- Para publicidade local

CREATE INDEX IF NOT EXISTS idx_ads_adtype ON ads(adtype);
CREATE INDEX IF NOT EXISTS idx_ads_district ON ads(district);
CREATE INDEX IF NOT EXISTS idx_ads_impressions ON ads(impressions);

-- Função para calcular nível baseado em pontos
CREATE OR REPLACE FUNCTION calculate_level(points INTEGER)
RETURNS VARCHAR(20) AS $$
BEGIN
  IF points >= 5000 THEN
    RETURN 'mestre';
  ELSIF points >= 2000 THEN
    RETURN 'expert';
  ELSIF points >= 1000 THEN
    RETURN 'experiente';
  ELSIF points >= 500 THEN
    RETURN 'avançado';
  ELSIF points >= 200 THEN
    RETURN 'intermédio';
  ELSIF points >= 100 THEN
    RETURN 'iniciante';
  ELSE
    RETURN 'novato';
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Função para atualizar pontos e nível do utilizador
CREATE OR REPLACE FUNCTION update_user_points(
  p_userid INTEGER,
  p_points INTEGER,
  p_actiontype VARCHAR(50),
  p_targettype VARCHAR(20) DEFAULT NULL,
  p_targetid INTEGER DEFAULT NULL,
  p_reason TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
  new_points INTEGER;
  new_level VARCHAR(20);
BEGIN
  -- Atualizar pontos do utilizador
  UPDATE users 
  SET points = points + p_points,
      level = calculate_level(points + p_points),
      updatedat = NOW()
  WHERE id = p_userid
  RETURNING points INTO new_points;
  
  -- Registar atividade
  INSERT INTO user_points_activity (userid, actiontype, targettype, targetid, points, reason, createdat)
  VALUES (p_userid, p_actiontype, p_targettype, p_targetid, p_points, p_reason, NOW());
END;
$$ LANGUAGE plpgsql;

-- Atualizar nível de todos os utilizadores baseado nos pontos atuais
UPDATE users SET level = calculate_level(points) WHERE level IS NULL OR level != calculate_level(points);
