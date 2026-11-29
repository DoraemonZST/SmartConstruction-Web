<?php
/**
 * 站点管理控制器：网站名称 / 大屏显示名称 / 备案号 / Logo / 底部文字 / 技术支持方
 * 说明：/api/* 接口免登录验证（供小程序等第三方端调用）；页面访问（/site）受登录与权限保护。
 */
class SiteController
{
    /**
     * 获取站点配置
     * GET /api/site/config
     * 返回 data：{ list: [{config_key, config_name, config_value}], map: {key: value} }
     */
    public function config(): void
    {
        $rows = Database::pdo()->query("SELECT config_key, config_name, config_value FROM site_config ORDER BY id ASC")->fetchAll();
        $map  = [];
        foreach ($rows as $row) {
            $map[$row['config_key']] = $row['config_value'];
        }
        // 缺失的键补默认值，保证前端表单完整
        foreach (SiteConfig::all() as $key => $value) {
            if (!array_key_exists($key, $map)) {
                $map[$key] = $value;
            }
        }
        Response::json(['list' => $rows, 'map' => $map]);
    }

    /**
     * 保存站点配置（仅提交需要修改的键）
     * POST /api/site/config  入参（JSON/POST）：site_name?, screen_name?, icp?, logo?, footer_text?, tech_support?
     */
    public function save(): void
    {
        $input = json_decode(file_get_contents('php://input'), true) ?: $_POST;
        $data  = [];
        foreach (['site_name', 'screen_name', 'icp', 'logo', 'footer_text', 'tech_support', 'detect_stream_url'] as $key) {
            if (array_key_exists($key, $input)) {
                $data[$key] = trim((string)$input[$key]);
            }
        }
        if (!$data) {
            Response::error('没有需要保存的配置');
        }
        if (array_key_exists('site_name', $data) && $data['site_name'] === '') {
            Response::error('网站名称不能为空');
        }
        SiteConfig::save($data);
        Response::json(true);
    }

    /**
     * 站点 Logo 上传（返回可访问的 URL，需自行保存到配置）
     * POST /api/site/logo  multipart/form-data 字段名：file
     * 返回 data：{ url }
     */
    public function uploadLogo(): void
    {
        $file = $_FILES['file'] ?? null;
        if (!$file || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            Response::error('请选择要上传的 Logo 文件');
        }
        if ($file['size'] > 2 * 1024 * 1024) {
            Response::error('Logo 文件不能超过 2MB');
        }

        $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
        if (!in_array($ext, ['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'], true)) {
            Response::error('Logo 仅支持 png/jpg/jpeg/gif/svg/webp 格式');
        }

        $dir = __DIR__ . '/../../public/uploads';
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
        $name = 'logo_' . date('YmdHis') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
        if (!move_uploaded_file($file['tmp_name'], $dir . '/' . $name)) {
            Response::error('Logo 保存失败');
        }
        Response::json(['url' => '/uploads/' . $name]);
    }
}
