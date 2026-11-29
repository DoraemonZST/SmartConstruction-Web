-- =============================================================
-- 升级脚本 003：API Token 鉴权（api_tokens 表）
-- 适用：已执行过 001/002 的存量库，或全新安装（002 之后执行）
-- 数据库：zhgd  字符集：utf8mb4  兼容 MySQL 5.7 / 8.0
-- 执行方式：mysql -uzhgd -p123321 zhgd < database/migrations/003_auth_token.sql
-- 特点：可重复执行（已存在表自动跳过）
-- 安全：token 仅存 sha256 哈希（token_hash/refresh_token_hash），不落明文
-- =============================================================

USE zhgd;

-- -------------------------------------------------------------
-- API 令牌表：access token（TTL 7200s，滑动续期）+ refresh token（TTL 30 天，轮换）
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `api_tokens` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `user_id` INT UNSIGNED NOT NULL COMMENT '用户ID',
  `token_hash` CHAR(64) NOT NULL COMMENT 'access token 的 sha256 哈希',
  `refresh_token_hash` CHAR(64) NOT NULL COMMENT 'refresh token 的 sha256 哈希',
  `access_expire_at` DATETIME NOT NULL COMMENT 'access token 过期时间',
  `refresh_expire_at` DATETIME NOT NULL COMMENT 'refresh token 过期时间',
  `client` VARCHAR(50) NOT NULL DEFAULT '' COMMENT '客户端标识（mp/h5/web 等）',
  `last_used_at` DATETIME DEFAULT NULL COMMENT '最近使用时间',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_token` (`token_hash`),
  UNIQUE KEY `uk_refresh` (`refresh_token_hash`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_refresh_expire` (`refresh_expire_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='API 访问令牌';
