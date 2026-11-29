<?php
/**
 * API 鉴权中间件：双通道身份认证（Token / Session）+ 角色权限校验
 * 权限标识约定（路由第 3 元素）：
 *  - 'public'：免鉴权（auth/login、auth/refresh、GET /api/site/config）
 *  - 'auth'  ：仅需登录，不校验角色权限（auth/logout、auth/profile、user/profile）
 *  - 其他    ：登录 + Permission::can() 校验（overview/process/video/message/export/user/site）
 * 身份解析顺序：请求头 Token（Authorization: Bearer <token> 或 X-Token）→ PHP Session（PC 网页）。
 * 认证失败返回 HTTP 401，权限不足返回 HTTP 403。
 */
class ApiAuth
{
    /** 当前登录用户（guard 通过后由控制器经 user() 读取） */
    private static $user = null;

    /**
     * 解析请求入参（兼容 JSON 与表单 POST，uni.request 默认 JSON）
     */
    public static function input(): array
    {
        return json_decode(file_get_contents('php://input'), true) ?: $_POST;
    }

    /**
     * 鉴权入口：不通过时输出 401/403 并终止
     * @param string $perm 路由权限标识：public / auth / 其他权限 key
     */
    public static function guard(string $perm): void
    {
        if ($perm === 'public') {
            return;
        }
        $user = self::resolve();
        if (!$user) {
            Response::unauthorized();
        }
        if ($perm !== 'auth' && !Permission::can($user, $perm)) {
            Response::forbidden();
        }
        self::$user = $user;
    }

    /**
     * 当前登录用户 {id, username, realname, phone, email, role_id, status}
     */
    public static function user(): ?array
    {
        return self::$user;
    }

    /**
     * 从请求头提取明文 token（Authorization: Bearer xxx 或 X-Token）
     */
    public static function token(): ?string
    {
        foreach (['HTTP_AUTHORIZATION', 'REDIRECT_HTTP_AUTHORIZATION'] as $key) {
            if (!empty($_SERVER[$key])) {
                $val = trim((string)$_SERVER[$key]);
                if (stripos($val, 'Bearer ') === 0) {
                    return trim(substr($val, 7));
                }
                if ($val !== '') {
                    return $val;
                }
            }
        }
        foreach (['HTTP_X_TOKEN', 'REDIRECT_HTTP_X_TOKEN'] as $key) {
            if (!empty($_SERVER[$key])) {
                return trim((string)$_SERVER[$key]);
            }
        }
        return null;
    }

    /**
     * 双通道解析身份：Token 优先，其次 Session；均无效返回 null
     * @return array|null 用户行（含 role_id / status）
     */
    private static function resolve(): ?array
    {
        $raw = self::token();
        if ($raw !== null && $raw !== '') {
            return TokenService::validate($raw);
        }
        if (!empty($_SESSION['user']['id'])) {
            $st = Database::pdo()->prepare("SELECT id, username, realname, phone, email, role_id, status FROM users WHERE id = ?");
            $st->execute([(int)$_SESSION['user']['id']]);
            $row = $st->fetch();
            if ($row && (int)$row['status'] === 1) {
                $row['id']      = (int)$row['id'];
                $row['role_id'] = (int)$row['role_id'];
                $row['status']  = (int)$row['status'];
                return $row;
            }
        }
        return null;
    }
}
