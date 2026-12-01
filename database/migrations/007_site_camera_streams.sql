-- =============================================================
-- 升级脚本 007：施工画面视频流配置项
-- 适用：已执行过 001~006 的存量库，或全新安装（006 之后执行）
-- 数据库：zhgd  字符集：utf8mb4  兼容 MySQL 5.7 / 8.0
-- 执行方式：mysql -uzhgd -p123321 zhgd < database/migrations/007_site_camera_streams.sql
-- 特点：可重复执行（INSERT IGNORE 已存在键自动跳过，不覆盖用户修改）
-- =============================================================

USE zhgd;

-- -------------------------------------------------------------
-- site_config.config_value 扩为 TEXT（施工画面视频流为多行文本，避免超长截断）
-- -------------------------------------------------------------
ALTER TABLE `site_config` MODIFY `config_value` TEXT NOT NULL COMMENT '配置值';

-- -------------------------------------------------------------
-- 站点配置 site_config 新增：施工画面视频流 / 视频流转流网关
-- camera_streams：施工画面页多路视频地址，每行一路，格式「名称,地址」（名称可省略），最多 9 路
-- stream_gateway：rtsp://rtmp:// 流的转流网关前缀（浏览器无法直接播放 rtsp/rtmp，
--                 经网关前缀转换为 http-flv / hls 播放，如 rtsp://x/y → 网关/x/y）
-- -------------------------------------------------------------
INSERT IGNORE INTO `site_config` (`config_key`, `config_name`, `config_value`) VALUES
  ('camera_streams', '施工画面视频流', ''),
  ('stream_gateway', '视频流转流网关', '');
