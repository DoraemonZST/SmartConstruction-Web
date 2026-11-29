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
        'screen_name'  => '施工平台可视化监管大屏',
        'icp'          => '',
        'logo'         => '',
        'footer_text'  => '建筑工程渗漏/病害治理全流程可视化监管平台',
        'tech_support' => '',
        // 画面检测模块视频流地址（默认 MJPEG 流，可在站点管理页自定义）
        'detect_stream_url' => 'http://127.0.0.1:8080/stream',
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
