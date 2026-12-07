<?php
/**
 * 站点配置读写（site_config 表 key-value 缓存）
 */
class SiteConfig
{
    /** @var array|null 键值缓存 */
    private static $cache = null;

    /** 默认配置（表中缺失时兜底） */
    private static $defaults = [
        'site_name'    => 'PC端施工平台大屏管理系统',
        'screen_name'  => '某小区智慧施工数字孪生平台监管大屏',
        'icp'          => '',
        'logo'         => '',
        'footer_text'  => '建筑工程渗漏/病害治理全流程可视化监管平台',
        'tech_support' => '',
        // 画面检测模块视频流地址（默认 MJPEG 流，可在站点管理页自定义）
        'detect_stream_url' => 'http://127.0.0.1:8080/stream',
        // 画面检测 YOLO 检测服务 API 基础地址（画面检测页从此拉取 MJPEG 视频流 + 实时检测结果）
        'detect_api_url' => 'http://127.0.0.1:5000',
        // 数字孪生平台模型文件 URL（.glb/.gltf，由数字孪生平台页设置菜单上传）
        'twin_model' => '',
        // 空鼓声学检测音频切片提交接口地址（接口后续对接，默认留空）
        'acoustic_api_url' => '',
        // 施工画面视频流（每行一路，格式「名称,地址」，名称可省略，最多 9 路）
        'camera_streams' => '',
        // 视频流转流网关前缀（rtsp/rtmp 流经此转换为 http-flv/hls 播放）
        'stream_gateway' => '',
        // 阿里云 OSS 存储桶（数字孪生模型上传用；未配置时模型保存到本地 public/uploads/twin）
        'oss_access_key_id'     => '',   // AccessKey ID
        'oss_access_key_secret' => '',   // AccessKey Secret
        'oss_bucket'            => '',   // 存储桶名称
        'oss_endpoint'          => '',   // Endpoint，如 oss-cn-hangzhou.aliyuncs.com
        'oss_cdn_domain'        => '',   // 自定义存储桶域名（可选，生成访问 URL 时优先使用）
    ];

    /** 全部配置（含默认值兜底） */
    public static function all(): array
    {
        if (self::$cache === null) {
            $rows = Database::pdo()->query("SELECT config_key, config_value FROM site_config")->fetchAll();
            self::$cache = self::$defaults;
            foreach ($rows as $row) {
                self::$cache[$row['config_key']] = $row['config_value'];
            }
        }
        return self::$cache;
    }

    /** 读取单项 */
    public static function get(string $key, string $default = ''): string
    {
        $all = self::all();
        return $all[$key] ?? $default;
    }

    /** 批量保存（仅更新传入的键） */
    public static function save(array $data): void
    {
        $st = Database::pdo()->prepare(
            "INSERT INTO site_config (config_key, config_value) VALUES (?, ?)
             ON DUPLICATE KEY UPDATE config_value = VALUES(config_value)"
        );
        foreach ($data as $key => $value) {
            if (array_key_exists($key, self::$defaults)) {
                $st->execute([$key, (string)$value]);
            }
        }
        self::$cache = null;
    }
}
