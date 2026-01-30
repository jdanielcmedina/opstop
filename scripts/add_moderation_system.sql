-- SQL para sistema de moderação OpStop
-- Tabelas para moderadores e ações de moderação

-- Tabela moderators: associar utilizadores a distritos como moderadores
CREATE TABLE IF NOT EXISTS moderators (
  id SERIAL PRIMARY KEY,
  userid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  district VARCHAR(100) NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(userid, district)
);

CREATE INDEX IF NOT EXISTS idx_moderators_userid ON moderators(userid);
CREATE INDEX IF NOT EXISTS idx_moderators_district ON moderators(district);

-- Tabela moderation_actions: histórico de ações de moderação
CREATE TABLE IF NOT EXISTS moderation_actions (
  id SERIAL PRIMARY KEY,
  moderatorid INTEGER NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  targettype VARCHAR(20) NOT NULL CHECK (targettype IN ('post', 'comment')),
  targetid INTEGER NOT NULL,
  reason TEXT NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_moderation_actions_moderatorid ON moderation_actions(moderatorid);
CREATE INDEX IF NOT EXISTS idx_moderation_actions_target ON moderation_actions(targettype, targetid);
CREATE INDEX IF NOT EXISTS idx_moderation_actions_createdat ON moderation_actions(createdat);
