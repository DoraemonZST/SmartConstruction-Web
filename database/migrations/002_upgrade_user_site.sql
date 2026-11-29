-- =============================================================
-- 升级脚本 002：用户中心 + 站点管理
-- 适用：已执行过 001_create_tables.sql 的存量库，或全新安装（001 之后执行）
-- 数据库：zhgd  字符集：utf8mb4  兼容 MySQL 5.7 / 8.0
-- 执行方式：mysql -uzhgd -p123321 zhgd < database/migrations/002_upgrade_user_site.sql
-- 特点：可重复执行（已存在字段/表/数据自动跳过，不覆盖已修改的配置）
-- =============================================================

USE zhgd;

-- -------------------------------------------------------------
-- 1. 角色表：权限配置（permissions 为逗号分隔的权限标识，* 代表全部）
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `roles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `name` VARCHAR(50) NOT NULL COMMENT '角色名称',
  `permissions` VARCHAR(500) NOT NULL DEFAULT '' COMMENT '权限标识，逗号分隔；* 表示全部权限',
  `remark` VARCHAR(200) NOT NULL DEFAULT '' COMMENT '备注',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='角色权限配置';

-- 默认角色（已存在则跳过）
INSERT IGNORE INTO `roles` (`id`, `name`, `permissions`, `remark`) VALUES
  (1, '超级管理员', '*', '拥有全部模块权限，含用户中心与站点管理'),
  (2, '项目经理',   'overview,process,video,message,export', '大屏业务模块全量查看与操作'),
  (3, '普通用户',   'overview,video', '仅可查看总览与视频监视');

-- -------------------------------------------------------------
-- 2. users 表扩展：联系方式 / 邮箱 / 角色 / 状态 / 更新时间
--    （重复执行自动跳过）
-- -------------------------------------------------------------
SET @has_col = (SELECT COUNT(*) FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'role_id');
SET @ddl = IF(@has_col = 0,
  'ALTER TABLE `users`
     ADD COLUMN `phone` VARCHAR(20) NOT NULL DEFAULT '''' COMMENT ''联系电话'' AFTER `realname`,
     ADD COLUMN `email` VARCHAR(100) NOT NULL DEFAULT '''' COMMENT ''邮箱'' AFTER `phone`,
     ADD COLUMN `role_id` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT ''角色ID（0=无角色，按普通用户权限）'' AFTER `email`,
     ADD COLUMN `status` TINYINT NOT NULL DEFAULT 1 COMMENT ''状态：0-禁用 1-正常'' AFTER `role_id`,
     ADD COLUMN `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT ''更新时间'' AFTER `created_at`',
  'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 默认管理员绑定超级管理员角色
UPDATE `users` SET `role_id` = 1 WHERE `username` = 'admin' AND `role_id` = 0;

-- -------------------------------------------------------------
-- 3. 站点配置表：key-value 结构，供站点管理模块与小程序 API 读取
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `site_config` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `config_key` VARCHAR(50) NOT NULL COMMENT '配置键',
  `config_name` VARCHAR(50) NOT NULL DEFAULT '' COMMENT '配置名称（页面表单标签）',
  `config_value` VARCHAR(1000) NOT NULL DEFAULT '' COMMENT '配置值',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_key` (`config_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='站点配置';

-- 默认配置（已存在的键跳过，不覆盖用户修改）
INSERT IGNORE INTO `site_config` (`config_key`, `config_name`, `config_value`) VALUES
  ('site_name',     '网站名称',     'PC端施工平台大屏管理系统'),
  ('screen_name',   '大屏显示名称', '施工平台可视化监管大屏'),
  ('icp',           '备案号',       ''),
  ('logo',          '站点Logo',     ''),
  ('footer_text',   '底部文字',     '建筑工程渗漏/病害治理全流程可视化监管平台'),
  ('tech_support',  '技术支持方',   '');
