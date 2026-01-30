-- PostgreSQL Schema for OpStop
-- Converted from MySQL

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- --------------------------------------------------------

-- Table: ads
CREATE TABLE ads (
  id VARCHAR(36) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  imageUrl VARCHAR(500),
  linkUrl VARCHAR(500),
  isActive BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_ads_isActive ON ads(isActive);

-- --------------------------------------------------------

-- Table: users
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255),
  username VARCHAR(50) NOT NULL,
  password VARCHAR(255),
  avatar VARCHAR(500),
  reputation INTEGER DEFAULT 0,
  points INTEGER DEFAULT 0,
  level VARCHAR(20) DEFAULT 'novato',
  role VARCHAR(20) DEFAULT 'user',
  subscriptionPlan VARCHAR(20) DEFAULT 'free',
  isAuthorityAgent BOOLEAN DEFAULT FALSE,
  authorityType VARCHAR(10), -- 'GNR', 'PSP', 'PJ'
  website VARCHAR(500),
  facebook VARCHAR(500),
  favoriteDistricts TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  lastLogin TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);

-- Create function to update updatedAt
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updatedAt = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for users
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- --------------------------------------------------------

-- Table: posts
CREATE TABLE posts (
  id SERIAL PRIMARY KEY,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(20) NOT NULL CHECK (category IN ('stop','accident','roubados','condicionamentos','other')),
  district VARCHAR(100) NOT NULL,
  latitude DECIMAL(10,8),
  longitude DECIMAL(11,8),
  address VARCHAR(500),
  imageUrl VARCHAR(500),
  isActive BOOLEAN DEFAULT TRUE,
  viewCount INTEGER DEFAULT 0,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_posts_userId ON posts(userId);
CREATE INDEX idx_posts_category ON posts(category);
CREATE INDEX idx_posts_district ON posts(district);
CREATE INDEX idx_posts_isActive ON posts(isActive);
CREATE INDEX idx_posts_createdAt ON posts(createdAt);
CREATE INDEX idx_posts_location ON posts(latitude, longitude);

CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON posts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- --------------------------------------------------------

-- Table: comments
CREATE TABLE comments (
  id SERIAL PRIMARY KEY,
  postId INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parentCommentId INTEGER REFERENCES comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  isActive BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  imageUrl VARCHAR(500)
);

CREATE INDEX idx_comments_postId ON comments(postId);
CREATE INDEX idx_comments_userId ON comments(userId);
CREATE INDEX idx_comments_parentCommentId ON comments(parentCommentId);
CREATE INDEX idx_comments_isActive ON comments(isActive);
CREATE INDEX idx_comments_createdAt ON comments(createdAt);

CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- --------------------------------------------------------

-- Table: reactions
CREATE TABLE reactions (
  id SERIAL PRIMARY KEY,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  targetType VARCHAR(10) NOT NULL CHECK (targetType IN ('post','comment')),
  targetId INTEGER NOT NULL,
  reactionType VARCHAR(10) NOT NULL CHECK (reactionType IN ('like','dislike')),
  isActive BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(userId, targetType, targetId, isActive)
);

CREATE INDEX idx_reactions_target ON reactions(targetType, targetId);
CREATE INDEX idx_reactions_userId ON reactions(userId);
CREATE INDEX idx_reactions_reactionType ON reactions(reactionType);
CREATE INDEX idx_reactions_isActive ON reactions(isActive);

CREATE TRIGGER update_reactions_updated_at BEFORE UPDATE ON reactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- --------------------------------------------------------

-- Table: reports
CREATE TABLE reports (
  id SERIAL PRIMARY KEY,
  reporterId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  targetType VARCHAR(10) NOT NULL CHECK (targetType IN ('post','comment')),
  targetId INTEGER NOT NULL,
  reason VARCHAR(20) NOT NULL CHECK (reason IN ('spam','harassment','inappropriate','misinformation','other')),
  description TEXT,
  status VARCHAR(10) DEFAULT 'pending' CHECK (status IN ('pending','reviewed','resolved','rejected')),
  reviewedBy INTEGER,
  reviewedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(reporterId, targetType, targetId)
);

CREATE INDEX idx_reports_target ON reports(targetType, targetId);
CREATE INDEX idx_reports_reporterId ON reports(reporterId);
CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_reports_createdAt ON reports(createdAt);

CREATE TRIGGER update_reports_updated_at BEFORE UPDATE ON reports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- --------------------------------------------------------

-- Table: validations
CREATE TABLE validations (
  id SERIAL PRIMARY KEY,
  postId INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  isValid BOOLEAN NOT NULL,
  isActive BOOLEAN DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(postId, userId, isActive)
);

CREATE INDEX idx_validations_postId ON validations(postId);
CREATE INDEX idx_validations_userId ON validations(userId);
CREATE INDEX idx_validations_isValid ON validations(isValid);
CREATE INDEX idx_validations_isActive ON validations(isActive);

CREATE TRIGGER update_validations_updated_at BEFORE UPDATE ON validations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- --------------------------------------------------------

-- Table: magic_links
CREATE TABLE magic_links (
  id SERIAL PRIMARY KEY,
  token VARCHAR(500) NOT NULL UNIQUE,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  expiresAt TIMESTAMP NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_magic_links_token ON magic_links(token);
CREATE INDEX idx_magic_links_userId ON magic_links(userId);
CREATE INDEX idx_magic_links_expiresAt ON magic_links(expiresAt);

-- --------------------------------------------------------

-- Table: messages
CREATE TABLE messages (
  id SERIAL PRIMARY KEY,
  senderId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiverId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  isRead BOOLEAN DEFAULT FALSE,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_messages_senderId ON messages(senderId);
CREATE INDEX idx_messages_receiverId ON messages(receiverId);
CREATE INDEX idx_messages_isRead ON messages(isRead);
CREATE INDEX idx_messages_createdAt ON messages(createdAt);
CREATE INDEX idx_messages_conversation ON messages(senderId, receiverId);

-- --------------------------------------------------------

-- Table: oauth_states
CREATE TABLE oauth_states (
  id SERIAL PRIMARY KEY,
  state VARCHAR(64) NOT NULL UNIQUE,
  userId INTEGER,
  expiresAt TIMESTAMP NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_oauth_states_state ON oauth_states(state);
CREATE INDEX idx_oauth_states_expires ON oauth_states(expiresAt);

-- --------------------------------------------------------

-- Insert data (from MySQL export)

-- Set sequence values
SELECT setval('users_id_seq', 50, true);
SELECT setval('posts_id_seq', 5, true);
SELECT setval('comments_id_seq', 6, true);
SELECT setval('reactions_id_seq', 69704, true);
SELECT setval('reports_id_seq', 1, true);
SELECT setval('magic_links_id_seq', 4, true);
SELECT setval('oauth_states_id_seq', 18, true);

-- Insert users
INSERT INTO users (id, email, username, avatar, reputation, points, level, role, subscriptionPlan, isAuthorityAgent, favoriteDistricts, createdAt, updatedAt, lastLogin) VALUES
(33, 'joao.silva@email.com', 'joao_silva', NULL, 95, 1119, 'experiente', 'user', 'free', FALSE, '["Setúbal"]', '2026-01-04 12:11:02', '2026-01-16 00:49:02', '2026-01-10 21:12:04'),
(34, 'maria.santos@email.com', 'maria_santos', NULL, 80, 1163, 'experiente', 'user', 'free', FALSE, '["Viana do Castelo"]', '2025-12-21 00:07:36', '2026-01-16 00:49:02', '2026-01-15 23:38:47'),
(35, 'carlos.oliveira@email.com', 'carlos_oliveira', NULL, 99, 1468, 'experiente', 'user', 'free', FALSE, '["Coimbra"]', '2025-12-30 17:35:13', '2026-01-16 00:49:02', '2026-01-13 23:29:59'),
(36, 'ana.costa@email.com', 'ana_costa', NULL, 5, 88, 'novato', 'user', 'free', FALSE, '["Lisboa"]', '2025-12-31 23:36:21', '2026-01-16 00:49:02', '2026-01-13 18:16:01'),
(37, 'pedro.martins@email.com', 'pedro_martins', NULL, 30, 603, 'novato', 'user', 'free', FALSE, '["Évora"]', '2025-12-20 07:23:21', '2026-01-16 00:49:02', '2026-01-14 05:31:46'),
(38, 'sofia.ferreira@email.com', 'sofia_ferreira', NULL, 46, 955, 'novato', 'user', 'free', FALSE, '["Viana do Castelo"]', '2025-12-26 11:56:12', '2026-01-16 00:49:02', '2026-01-11 12:20:59'),
(39, 'miguel.ribeiro@email.com', 'miguel_ribeiro', NULL, 52, 954, 'novato', 'user', 'free', FALSE, '["Aveiro"]', '2025-12-24 23:13:41', '2026-01-16 00:49:02', '2026-01-12 17:20:45'),
(40, 'beatriz.alves@email.com', 'beatriz_alves', NULL, 1, 302, 'novato', 'user', 'free', FALSE, '["Porto"]', '2026-01-11 00:29:52', '2026-01-16 00:49:02', '2026-01-15 14:32:07'),
(41, 'tiago.carvalho@email.com', 'tiago_carvalho', NULL, 74, 1055, 'experiente', 'user', 'free', FALSE, '["Évora"]', '2026-01-11 03:39:55', '2026-01-16 00:49:02', '2026-01-13 16:53:49'),
(42, 'laura.rodrigues@email.com', 'laura_rodrigues', NULL, 60, 860, 'novato', 'user', 'free', FALSE, '["Porto"]', '2025-12-28 03:13:48', '2026-01-16 00:49:02', '2026-01-14 05:06:50'),
(43, 'ricardo.gomes@email.com', 'ricardo_gomes', NULL, 41, 556, 'novato', 'user', 'free', FALSE, '["Braga"]', '2026-01-10 18:54:10', '2026-01-16 00:49:02', '2026-01-14 21:47:18'),
(44, 'ines.pereira@email.com', 'ines_pereira', NULL, 21, 509, 'novato', 'user', 'free', FALSE, '["Viseu"]', '2026-01-09 03:09:31', '2026-01-16 00:49:02', '2026-01-12 07:39:36'),
(45, 'francisco.ribeiro@email.com', 'francisco_ribeiro', NULL, 31, 702, 'novato', 'user', 'free', FALSE, '["Aveiro"]', '2025-12-27 19:35:03', '2026-01-16 00:49:02', '2026-01-11 00:35:08'),
(46, 'matilde.fernandes@email.com', 'matilde_fernandes', NULL, 90, 1158, 'experiente', 'user', 'free', FALSE, '["Porto"]', '2026-01-04 03:16:24', '2026-01-16 00:49:02', '2026-01-11 09:40:35'),
(47, 'luis.sousa@email.com', 'luis_sousa', NULL, 56, 902, 'novato', 'user', 'free', FALSE, '["Évora"]', '2025-12-17 03:17:53', '2026-01-16 00:49:02', '2026-01-09 16:46:58'),
(48, 'carolina.dias@email.com', 'carolina_dias', NULL, 36, 616, 'novato', 'user', 'free', FALSE, '["Lisboa"]', '2025-12-27 07:32:46', '2026-01-16 00:49:02', '2026-01-12 04:19:04'),
(49, 'jdanielcmedina@gmail.com', 'jdanielcmedina', NULL, 0, 0, 'novato', 'admin', 'pro', FALSE, '["Porto"]', '2026-01-16 00:55:23', '2026-01-17 16:41:26', '2026-01-17 16:41:26'),
(50, 'medina.pse@gmail.com', 'JorgeMedina', NULL, 0, 0, 'novato', 'user', 'free', FALSE, NULL, '2026-01-16 08:05:01', '2026-01-16 08:05:01', '2026-01-16 08:05:01');

-- Insert posts
INSERT INTO posts (id, userId, title, description, category, district, latitude, longitude, address, imageUrl, isActive, viewCount, createdAt, updatedAt) VALUES
(3, 45, 'Condições Meteorológicas em Setúbal', 'Acidente na auto-estrada A1, sentido norte, filas de trânsito.', 'other', 'Setúbal', 41.21000000, -9.56000000, NULL, NULL, TRUE, 241, '2026-01-12 02:29:03', '2026-01-12 02:29:03'),
(4, 49, 'teste', 'teste', 'stop', 'Porto', 41.16073627, -8.60760856, NULL, NULL, TRUE, 0, '2026-01-17 16:42:49', '2026-01-17 16:42:49'),
(5, 49, 'com anexo', 'com anexo', 'condicionamentos', 'Porto', 41.16074956, -8.60758955, NULL, NULL, TRUE, 0, '2026-01-17 16:44:28', '2026-01-17 16:44:28');

-- Insert comments
INSERT INTO comments (id, postId, userId, parentCommentId, content, isActive, createdAt, updatedAt, imageUrl) VALUES
(3, 3, 35, NULL, 'Útil para quem vai nessa direção.', TRUE, '2026-01-12 14:25:32', '2026-01-12 14:25:32', NULL),
(4, 3, 49, NULL, 'oii', TRUE, '2026-01-17 14:41:31', '2026-01-17 14:41:31', NULL),
(5, 3, 49, NULL, 'teste', TRUE, '2026-01-17 14:58:00', '2026-01-17 14:58:00', NULL),
(6, 4, 49, NULL, 'teste', TRUE, '2026-01-17 16:42:58', '2026-01-17 16:42:58', NULL);

-- Insert reactions
INSERT INTO reactions (id, userId, targetType, targetId, reactionType, isActive, createdAt, updatedAt) VALUES
(69698, 33, 'post', 3, 'like', TRUE, '2026-01-15 20:13:30', '2026-01-16 00:49:02'),
(69702, 49, 'post', 3, 'like', FALSE, '2026-01-16 01:55:36', '2026-01-16 07:06:03'),
(69703, 49, 'post', 3, 'dislike', TRUE, '2026-01-16 07:07:09', '2026-01-17 16:41:31'),
(69704, 49, 'post', 4, 'like', TRUE, '2026-01-17 16:43:02', '2026-01-17 16:43:09');

-- Insert reports
INSERT INTO reports (id, reporterId, targetType, targetId, reason, description, status, reviewedBy, reviewedAt, createdAt, updatedAt) VALUES
(1, 49, 'post', 3, 'spam', NULL, 'pending', NULL, NULL, '2026-01-17 15:04:09', '2026-01-17 15:04:09');

-- Insert magic_links
INSERT INTO magic_links (id, token, userId, email, expiresAt, createdAt) VALUES
(2, 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJlbWFpbCI6ImpkYW5pZWxjbWVkaW5hQGdtYWlsLmNvbSIsInR5cGUiOiJtYWdpY19saW5rIiwiaWF0IjoxNzY4NTI0OTM0LCJleHAiOjE3Njg1Mjg1MzR9.wHCFtOlavpVmC19eYRFqVTHbNkZkPzMTrOIl66uSBOs', 49, 'jdanielcmedina@gmail.com', '2026-01-16 01:55:34', '2026-01-16 00:55:34');
