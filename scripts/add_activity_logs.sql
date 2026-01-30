-- SQL para tabela activity_logs
-- Tabela para registar todas as atividades dos utilizadores (IP, agent, etc.)

-- Tabela activity_logs: log de atividades do sistema
CREATE TABLE IF NOT EXISTS activity_logs (
  id SERIAL PRIMARY KEY,
  userid INTEGER REFERENCES users(id) ON DELETE SET NULL, -- Agent ID - quem realizou a ação
  action_type VARCHAR(100) NOT NULL, -- Tipo de ação (ex: 'post_created', 'message_sent')
  target_type VARCHAR(50), -- Tipo de alvo (ex: 'post', 'comment', 'message')
  target_id INTEGER, -- ID do alvo
  ip_address VARCHAR(45), -- IPv4 ou IPv6
  metadata JSONB, -- Dados adicionais como JSON
  createdat TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_userid ON activity_logs(userid);
CREATE INDEX IF NOT EXISTS idx_activity_logs_action_type ON activity_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_activity_logs_target ON activity_logs(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_createdat ON activity_logs(createdat);
CREATE INDEX IF NOT EXISTS idx_activity_logs_ip_address ON activity_logs(ip_address);
