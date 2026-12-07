-- =============================================================
-- 数据库增量升级脚本：2026-11-30 夜间起的全部变更（合并 004 ~ 008）
-- 适用：已执行过 001~003 的存量库（含远程 sczst.ink 库）
-- 数据库：zhgd  字符集：utf8mb4  兼容 MySQL 5.7 / 8.0
-- 执行方式：mysql -uzhgd -p123321 zhgd < database/upgrade_20261130_night.sql
-- 特点：可重复执行（INSERT IGNORE 已存在键自动跳过，不覆盖用户修改）
-- 对应迁移文件：
--   004_site_detect_stream.sql   画面检测视频流
--   005_site_twin_model.sql      数字孪生模型 + 顶部扫光文字
--   006_site_acoustic_api.sql    空鼓音频提交接口
--   007_site_camera_streams.sql  施工画面视频流 + 转流网关
--   008_site_oss.sql             阿里云 OSS 存储桶配置
-- =============================================================

USE zhgd;

-- -------------------------------------------------------------
-- [004] 站点配置新增：画面检测视频流地址
-- 默认 http://127.0.0.1:8080/stream，可在「站点管理 → 视频配置」自定义
-- -------------------------------------------------------------
INSERT IGNORE INTO `site_config` (`config_key`, `config_name`, `config_value`) VALUES
  ('detect_stream_url', '画面检测视频流', 'http://127.0.0.1:8080/stream');

-- -------------------------------------------------------------
-- [005] 站点配置新增：数字孪生平台模型文件 URL
-- 由「数字孪生平台」页右上角设置菜单上传 .glb/.gltf 后写入
-- -------------------------------------------------------------
INSERT IGNORE INTO `site_config` (`config_key`, `config_name`, `config_value`) VALUES
  ('twin_model', '数字孪生平台模型', '');

-- -------------------------------------------------------------
-- [005] 顶部扫光横幅文字统一为「某小区智慧施工数字孪生平台监管大屏」
-- 注意：会覆盖现有标题值；如远程库已自定义过顶部标题，请注释掉下面这条 UPDATE
-- -------------------------------------------------------------
UPDATE `site_config`
   SET `config_value` = '某小区智慧施工数字孪生平台监管大屏'
 WHERE `config_key` = 'screen_name';

-- -------------------------------------------------------------
-- [006] 站点配置新增：空鼓音频提交接口（接口后续对接，默认留空）
-- -------------------------------------------------------------
INSERT IGNORE INTO `site_config` (`config_key`, `config_name`, `config_value`) VALUES
  ('acoustic_api_url', '空鼓音频提交接口', '');

-- -------------------------------------------------------------
-- [007] site_config.config_value 扩为 TEXT（多行视频流配置避免超长截断）
-- 可重复执行（重复执行仅重设同一类型，无副作用）
-- -------------------------------------------------------------
ALTER TABLE `site_config` MODIFY `config_value` TEXT NOT NULL COMMENT '配置值';

-- -------------------------------------------------------------
-- [007] 站点配置新增：施工画面视频流 / 视频流转流网关
-- camera_streams：每行一路，格式「名称,地址」（名称可省略），最多 9 路
-- stream_gateway：rtsp/rtmp 转 http-flv/hls 的网关前缀
-- -------------------------------------------------------------
INSERT IGNORE INTO `site_config` (`config_key`, `config_name`, `config_value`) VALUES
  ('camera_streams', '施工画面视频流', ''),
  ('stream_gateway', '视频流转流网关', '');

-- -------------------------------------------------------------
-- [008] 站点配置新增：阿里云 OSS 存储桶（数字孪生模型上传用）
-- 四项（AK ID/Secret/Bucket/Endpoint）配置齐全时模型上传 OSS，
-- 未配置时保存到本地 public/uploads/twin
-- oss_cdn_domain：自定义存储桶域名（可选），生成模型访问 URL 时优先使用
-- -------------------------------------------------------------
INSERT IGNORE INTO `site_config` (`config_key`, `config_name`, `config_value`) VALUES
  ('oss_access_key_id',     'OSS AccessKey ID',       ''),
  ('oss_access_key_secret', 'OSS AccessKey Secret',   ''),
  ('oss_bucket',            'OSS 存储桶名称',          ''),
  ('oss_endpoint',          'OSS Endpoint',           ''),
  ('oss_cdn_domain',        'OSS 自定义存储桶域名',     '');


---------------------------------------------------------------------
-- [009] 画面检测 YOLO API 基础地址 'detect_api_url'
--      （画面检测页从此拉取 MJPEG 视频流 + 实时检测结果）
---------------------------------------------------------------------
INSERT IGNORE INTO `site_config` (`config_key`, `config_name`, `config_value`) VALUES
  ('detect_api_url', 'YOLO画面检测接口地址', 'http://127.0.0.1:5000');