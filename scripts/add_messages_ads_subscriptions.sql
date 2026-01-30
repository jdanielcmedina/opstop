-- SQL para atualizar schema OpStop
-- Adicionar suporte para mensagens com anexos, publicidade e subscrições

-- Adicionar coluna imageUrl à tabela messages (para anexos)
ALTER TABLE messages ADD COLUMN IF NOT EXISTS imageUrl TEXT;

-- Criar tabela subscriptions para histórico de pagamentos premium
CREATE TABLE IF NOT EXISTS subscriptions (
  id SERIAL PRIMARY KEY,
  userid INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan VARCHAR(20) NOT NULL CHECK (plan IN ('free', 'premium')),
  status VARCHAR(20) NOT NULL CHECK (status IN ('active', 'cancelled', 'expired')),
  startDate TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  endDate TIMESTAMP,
  paymentMethod VARCHAR(50),
  paymentId VARCHAR(255),
  amount DECIMAL(10,2),
  period VARCHAR(10) CHECK (period IN ('monthly', 'yearly')),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_userid ON subscriptions(userid);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_endDate ON subscriptions(endDate);

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- A tabela ads já existe no schema
