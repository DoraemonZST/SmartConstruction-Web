<?php
/**
 * 登录认证控制器
 */
class AuthController
{
    /** 登录页 */
    public function showLogin(): void
    {
        View::render('login', ['error' => ''], '');
    }

    /**
     * 登录提交
     * 入参（POST）：username, password
     * 返回：成功跳转 /video，失败回到登录页
     */
    public function login(): void
    {
        $username = trim($_POST['username'] ?? '');
        $password = trim($_POST['password'] ?? '');

        $st = Database::pdo()->prepare("SELECT * FROM users WHERE username = ?");
        $st->execute([$username]);
        $user = $st->fetch();

        if ($user && password_verify($password, $user['password'])) {
            if ((int)($user['status'] ?? 1) === 0) {
                View::render('login', ['error' => '该账号已被禁用'], '');
                return;
            }
            $_SESSION['user'] = [
                'id'       => $user['id'],
                'username' => $user['username'],
                'realname' => $user['realname'],
                'role_id'  => (int)($user['role_id'] ?? 0),
            ];
            header('Location: /video');
            exit;
        }
        View::render('login', ['error' => '用户名或密码错误'], '');
    }

    /** 退出登录 */
    public function logout(): void
    {
        session_start();
        session_destroy();
        header('Location: /login');
        exit;
    }
}
