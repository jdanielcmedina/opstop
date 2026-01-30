-- SQL para tabela deleted_conversations
-- Tabela para rastrear conversas que o utilizador eliminou (para não reaparecerem)

-- Tabela deleted_conversations: conversas eliminadas por utilizador
CREATE TABLE IF NOT EXISTS deleted_conversations (
  id SERIAL PRIMARY KEY,
  userid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  otheruserid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  deletedat TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(userid, otheruserid)
);

CREATE INDEX IF NOT EXISTS idx_deleted_conversations_userid ON deleted_conversations(userid);
CREATE INDEX IF NOT EXISTS idx_deleted_conversations_otheruserid ON deleted_conversations(otheruserid);
CREATE INDEX IF NOT EXISTS idx_deleted_conversations_deletedat ON deleted_conversations(deletedat);
