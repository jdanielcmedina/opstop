-- phpMyAdmin SQL Dump
-- version 5.2.2
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3306
-- Tempo de geração: 17-Jan-2026 às 18:12
-- Versão do servidor: 11.4.9-MariaDB-deb12
-- versão do PHP: 8.1.33

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de dados: `opstop`
--

-- --------------------------------------------------------

--
-- Estrutura da tabela `ads`
--

CREATE TABLE `ads` (
  `id` varchar(36) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `imageUrl` varchar(500) DEFAULT NULL,
  `linkUrl` varchar(500) DEFAULT NULL,
  `isActive` tinyint(1) DEFAULT 1,
  `createdAt` datetime DEFAULT current_timestamp(),
  `updatedAt` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura da tabela `comments`
--

CREATE TABLE `comments` (
  `id` int(11) NOT NULL,
  `postId` int(11) NOT NULL,
  `userId` int(11) NOT NULL,
  `parentCommentId` int(11) DEFAULT NULL,
  `content` text NOT NULL,
  `isActive` tinyint(1) DEFAULT 1,
  `createdAt` datetime DEFAULT current_timestamp(),
  `updatedAt` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `imageUrl` varchar(500) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Extraindo dados da tabela `comments`
--

INSERT INTO `comments` (`id`, `postId`, `userId`, `parentCommentId`, `content`, `isActive`, `createdAt`, `updatedAt`, `imageUrl`) VALUES
(3, 3, 35, NULL, 'Útil para quem vai nessa direção.', 1, '2026-01-12 14:25:32', '2026-01-12 14:25:32', NULL),
(4, 3, 49, NULL, 'oii', 1, '2026-01-17 14:41:31', '2026-01-17 14:41:31', NULL),
(5, 3, 49, NULL, 'teste', 1, '2026-01-17 14:58:00', '2026-01-17 14:58:00', NULL),
(6, 4, 49, NULL, 'teste', 1, '2026-01-17 16:42:58', '2026-01-17 16:42:58', NULL);

-- --------------------------------------------------------

--
-- Estrutura da tabela `magic_links`
--

CREATE TABLE `magic_links` (
  `id` int(11) NOT NULL,
  `token` varchar(500) NOT NULL,
  `userId` int(11) NOT NULL,
  `email` varchar(255) NOT NULL,
  `expiresAt` datetime NOT NULL,
  `createdAt` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Extraindo dados da tabela `magic_links`
--

INSERT INTO `magic_links` (`id`, `token`, `userId`, `email`, `expiresAt`, `createdAt`) VALUES
(2, 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJlbWFpbCI6ImpkYW5pZWxjbWVkaW5hQGdtYWlsLmNvbSIsInR5cGUiOiJtYWdpY19saW5rIiwiaWF0IjoxNzY4NTI0OTM0LCJleHAiOjE3Njg1Mjg1MzR9.wHCFtOlavpVmC19eYRFqVTHbNkZkPzMTrOIl66uSBOs', 49, 'jdanielcmedina@gmail.com', '2026-01-16 01:55:34', '2026-01-16 00:55:34');

-- --------------------------------------------------------

--
-- Estrutura da tabela `messages`
--

CREATE TABLE `messages` (
  `id` int(11) NOT NULL,
  `senderId` int(11) NOT NULL,
  `receiverId` int(11) NOT NULL,
  `content` text NOT NULL,
  `isRead` tinyint(1) DEFAULT 0,
  `createdAt` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura da tabela `oauth_states`
--

CREATE TABLE `oauth_states` (
  `id` int(11) NOT NULL,
  `state` varchar(64) NOT NULL,
  `userId` int(11) DEFAULT NULL,
  `expiresAt` datetime NOT NULL,
  `createdAt` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Estrutura da tabela `posts`
--

CREATE TABLE `posts` (
  `id` int(11) NOT NULL,
  `userId` int(11) NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `category` enum('stop','accident','roubados','condicionamentos','other') NOT NULL,
  `district` varchar(100) NOT NULL,
  `latitude` decimal(10,8) DEFAULT NULL,
  `longitude` decimal(11,8) DEFAULT NULL,
  `address` varchar(500) DEFAULT NULL,
  `imageUrl` varchar(500) DEFAULT NULL,
  `isActive` tinyint(1) DEFAULT 1,
  `viewCount` int(11) DEFAULT 0,
  `createdAt` datetime DEFAULT current_timestamp(),
  `updatedAt` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Extraindo dados da tabela `posts`
--

INSERT INTO `posts` (`id`, `userId`, `title`, `description`, `category`, `district`, `latitude`, `longitude`, `address`, `imageUrl`, `isActive`, `viewCount`, `createdAt`, `updatedAt`) VALUES
(3, 45, 'Condições Meteorológicas em Setúbal', 'Acidente na auto-estrada A1, sentido norte, filas de trânsito.', 'other', 'Setúbal', 41.21000000, -9.56000000, NULL, NULL, 1, 241, '2026-01-12 02:29:03', '2026-01-12 02:29:03'),
(4, 49, 'teste', 'teste', 'stop', 'Porto', 41.16073627, -8.60760856, NULL, NULL, 1, 0, '2026-01-17 16:42:49', '2026-01-17 16:42:49'),
(5, 49, 'com anexo', 'com anexo', 'condicionamentos', 'Porto', 41.16074956, -8.60758955, NULL, NULL, 1, 0, '2026-01-17 16:44:28', '2026-01-17 16:44:28');

-- --------------------------------------------------------

--
-- Estrutura da tabela `reactions`
--

CREATE TABLE `reactions` (
  `id` int(11) NOT NULL,
  `userId` int(11) NOT NULL,
  `targetType` enum('post','comment') NOT NULL,
  `targetId` int(11) NOT NULL,
  `reactionType` enum('like','dislike') NOT NULL,
  `isActive` tinyint(1) DEFAULT 1,
  `createdAt` datetime DEFAULT current_timestamp(),
  `updatedAt` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Extraindo dados da tabela `reactions`
--

INSERT INTO `reactions` (`id`, `userId`, `targetType`, `targetId`, `reactionType`, `isActive`, `createdAt`, `updatedAt`) VALUES
(69698, 33, 'post', 3, 'like', 1, '2026-01-15 20:13:30', '2026-01-16 00:49:02'),
(69702, 49, 'post', 3, 'like', 0, '2026-01-16 01:55:36', '2026-01-16 07:06:03'),
(69703, 49, 'post', 3, 'dislike', 1, '2026-01-16 07:07:09', '2026-01-17 16:41:31'),
(69704, 49, 'post', 4, 'like', 1, '2026-01-17 16:43:02', '2026-01-17 16:43:09');

-- --------------------------------------------------------

--
-- Estrutura da tabela `reports`
--

CREATE TABLE `reports` (
  `id` int(11) NOT NULL,
  `reporterId` int(11) NOT NULL,
  `targetType` enum('post','comment') NOT NULL,
  `targetId` int(11) NOT NULL,
  `reason` enum('spam','harassment','inappropriate','misinformation','other') NOT NULL,
  `description` text DEFAULT NULL,
  `status` enum('pending','reviewed','resolved','rejected') DEFAULT 'pending',
  `reviewedBy` int(11) DEFAULT NULL,
  `reviewedAt` datetime DEFAULT NULL,
  `createdAt` datetime DEFAULT current_timestamp(),
  `updatedAt` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Extraindo dados da tabela `reports`
--

INSERT INTO `reports` (`id`, `reporterId`, `targetType`, `targetId`, `reason`, `description`, `status`, `reviewedBy`, `reviewedAt`, `createdAt`, `updatedAt`) VALUES
(1, 49, 'post', 3, 'spam', NULL, 'pending', NULL, NULL, '2026-01-17 15:04:09', '2026-01-17 15:04:09');

-- --------------------------------------------------------

--
-- Estrutura da tabela `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `email` varchar(255) NOT NULL,
  `username` varchar(50) NOT NULL,
  `avatar` varchar(500) DEFAULT NULL,
  `reputation` int(11) DEFAULT 0,
  `points` int(11) DEFAULT 0,
  `level` varchar(20) DEFAULT 'novato',
  `role` varchar(20) DEFAULT 'user',
  `subscriptionPlan` varchar(20) DEFAULT 'free',
  `isAuthorityAgent` tinyint(1) DEFAULT 0,
  `favoriteDistricts` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`favoriteDistricts`)),
  `createdAt` datetime DEFAULT current_timestamp(),
  `updatedAt` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `lastLogin` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Extraindo dados da tabela `users`
--

INSERT INTO `users` (`id`, `email`, `username`, `avatar`, `reputation`, `points`, `level`, `role`, `subscriptionPlan`, `isAuthorityAgent`, `favoriteDistricts`, `createdAt`, `updatedAt`, `lastLogin`) VALUES
(33, 'joao.silva@email.com', 'joao_silva', NULL, 95, 1119, 'experiente', 'user', 'free', 0, '[\"Set\\u00fabal\"]', '2026-01-04 12:11:02', '2026-01-16 00:49:02', '2026-01-10 21:12:04'),
(34, 'maria.santos@email.com', 'maria_santos', NULL, 80, 1163, 'experiente', 'user', 'free', 0, '[\"Viana do Castelo\"]', '2025-12-21 00:07:36', '2026-01-16 00:49:02', '2026-01-15 23:38:47'),
(35, 'carlos.oliveira@email.com', 'carlos_oliveira', NULL, 99, 1468, 'experiente', 'user', 'free', 0, '[\"Coimbra\"]', '2025-12-30 17:35:13', '2026-01-16 00:49:02', '2026-01-13 23:29:59'),
(36, 'ana.costa@email.com', 'ana_costa', NULL, 5, 88, 'novato', 'user', 'free', 0, '[\"Lisboa\"]', '2025-12-31 23:36:21', '2026-01-16 00:49:02', '2026-01-13 18:16:01'),
(37, 'pedro.martins@email.com', 'pedro_martins', NULL, 30, 603, 'novato', 'user', 'free', 0, '[\"\\u00c9vora\"]', '2025-12-20 07:23:21', '2026-01-16 00:49:02', '2026-01-14 05:31:46'),
(38, 'sofia.ferreira@email.com', 'sofia_ferreira', NULL, 46, 955, 'novato', 'user', 'free', 0, '[\"Viana do Castelo\"]', '2025-12-26 11:56:12', '2026-01-16 00:49:02', '2026-01-11 12:20:59'),
(39, 'miguel.ribeiro@email.com', 'miguel_ribeiro', NULL, 52, 954, 'novato', 'user', 'free', 0, '[\"Aveiro\"]', '2025-12-24 23:13:41', '2026-01-16 00:49:02', '2026-01-12 17:20:45'),
(40, 'beatriz.alves@email.com', 'beatriz_alves', NULL, 1, 302, 'novato', 'user', 'free', 0, '[\"Porto\"]', '2026-01-11 00:29:52', '2026-01-16 00:49:02', '2026-01-15 14:32:07'),
(41, 'tiago.carvalho@email.com', 'tiago_carvalho', NULL, 74, 1055, 'experiente', 'user', 'free', 0, '[\"\\u00c9vora\"]', '2026-01-11 03:39:55', '2026-01-16 00:49:02', '2026-01-13 16:53:49'),
(42, 'laura.rodrigues@email.com', 'laura_rodrigues', NULL, 60, 860, 'novato', 'user', 'free', 0, '[\"Porto\"]', '2025-12-28 03:13:48', '2026-01-16 00:49:02', '2026-01-14 05:06:50'),
(43, 'ricardo.gomes@email.com', 'ricardo_gomes', NULL, 41, 556, 'novato', 'user', 'free', 0, '[\"Braga\"]', '2026-01-10 18:54:10', '2026-01-16 00:49:02', '2026-01-14 21:47:18'),
(44, 'ines.pereira@email.com', 'ines_pereira', NULL, 21, 509, 'novato', 'user', 'free', 0, '[\"Viseu\"]', '2026-01-09 03:09:31', '2026-01-16 00:49:02', '2026-01-12 07:39:36'),
(45, 'francisco.ribeiro@email.com', 'francisco_ribeiro', NULL, 31, 702, 'novato', 'user', 'free', 0, '[\"Aveiro\"]', '2025-12-27 19:35:03', '2026-01-16 00:49:02', '2026-01-11 00:35:08'),
(46, 'matilde.fernandes@email.com', 'matilde_fernandes', NULL, 90, 1158, 'experiente', 'user', 'free', 0, '[\"Porto\"]', '2026-01-04 03:16:24', '2026-01-16 00:49:02', '2026-01-11 09:40:35'),
(47, 'luis.sousa@email.com', 'luis_sousa', NULL, 56, 902, 'novato', 'user', 'free', 0, '[\"\\u00c9vora\"]', '2025-12-17 03:17:53', '2026-01-16 00:49:02', '2026-01-09 16:46:58'),
(48, 'carolina.dias@email.com', 'carolina_dias', NULL, 36, 616, 'novato', 'user', 'free', 0, '[\"Lisboa\"]', '2025-12-27 07:32:46', '2026-01-16 00:49:02', '2026-01-12 04:19:04'),
(49, 'jdanielcmedina@gmail.com', 'jdanielcmedina', NULL, 0, 0, 'novato', 'admin', 'pro', 0, '[\"Porto\"]', '2026-01-16 00:55:23', '2026-01-17 16:41:26', '2026-01-17 16:41:26'),
(50, 'medina.pse@gmail.com', 'JorgeMedina', NULL, 0, 0, 'novato', 'user', 'free', 0, NULL, '2026-01-16 08:05:01', '2026-01-16 08:05:01', '2026-01-16 08:05:01');

-- --------------------------------------------------------

--
-- Estrutura da tabela `validations`
--

CREATE TABLE `validations` (
  `id` int(11) NOT NULL,
  `postId` int(11) NOT NULL,
  `userId` int(11) NOT NULL,
  `isValid` tinyint(1) NOT NULL,
  `isActive` tinyint(1) DEFAULT 1,
  `createdAt` datetime DEFAULT current_timestamp(),
  `updatedAt` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Índices para tabelas despejadas
--

--
-- Índices para tabela `ads`
--
ALTER TABLE `ads`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_isActive` (`isActive`);

--
-- Índices para tabela `comments`
--
ALTER TABLE `comments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_postId` (`postId`),
  ADD KEY `idx_userId` (`userId`),
  ADD KEY `idx_parentCommentId` (`parentCommentId`),
  ADD KEY `idx_isActive` (`isActive`),
  ADD KEY `idx_createdAt` (`createdAt`);

--
-- Índices para tabela `magic_links`
--
ALTER TABLE `magic_links`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `token` (`token`),
  ADD KEY `idx_token` (`token`),
  ADD KEY `idx_userId` (`userId`),
  ADD KEY `idx_expiresAt` (`expiresAt`);

--
-- Índices para tabela `messages`
--
ALTER TABLE `messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_senderId` (`senderId`),
  ADD KEY `idx_receiverId` (`receiverId`),
  ADD KEY `idx_isRead` (`isRead`),
  ADD KEY `idx_createdAt` (`createdAt`),
  ADD KEY `idx_conversation` (`senderId`,`receiverId`);

--
-- Índices para tabela `oauth_states`
--
ALTER TABLE `oauth_states`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `state` (`state`),
  ADD KEY `idx_state` (`state`),
  ADD KEY `idx_expires` (`expiresAt`);

--
-- Índices para tabela `posts`
--
ALTER TABLE `posts`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_userId` (`userId`),
  ADD KEY `idx_category` (`category`),
  ADD KEY `idx_district` (`district`),
  ADD KEY `idx_isActive` (`isActive`),
  ADD KEY `idx_createdAt` (`createdAt`),
  ADD KEY `idx_location` (`latitude`,`longitude`);

--
-- Índices para tabela `reactions`
--
ALTER TABLE `reactions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_reaction` (`userId`,`targetType`,`targetId`,`isActive`),
  ADD KEY `idx_target` (`targetType`,`targetId`),
  ADD KEY `idx_userId` (`userId`),
  ADD KEY `idx_reactionType` (`reactionType`),
  ADD KEY `idx_isActive` (`isActive`);

--
-- Índices para tabela `reports`
--
ALTER TABLE `reports`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_report` (`reporterId`,`targetType`,`targetId`),
  ADD KEY `idx_target` (`targetType`,`targetId`),
  ADD KEY `idx_reporterId` (`reporterId`),
  ADD KEY `idx_status` (`status`),
  ADD KEY `idx_createdAt` (`createdAt`);

--
-- Índices para tabela `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idx_email` (`email`),
  ADD KEY `idx_username` (`username`);

--
-- Índices para tabela `validations`
--
ALTER TABLE `validations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_validation` (`postId`,`userId`,`isActive`),
  ADD KEY `idx_postId` (`postId`),
  ADD KEY `idx_userId` (`userId`),
  ADD KEY `idx_isValid` (`isValid`),
  ADD KEY `idx_isActive` (`isActive`);

--
-- AUTO_INCREMENT de tabelas despejadas
--

--
-- AUTO_INCREMENT de tabela `comments`
--
ALTER TABLE `comments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT de tabela `magic_links`
--
ALTER TABLE `magic_links`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de tabela `messages`
--
ALTER TABLE `messages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de tabela `oauth_states`
--
ALTER TABLE `oauth_states`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT de tabela `posts`
--
ALTER TABLE `posts`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT de tabela `reactions`
--
ALTER TABLE `reactions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=69705;

--
-- AUTO_INCREMENT de tabela `reports`
--
ALTER TABLE `reports`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT de tabela `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=51;

--
-- AUTO_INCREMENT de tabela `validations`
--
ALTER TABLE `validations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- Restrições para despejos de tabelas
--

--
-- Limitadores para a tabela `comments`
--
ALTER TABLE `comments`
  ADD CONSTRAINT `comments_ibfk_1` FOREIGN KEY (`postId`) REFERENCES `posts` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `comments_ibfk_2` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `comments_ibfk_3` FOREIGN KEY (`parentCommentId`) REFERENCES `comments` (`id`) ON DELETE CASCADE;

--
-- Limitadores para a tabela `magic_links`
--
ALTER TABLE `magic_links`
  ADD CONSTRAINT `magic_links_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Limitadores para a tabela `messages`
--
ALTER TABLE `messages`
  ADD CONSTRAINT `messages_ibfk_1` FOREIGN KEY (`senderId`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `messages_ibfk_2` FOREIGN KEY (`receiverId`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Limitadores para a tabela `posts`
--
ALTER TABLE `posts`
  ADD CONSTRAINT `posts_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Limitadores para a tabela `reactions`
--
ALTER TABLE `reactions`
  ADD CONSTRAINT `reactions_ibfk_1` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Limitadores para a tabela `reports`
--
ALTER TABLE `reports`
  ADD CONSTRAINT `reports_ibfk_1` FOREIGN KEY (`reporterId`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Limitadores para a tabela `validations`
--
ALTER TABLE `validations`
  ADD CONSTRAINT `validations_ibfk_1` FOREIGN KEY (`postId`) REFERENCES `posts` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `validations_ibfk_2` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
