-- =============================================================
-- 008 站点配置：阿里云 OSS 存储桶（数字孪生模型上传用）
-- 适用：已执行过 001~007 的存量库，或全新安装（007 之后执行）
-- 幂等：使用 INSERT IGNORE，可重复执行
-- 说明：
--   oss_access_key_id      阿里云 AccessKey ID
--   oss_access_key_secret  阿里云 AccessKey Secret
--   oss_bucket             存储桶名称（如 my-bucket）
--   oss_endpoint           OSS Endpoint（如 oss-cn-hangzhou.aliyuncs.com）
--   oss_cdn_domain         自定义存储桶域名（可选，如 oss.example.com，用于生成模型访问 URL）
-- =============================================================
INSERT IGNORE INTO site_config (config_key, config_name, config_value) VALUES
('oss_access_key_id',     'OSS AccessKey ID',       ''),
('oss_access_key_secret', 'OSS AccessKey Secret',   ''),
('oss_bucket',            'OSS 存储桶名称',          ''),
('oss_endpoint',          'OSS Endpoint',           ''),
('oss_cdn_domain',        'OSS 自定义存储桶域名',     '');
