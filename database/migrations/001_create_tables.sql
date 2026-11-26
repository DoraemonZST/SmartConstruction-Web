-- =============================================================
-- 施工平台大屏管理系统 数据库结构（MySQL 5.7+ 兼容）
-- 数据库：zhgd  字符集：utf8mb4
-- 执行方式：mysql -uzhgd -p123321 < database/migrations/001_create_tables.sql
-- =============================================================

CREATE DATABASE IF NOT EXISTS zhgd DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE zhgd;

-- -------------------------------------------------------------
-- 用户表：大屏登录账号
-- -------------------------------------------------------------
DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `username` VARCHAR(50) NOT NULL COMMENT '登录名',
  `password` VARCHAR(255) NOT NULL COMMENT '密码（password_hash 加密）',
  `realname` VARCHAR(50) NOT NULL DEFAULT '' COMMENT '姓名',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='系统用户';

-- -------------------------------------------------------------
-- 项目表
-- -------------------------------------------------------------
DROP TABLE IF EXISTS `project`;
CREATE TABLE `project` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `name` VARCHAR(100) NOT NULL COMMENT '项目名称',
  `code` VARCHAR(50) NOT NULL DEFAULT '' COMMENT '项目编号',
  `address` VARCHAR(200) NOT NULL DEFAULT '' COMMENT '项目地址',
  `manager` VARCHAR(50) NOT NULL DEFAULT '' COMMENT '负责人',
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '状态：0-停用 1-在建 2-竣工',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='工程项目';

-- -------------------------------------------------------------
-- 施工人员表
-- -------------------------------------------------------------
DROP TABLE IF EXISTS `worker`;
CREATE TABLE `worker` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `name` VARCHAR(50) NOT NULL COMMENT '姓名',
  `role` VARCHAR(20) NOT NULL DEFAULT '施工员' COMMENT '角色：施工员/安全员',
  `phone` VARCHAR(20) NOT NULL DEFAULT '' COMMENT '联系电话',
  `online_status` TINYINT NOT NULL DEFAULT 0 COMMENT '在线状态：0-离线 1-在线',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='施工人员';

-- -------------------------------------------------------------
-- 工序表
-- status 状态：0-待开工 1-施工中 2-已完成 3-已延期
-- worker_id / safety_id 为底部台账展示需要扩展的负责人字段
-- -------------------------------------------------------------
DROP TABLE IF EXISTS `process`;
CREATE TABLE `process` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `project_id` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '所属项目',
  `name` VARCHAR(100) NOT NULL COMMENT '工序名称',
  `sort` INT NOT NULL DEFAULT 0 COMMENT '排序',
  `status` TINYINT NOT NULL DEFAULT 0 COMMENT '状态：0-待开工 1-施工中 2-已完成 3-已延期',
  `worker_id` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '施工员ID',
  `safety_id` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '安全员ID',
  `start_time` DATETIME NULL DEFAULT NULL COMMENT '开工时间',
  `end_time` DATETIME NULL DEFAULT NULL COMMENT '完工时间',
  `progress` TINYINT NOT NULL DEFAULT 0 COMMENT '进度百分比 0-100',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_project` (`project_id`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='施工工序台账';

-- -------------------------------------------------------------
-- 摄像头表
-- status：0-离线（信号丢失） 1-在线
-- channel：通道数量
-- -------------------------------------------------------------
DROP TABLE IF EXISTS `camera`;
CREATE TABLE `camera` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `project_id` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '所属项目',
  `name` VARCHAR(100) NOT NULL COMMENT '摄像头名称',
  `process_id` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '关联工序ID',
  `process_name` VARCHAR(100) NOT NULL DEFAULT '' COMMENT '工序标签（画面左上角展示）',
  `stream_url` VARCHAR(255) NOT NULL DEFAULT '' COMMENT '流地址（HLS/FLV/WebRTC）',
  `cover_img` VARCHAR(500) NOT NULL DEFAULT '' COMMENT '封面图地址',
  `channel` TINYINT NOT NULL DEFAULT 1 COMMENT '通道数量',
  `record_time` VARCHAR(20) NOT NULL DEFAULT '00:00:00' COMMENT '录制时长/时间戳',
  `status` TINYINT NOT NULL DEFAULT 1 COMMENT '状态：0-离线 1-在线',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='视频摄像头';

-- -------------------------------------------------------------
-- 报验记录表（用于近7日报验趋势与报验照片统计）
-- photo_count：当日报验照片数；pass_count：当日报验通过数
-- -------------------------------------------------------------
DROP TABLE IF EXISTS `report`;
CREATE TABLE `report` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `project_id` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '所属项目',
  `process_id` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '关联工序',
  `photo_count` INT NOT NULL DEFAULT 0 COMMENT '报验照片数',
  `pass_count` INT NOT NULL DEFAULT 0 COMMENT '通过数量',
  `report_date` DATE NOT NULL COMMENT '报验日期',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_date` (`report_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='报验记录';

-- -------------------------------------------------------------
-- 告警表
-- handle_status：0-待处理 1-已处理
-- -------------------------------------------------------------
DROP TABLE IF EXISTS `alarm`;
CREATE TABLE `alarm` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `project_id` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '所属项目',
  `type` VARCHAR(50) NOT NULL DEFAULT '' COMMENT '告警类型',
  `level` VARCHAR(20) NOT NULL DEFAULT '提示' COMMENT '级别：提示/一般/严重/紧急',
  `content` VARCHAR(255) NOT NULL DEFAULT '' COMMENT '告警内容',
  `handle_status` TINYINT NOT NULL DEFAULT 0 COMMENT '处理状态：0-待处理 1-已处理',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '告警时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='告警记录';

-- -------------------------------------------------------------
-- 消息表
-- is_read：0-未读 1-已读
-- -------------------------------------------------------------
DROP TABLE IF EXISTS `message`;
CREATE TABLE `message` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `type` VARCHAR(30) NOT NULL DEFAULT '系统' COMMENT '消息类型',
  `title` VARCHAR(120) NOT NULL DEFAULT '' COMMENT '标题',
  `content` VARCHAR(500) NOT NULL DEFAULT '' COMMENT '内容',
  `is_read` TINYINT NOT NULL DEFAULT 0 COMMENT '是否已读：0-未读 1-已读',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='消息中心';
