-- =====================================================
-- OpStop Database Schema for MariaDB/MySQL
-- Compatible with PHP + MySQL/MariaDB
-- =====================================================

-- Create database (uncomment if needed)
-- CREATE DATABASE IF NOT EXISTS opstop CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
-- USE opstop;

-- =====================================================
-- Table: users
-- =====================================================
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    username VARCHAR(50) NOT NULL,
    password VARCHAR(255) DEFAULT NULL COMMENT 'Hashed password (nullable for OAuth users)',
    name VARCHAR(255) DEFAULT NULL,
    avatar VARCHAR(500) DEFAULT NULL,
    reputation INT NOT NULL DEFAULT 0,
    points INT NOT NULL DEFAULT 0,
    level ENUM('novato', 'experiente', 'veterano') NOT NULL DEFAULT 'novato',
    role ENUM('user', 'admin', 'moderator') NOT NULL DEFAULT 'user',
    subscriptionPlan ENUM('free', 'premium') NOT NULL DEFAULT 'free',
    isAuthorityAgent BOOLEAN NOT NULL DEFAULT FALSE,
    authorityType ENUM('GNR', 'PSP', 'PJ') DEFAULT NULL,
    website VARCHAR(500) DEFAULT NULL,
    facebook VARCHAR(500) DEFAULT NULL,
    googleid VARCHAR(255) DEFAULT NULL,
    favoriteDistricts TEXT DEFAULT NULL COMMENT 'JSON array of district names',
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_username (username),
    INDEX idx_role (role),
    INDEX idx_points (points)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: posts
