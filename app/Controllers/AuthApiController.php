<?php
/**
 * 认证接口控制器（RESTful，供 uniapp 小程序 / H5 / 第三方端调用）
 * 登录方式：用户名或手机号 + 密码（手机短信验证码登录为预留能力，暂未开放）。
 */
class AuthApiController
{
    /**
     * 登录签发 Token
     * POST /api/auth/login
     * 入参（JSON/POST）：username（用户名或手机号）, password, client?（客户端标识 mp/h5/web）
     * 返回 data：{ token, refresh_token, expires_in, refresh_expires_in, user: {id, username, realname, phone, email, role_id, role_name, status, status_text} }
     * 失败：账号或密码错误 → 401（统一提示防用户枚举）；账号禁用 → code=1
     */
    public function login(): void
    {
        $input    = ApiAuth::input();
        $account  = trim((string)($input['username'] ?? ''));
        $password = (string)($input['password'] ?? '');
        if ($account === '' || $password === '') {
            Response::error('账号与密码不能为空');
        }

        $st = Database::pdo()->prepare("SELECT * FROM users WHERE username = ? OR phone = ? LIMIT 1");
        $st->execute([$account, $account]);
        $user = $st->fetch();

        // 统一「账号或密码错误」，避免暴露账号是否存在
        if (!$user || !password_verify($password, (string)$user['password'])) {
            usleep(300000); // 轻微拖慢暴力尝试
            Response::unauthorized('账号或密码错误');
        }
        if ((int)$user['status'] !== 1) {
            Response::error('该账号已被禁用');
        }

        TokenService::gc();
        $data = TokenService::issue((int)$user['id'], (string)($input['client'] ?? ''));
        $data['user'] = $this->userPayload((int)$user['id']);
        Response::json($data);
    }

    /**
     * 刷新 Token（轮换：旧 refresh 立即失效，签发新 token 对）
     * POST /api/auth/refresh
     * 入参（JSON/POST）：refresh_token
     * 返回 data：{ token, refresh_token, expires_in, refresh_expires_in }
     * 失败：refresh_token 无效/过期/已吊销 → 401（客户端应清凭证跳登录）
     */
    public function refresh(): void
    {
        $input   = ApiAuth::input();
        $rawRef  = trim((string)($input['refresh_token'] ?? ''));
        $data    = $rawRef === '' ? null : TokenService::refresh($rawRef);
        if (!$data) {
            Response::unauthorized('刷新凭证无效或已过期，请重新登录');
        }
        Response::json($data);
    }

    /**
     * 退出登录（吊销当前 access token）
     * POST /api/auth/logout
     * 返回 data：true；无论 token 有效与否均返回成功（防探测）
     */
    public function logout(): void
    {
        $raw = ApiAuth::token();
        if ($raw !== null && $raw !== '') {
            TokenService::revoke($raw);
        }
        Response::json(true);
    }

    /**
     * 当前登录用户信息
     * GET /api/auth/profile
     * 返回 data：{ id, username, realname, phone, email, role_id, role_name, status, status_text }
     */
    public function profile(): void
    {
        $user = ApiAuth::user();
        Response::json($this->userPayload((int)$user['id']));
    }

    /**
     * 组装用户信息（联查角色名）
     * @param int $userId 用户ID
     * @return array {id, username, realname, phone, email, role_id, role_name, status, status_text}
     */
    private function userPayload(int $userId): array
    {
        $st = Database::pdo()->prepare(
            "SELECT u.id, u.username, u.realname, u.phone, u.email, u.role_id, u.status,
                    r.name AS role_name
             FROM users u LEFT JOIN roles r ON r.id = u.role_id
             WHERE u.id = ?"
        );
        $st->execute([$userId]);
        $user = $st->fetch();
        $user['id']          = (int)$user['id'];
        $user['role_id']     = (int)$user['role_id'];
        $user['status']      = (int)$user['status'];
        $user['status_text'] = $user['status'] ? '正常' : '禁用';
        $user['role_name']   = $user['role_name'] ?: '无角色';
        return $user;
    }
}
