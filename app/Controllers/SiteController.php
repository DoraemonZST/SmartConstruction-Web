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
        foreach (['site_name', 'screen_name', 'icp', 'logo', 'footer_text', 'tech_support', 'detect_stream_url', 'detect_api_url', 'twin_model', 'acoustic_api_url', 'camera_streams', 'stream_gateway', 'oss_access_key_id', 'oss_access_key_secret', 'oss_bucket', 'oss_endpoint', 'oss_cdn_domain'] as $key) {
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

    /**
     * 数字孪生平台模型上传（返回可访问 URL，前端再保存到配置 twin_model）
     * POST /api/site/twin-model  multipart/form-data 字段名：file
     * 返回 data：{ url }
     */
    public function uploadTwinModel(): void
    {
        $file = $_FILES['file'] ?? null;
        if (!$file || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
            if ($file && $file['error'] === UPLOAD_ERR_INI_SIZE) {
                Response::error('模型文件超过服务器上传大小限制（upload_max_filesize）');
            }
            Response::error('请选择要上传的模型文件');
        }
        if ($file['size'] > 200 * 1024 * 1024) {
            Response::error('模型文件不能超过 200MB');
        }

        $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
        if (!in_array($ext, ['glb', 'gltf'], true)) {
            Response::error('模型仅支持 glb / gltf 格式（推荐 glb 单文件）');
        }

        $name = 'twin_' . date('YmdHis') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
        $contentType = $ext === 'glb' ? 'model/gltf-binary' : 'model/gltf+json';

        // 已配置阿里云 OSS（AK + Bucket + Endpoint）→ 上传到 OSS，返回可访问 URL
        if (SiteConfig::get('oss_access_key_id') !== ''
            && SiteConfig::get('oss_access_key_secret') !== ''
            && SiteConfig::get('oss_bucket') !== ''
            && SiteConfig::get('oss_endpoint') !== ''
        ) {
            $url = self::putObjectToOss('twin/' . $name, $file['tmp_name'], $contentType);
            Response::json(['url' => $url, 'storage' => 'oss']);
        }

        // 未配置 OSS → 保存到本地 public/uploads/twin
        $dir = __DIR__ . '/../../public/uploads/twin';
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
        if (!move_uploaded_file($file['tmp_name'], $dir . '/' . $name)) {
            Response::error('模型保存失败');
        }
        Response::json(['url' => '/uploads/twin/' . $name, 'storage' => 'local']);
    }

    /**
     * 上传对象到阿里云 OSS（原生 REST API + V1 签名，无需 SDK）
     * 对象设为公共读（x-oss-object-acl: public-read），保证模型 URL 可直接被前端加载
     * 返回可访问 URL：配置了自定义存储桶域名时优先使用，否则用 bucket.endpoint 默认域名
     */
    private static function putObjectToOss(string $key, string $tmpPath, string $contentType): string
    {
        $bucket   = SiteConfig::get('oss_bucket');
        $endpoint = trim(preg_replace('#^https?://#i', '', SiteConfig::get('oss_endpoint')), '/');
        $host     = $bucket . '.' . $endpoint;

        // OSS V1 签名：StringToSign = PUT\n\nContent-Type\nDate\nCanonicalizedOSSHeaders\nCanonicalizedResource
        $date      = gmdate('D, d M Y H:i:s') . ' GMT';
        $aclHeader = "x-oss-object-acl:public-read\n";
        $resource  = '/' . $bucket . '/' . $key;
        $stringToSign = "PUT\n\n" . $contentType . "\n" . $date . "\n" . $aclHeader . $resource;
        $signature = base64_encode(hash_hmac('sha1', $stringToSign, SiteConfig::get('oss_access_key_secret'), true));

        $fp   = fopen($tmpPath, 'rb');
        $size = filesize($tmpPath);
        $ch   = curl_init('https://' . $host . '/' . $key);
        curl_setopt_array($ch, [
            CURLOPT_UPLOAD        => true,
            CURLOPT_INFILE        => $fp,
            CURLOPT_INFILESIZE    => $size,
            CURLOPT_CUSTOMREQUEST => 'PUT',
            CURLOPT_HTTPHEADER    => [
                'Host: ' . $host,
                'Date: ' . $date,
                'Content-Type: ' . $contentType,
                'x-oss-object-acl: public-read',
                'Authorization: OSS ' . SiteConfig::get('oss_access_key_id') . ':' . $signature,
            ],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 300,
            // 内置 CA 证书包，避免部分 Windows/PHP 环境缺少证书链导致 SSL 校验失败
            CURLOPT_CAINFO         => __DIR__ . '/../certs/cacert.pem',
        ]);
        curl_exec($ch);
        $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err    = curl_error($ch);
        curl_close($ch);
        fclose($fp);
        if ($status !== 200) {
            Response::error('OSS 上传失败（HTTP ' . $status . ($err ? '，' . $err : '') . '），请在站点管理检查 OSS 配置');
        }

        // 优先使用自定义存储桶域名生成访问 URL
        $domain = SiteConfig::get('oss_cdn_domain');
        if ($domain !== '') {
            $domain = trim(preg_replace('#^https?://#i', '', $domain), '/');
            return 'https://' . $domain . '/' . $key;
        }
        return 'https://' . $host . '/' . $key;
    }
}