-- =====================================================
CREATE TABLE IF NOT EXISTS posts (
    id VARCHAR(36) PRIMARY KEY,
    userId VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT DEFAULT NULL,
    category ENUM('stop', 'accident', 'roubados', 'condicionamentos', 'other') NOT NULL,
    district VARCHAR(100) NOT NULL,
    latitude DOUBLE DEFAULT NULL,
    longitude DOUBLE DEFAULT NULL,
    address VARCHAR(500) DEFAULT NULL,
    mediaUrls TEXT DEFAULT NULL COMMENT 'JSON array of file IDs from storage',
    isActive BOOLEAN NOT NULL DEFAULT TRUE,
    viewCount INT NOT NULL DEFAULT 0,
    allowReactions BOOLEAN NOT NULL DEFAULT TRUE,
    allowComments BOOLEAN NOT NULL DEFAULT TRUE,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_userId (userId),
    INDEX idx_category (category),
    INDEX idx_district (district),
    INDEX idx_isActive (isActive),
    INDEX idx_createdAt (createdAt),
    INDEX idx_location (latitude, longitude),
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: comments
-- =====================================================
CREATE TABLE IF NOT EXISTS comments (
    id VARCHAR(36) PRIMARY KEY,
    postId VARCHAR(36) NOT NULL,
    userId VARCHAR(36) NOT NULL,
    parentCommentId VARCHAR(36) DEFAULT NULL,
    content TEXT NOT NULL,
    mediaUrls TEXT DEFAULT NULL COMMENT 'JSON array of file IDs from storage',
    isActive BOOLEAN NOT NULL DEFAULT TRUE,
    isEdited BOOLEAN NOT NULL DEFAULT FALSE,
    editedBy VARCHAR(36) DEFAULT NULL,
    editedAt TIMESTAMP DEFAULT NULL,
    removedBy VARCHAR(36) DEFAULT NULL,
    removalReason TEXT DEFAULT NULL,
    removedAt TIMESTAMP DEFAULT NULL,
    ip VARCHAR(45) DEFAULT NULL,
    removedIp VARCHAR(45) DEFAULT NULL,
    hasCensoredContent BOOLEAN NOT NULL DEFAULT FALSE,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_postId (postId),
    INDEX idx_userId (userId),
    INDEX idx_parentCommentId (parentCommentId),
    INDEX idx_isActive (isActive),
    INDEX idx_createdAt (createdAt),
    FOREIGN KEY (postId) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (parentCommentId) REFERENCES comments(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: reactions
-- =====================================================
CREATE TABLE IF NOT EXISTS reactions (
    id VARCHAR(36) PRIMARY KEY,
    userId VARCHAR(36) NOT NULL,
    targetType ENUM('post', 'comment') NOT NULL,
    targetId VARCHAR(36) NOT NULL,
    reactionType ENUM('like', 'dislike') NOT NULL,
    isActive BOOLEAN NOT NULL DEFAULT TRUE,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_target (targetType, targetId),
    INDEX idx_userId (userId),
    INDEX idx_reactionType (reactionType),
    UNIQUE KEY idx_unique (userId, targetType, targetId, isActive),
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: pinnedMessages
-- =====================================================
CREATE TABLE IF NOT EXISTS pinnedMessages (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    scope ENUM('national', 'district') NOT NULL,
    district VARCHAR(100) DEFAULT NULL,
    startDate DATETIME NOT NULL,
    endDate DATETIME NOT NULL,
    isActive BOOLEAN NOT NULL DEFAULT TRUE,
    createdBy VARCHAR(36) NOT NULL,
    allowReactions BOOLEAN NOT NULL DEFAULT TRUE,
    allowComments BOOLEAN NOT NULL DEFAULT TRUE,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_scope (scope),
    INDEX idx_district (district),
    INDEX idx_isActive (isActive),
    INDEX idx_startDate (startDate),
    INDEX idx_endDate (endDate),
    FOREIGN KEY (createdBy) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: reports
-- =====================================================
CREATE TABLE IF NOT EXISTS reports (
    id VARCHAR(36) PRIMARY KEY,
    reporterId VARCHAR(36) NOT NULL,
    targetType ENUM('post', 'comment') NOT NULL,
    targetId VARCHAR(36) NOT NULL,
    reason ENUM('spam', 'harassment', 'inappropriate', 'misinformation', 'other') NOT NULL,
    description TEXT DEFAULT NULL,
    status ENUM('pending', 'reviewed', 'resolved', 'rejected') NOT NULL DEFAULT 'pending',
    reviewedBy VARCHAR(36) DEFAULT NULL,
    reviewedAt TIMESTAMP DEFAULT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_target (targetType, targetId),
    INDEX idx_reporterId (reporterId),
    INDEX idx_status (status),
    UNIQUE KEY idx_unique (reporterId, targetType, targetId),
    FOREIGN KEY (reporterId) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewedBy) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: ads
-- =====================================================
CREATE TABLE IF NOT EXISTS ads (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT DEFAULT NULL,
    imageUrl VARCHAR(500) DEFAULT NULL,
    linkUrl VARCHAR(500) DEFAULT NULL,
    type ENUM('national', 'district') NOT NULL,
    district VARCHAR(100) DEFAULT NULL,
    position ENUM('sidebar', 'feed') NOT NULL DEFAULT 'sidebar',
    isActive BOOLEAN NOT NULL DEFAULT TRUE,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_isActive (isActive),
    INDEX idx_type (type),
    INDEX idx_district (district),
    INDEX idx_position (position)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: messages
-- =====================================================
CREATE TABLE IF NOT EXISTS messages (
    id VARCHAR(36) PRIMARY KEY,
    senderId VARCHAR(36) NOT NULL,
    receiverId VARCHAR(36) NOT NULL,
    content TEXT NOT NULL,
    mediaUrls TEXT DEFAULT NULL COMMENT 'JSON array of file IDs from storage',
    isRead BOOLEAN NOT NULL DEFAULT FALSE,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_senderId (senderId),
    INDEX idx_receiverId (receiverId),
    INDEX idx_isRead (isRead),
    INDEX idx_conversation (senderId, receiverId),
    FOREIGN KEY (senderId) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiverId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: validations
-- =====================================================
CREATE TABLE IF NOT EXISTS validations (
    id VARCHAR(36) PRIMARY KEY,
    postId VARCHAR(36) NOT NULL,
    userId VARCHAR(36) NOT NULL,
    isValid BOOLEAN NOT NULL,
    isActive BOOLEAN NOT NULL DEFAULT TRUE,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_postId (postId),
    INDEX idx_userId (userId),
    INDEX idx_isValid (isValid),
    UNIQUE KEY idx_unique (postId, userId, isActive),
    FOREIGN KEY (postId) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: subscriptions
-- =====================================================
CREATE TABLE IF NOT EXISTS subscriptions (
    id VARCHAR(36) PRIMARY KEY,
    userId VARCHAR(36) NOT NULL,
    plan ENUM('free', 'premium') NOT NULL,
    status ENUM('active', 'cancelled', 'expired') NOT NULL,
    startDate DATETIME NOT NULL,
    endDate DATETIME DEFAULT NULL,
    paymentMethod VARCHAR(50) DEFAULT NULL,
    paymentId VARCHAR(255) DEFAULT NULL,
    amount DOUBLE DEFAULT NULL,
    period ENUM('monthly', 'yearly') DEFAULT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_userId (userId),
    INDEX idx_status (status),
    INDEX idx_endDate (endDate),
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: moderators
-- =====================================================
CREATE TABLE IF NOT EXISTS moderators (
    id VARCHAR(36) PRIMARY KEY,
    userId VARCHAR(36) NOT NULL,
    district VARCHAR(100) NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_userId (userId),
    INDEX idx_district (district),
    UNIQUE KEY idx_unique (userId, district),
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: moderationActions
-- =====================================================
CREATE TABLE IF NOT EXISTS moderationActions (
    id VARCHAR(36) PRIMARY KEY,
    moderatorId VARCHAR(36) NOT NULL,
    targetType ENUM('post', 'comment') NOT NULL,
    targetId VARCHAR(36) NOT NULL,
    reason TEXT NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_moderatorId (moderatorId),
    INDEX idx_target (targetType, targetId),
    FOREIGN KEY (moderatorId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: magicLinks
-- =====================================================
CREATE TABLE IF NOT EXISTS magicLinks (
    id VARCHAR(36) PRIMARY KEY,
    token VARCHAR(500) NOT NULL,
    userId VARCHAR(36) NOT NULL,
    email VARCHAR(255) NOT NULL,
    expiresAt DATETIME NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_token (token),
    INDEX idx_userId (userId),
    INDEX idx_expiresAt (expiresAt),
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: activityLogs
-- =====================================================
CREATE TABLE IF NOT EXISTS activityLogs (
    id VARCHAR(36) PRIMARY KEY,
    userId VARCHAR(36) DEFAULT NULL,
    actionType VARCHAR(50) NOT NULL,
    targetType VARCHAR(50) DEFAULT NULL,
    targetId VARCHAR(36) DEFAULT NULL,
    ipAddress VARCHAR(45) DEFAULT NULL,
    metadata TEXT DEFAULT NULL COMMENT 'JSON object with additional data',
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_userId (userId),
    INDEX idx_actionType (actionType),
    INDEX idx_target (targetType, targetId),
    INDEX idx_createdAt (createdAt),
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Table: deletedConversations
-- =====================================================
CREATE TABLE IF NOT EXISTS deletedConversations (
    id VARCHAR(36) PRIMARY KEY,
    userId VARCHAR(36) NOT NULL,
    otherUserId VARCHAR(36) NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_userId (userId),
    INDEX idx_otherUserId (otherUserId),
    UNIQUE KEY idx_unique (userId, otherUserId),
    FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (otherUserId) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- Helper Functions / Stored Procedures (Optional)
-- =====================================================

-- Function to generate UUID (if UUID() function is not available)
-- MariaDB 10.7+ and MySQL 8.0+ have UUID() built-in
-- For older versions, you can use:
-- DELIMITER $$
-- CREATE FUNCTION generate_uuid() RETURNS VARCHAR(36)
-- BEGIN
--     RETURN REPLACE(UUID(), '-', '');
-- END$$
-- DELIMITER ;

-- =====================================================
-- Sample Data (Optional - for testing)
-- =====================================================

-- Insert admin user (password should be hashed in PHP)
-- INSERT INTO users (id, email, username, name, role, points, level) 
-- VALUES ('admin-001', 'admin@opstop.org', 'admin', 'Administrador', 'admin', 0, 'veterano');

-- =====================================================
-- Notes:
-- =====================================================
-- 1. All IDs are VARCHAR(36) to match Appwrite's ID format
-- 2. mediaUrls fields store JSON arrays as TEXT (parse in PHP with json_decode/json_encode)
-- 3. favoriteDistricts stores JSON array of district names
-- 4. metadata in activityLogs stores JSON object
-- 5. Use UUID() function in MariaDB/MySQL 8.0+ or generate UUIDs in PHP
-- 6. All timestamps use TIMESTAMP with automatic defaults
-- 7. Foreign keys use ON DELETE CASCADE for data integrity
-- 8. Indexes are optimized for common queries
-- 9. All text fields use utf8mb4 for full Unicode support (emojis, etc.)
-- =====================================================
