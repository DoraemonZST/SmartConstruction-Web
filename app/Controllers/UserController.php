<?php
/**
 * 用户中心控制器：用户管理 / 个人信息 / 角色权限配置
 * 说明：/api/* 接口经统一 Token/Session 双通道鉴权与角色权限校验（见 ApiAuth::guard）；
 *       页面访问（/user）仍受登录与权限校验保护。
 */
class UserController
{
    /**
     * 用户分页列表
     * GET /api/user/list?page=&limit=&keyword=
     * 返回 data：{ list: [{id, username, realname, phone, email, role_id, role_name, status, status_text, created_at}], total, page, limit }
     */
    public function list(): void
    {
        $page    = max(1, (int)($_GET['page'] ?? 1));
        $limit   = min(100, max(1, (int)($_GET['limit'] ?? 10)));
        $keyword = trim($_GET['keyword'] ?? '');

        $where = [];
        $args  = [];
        if ($keyword !== '') {
            $where[] = '(u.username LIKE ? OR u.realname LIKE ?)';
            $args[]  = '%' . $keyword . '%';
            $args[]  = '%' . $keyword . '%';
        }
        $whereSql = $where ? 'WHERE ' . implode(' AND ', $where) : '';
        $pdo = Database::pdo();

        $st = $pdo->prepare("SELECT COUNT(*) FROM users u {$whereSql}");
        $st->execute($args);
        $total = (int)$st->fetchColumn();

        $st = $pdo->prepare("SELECT u.id, u.username, u.realname, u.phone, u.email, u.role_id, u.status, u.created_at,
                                   r.name AS role_name
                            FROM users u LEFT JOIN roles r ON r.id = u.role_id
                            {$whereSql} ORDER BY u.id ASC LIMIT {$limit} OFFSET " . (($page - 1) * $limit));
        $st->execute($args);
        $list = $st->fetchAll();
        foreach ($list as &$row) {
            $row['id']         = (int)$row['id'];
            $row['role_id']    = (int)$row['role_id'];
            $row['status']     = (int)$row['status'];
            $row['status_text'] = $row['status'] ? '正常' : '禁用';
            $row['role_name']  = $row['role_name'] ?: '无角色';
        }
        Response::json(['list' => $list, 'total' => $total, 'page' => $page, 'limit' => $limit]);
    }

    /**
     * 用户详情（供编辑弹窗回显）
     * GET /api/user/detail?id=
     */
    public function detail(): void
    {
        $id = (int)($_GET['id'] ?? 0);
        $st = Database::pdo()->prepare("SELECT id, username, realname, phone, email, role_id, status, created_at FROM users WHERE id = ?");
        $st->execute([$id]);
        $user = $st->fetch();
        if (!$user) {
            Response::error('用户不存在', 404);
        }
        $user['id']      = (int)$user['id'];
        $user['role_id'] = (int)$user['role_id'];
        $user['status']  = (int)$user['status'];
        Response::json($user);
    }

    /**
     * 新增用户
     * POST /api/user/add  入参（JSON/POST）：username, password, realname, phone, email, role_id, status
     * 返回 data：{ id }
     */
    public function add(): void
    {
        $input = $this->input();
        $username = trim($input['username'] ?? '');
        $password = (string)($input['password'] ?? '');
        if ($username === '' || $password === '') {
            Response::error('账号与密码不能为空');
        }
        if (mb_strlen($password) < 6) {
            Response::error('密码长度不能少于 6 位');
        }

        $pdo = Database::pdo();
        $st = $pdo->prepare("SELECT COUNT(*) FROM users WHERE username = ?");
        $st->execute([$username]);
        if ((int)$st->fetchColumn() > 0) {
            Response::error('账号已存在');
        }

        $st = $pdo->prepare("INSERT INTO users (username, password, realname, phone, email, role_id, status) VALUES (?, ?, ?, ?, ?, ?, ?)");
        $st->execute([
            $username,
            password_hash($password, PASSWORD_DEFAULT),
            trim($input['realname'] ?? ''),
            trim($input['phone'] ?? ''),
            trim($input['email'] ?? ''),
            (int)($input['role_id'] ?? 0),
            isset($input['status']) ? (int)$input['status'] : 1,
        ]);
        Response::json(['id' => (int)$pdo->lastInsertId()]);
    }

    /**
     * 更新用户（可同时修改个人信息 / 权限配置；password 为空则不改密码）
     * POST /api/user/update  入参：id, realname, phone, email, role_id, status, password?
     */
    public function update(): void
    {
        $input = $this->input();
        $id = (int)($input['id'] ?? 0);
        $pdo = Database::pdo();
        $st = $pdo->prepare("SELECT id FROM users WHERE id = ?");
        $st->execute([$id]);
        if (!$st->fetch()) {
            Response::error('用户不存在', 404);
        }

        $st = $pdo->prepare("UPDATE users SET realname = ?, phone = ?, email = ?, role_id = ?, status = ? WHERE id = ?");
        $st->execute([
            trim($input['realname'] ?? ''),
            trim($input['phone'] ?? ''),
            trim($input['email'] ?? ''),
            (int)($input['role_id'] ?? 0),
            isset($input['status']) ? (int)$input['status'] : 1,
            $id,
        ]);

        $password = (string)($input['password'] ?? '');
        if ($password !== '') {
            if (mb_strlen($password) < 6) {
                Response::error('密码长度不能少于 6 位');
            }
            $pdo->prepare("UPDATE users SET password = ? WHERE id = ?")
                ->execute([password_hash($password, PASSWORD_DEFAULT), $id]);
        }
        Response::json(true);
    }

    /**
     * 删除用户
     * POST /api/user/delete  入参：id
     */
    public function delete(): void
    {
        $input = $this->input();
        $id = (int)($input['id'] ?? 0);
        $pdo = Database::pdo();

        $st = $pdo->prepare("SELECT username FROM users WHERE id = ?");
        $st->execute([$id]);
        $username = (string)$st->fetchColumn();
        if ($username === '') {
            Response::error('用户不存在', 404);
        }
        if ($username === 'admin') {
            Response::error('默认管理员不允许删除');
        }
        $pdo->prepare("DELETE FROM users WHERE id = ?")->execute([$id]);
        Response::json(true);
    }

    /**
     * 修改当前登录人个人信息（姓名 / 电话 / 邮箱 / 修改密码）
     * POST /api/user/profile  入参：realname, phone, email, old_password?, new_password?
     * 仅可修改本人信息（id 取当前登录人，禁止越权）；修改密码时需校验旧密码。
     */
    public function profile(): void
    {
        $input = $this->input();
        $id = (int)(ApiAuth::user()['id'] ?? 0);
        if ($id <= 0) {
            Response::unauthorized();
        }
        $pdo = Database::pdo();
        $st = $pdo->prepare("SELECT id, password FROM users WHERE id = ?");
        $st->execute([$id]);
        $user = $st->fetch();
        if (!$user) {
            Response::error('用户不存在', 404);
        }

        $st = $pdo->prepare("UPDATE users SET realname = ?, phone = ?, email = ? WHERE id = ?");
        $st->execute([
            trim($input['realname'] ?? ''),
            trim($input['phone'] ?? ''),
            trim($input['email'] ?? ''),
            $id,
        ]);

        $newPassword = (string)($input['new_password'] ?? '');
        if ($newPassword !== '') {
            if (!password_verify((string)($input['old_password'] ?? ''), $user['password'])) {
                Response::error('原密码错误');
            }
            if (mb_strlen($newPassword) < 6) {
                Response::error('新密码长度不能少于 6 位');
            }
            $pdo->prepare("UPDATE users SET password = ? WHERE id = ?")
                ->execute([password_hash($newPassword, PASSWORD_DEFAULT), $id]);
        }
        Response::json(true);
    }

    /**
     * 角色列表（权限配置）
     * GET /api/role/list
     * 返回 data：{ list: [{id, name, permissions, perms: [...], remark, user_count}], keys: [...] }
     */
    public function roleList(): void
    {
        $pdo = Database::pdo();
        $list = $pdo->query("SELECT r.id, r.name, r.permissions, r.remark,
                                   (SELECT COUNT(*) FROM users u WHERE u.role_id = r.id) AS user_count
                            FROM roles r ORDER BY r.id ASC")->fetchAll();
        foreach ($list as &$row) {
            $row['id']         = (int)$row['id'];
            $row['user_count'] = (int)$row['user_count'];
            $row['perms']      = $row['permissions'] === '*' ? ['*'] : array_values(array_filter(array_map('trim', explode(',', $row['permissions']))));
        }
        Response::json(['list' => $list, 'keys' => Permission::allKeys()]);
    }

    /**
     * 保存角色（新增 / 更新）
     * POST /api/role/save  入参：id?（为空新增）, name, permissions（逗号分隔或数组）, remark
     */
    public function roleSave(): void
    {
        $input = $this->input();
        $id   = (int)($input['id'] ?? 0);
        $name = trim($input['name'] ?? '');
        if ($name === '') {
            Response::error('角色名称不能为空');
        }

        $perms = $input['permissions'] ?? '';
        if (is_array($perms)) {
            $perms = implode(',', $perms);
        }
        $perms = trim((string)$perms);
        // 仅保留合法权限标识或 *
        $valid = array_merge(['*'], Permission::allKeys());
        $keep  = [];
        foreach (explode(',', $perms) as $p) {
            $p = trim($p);
            if ($p !== '' && in_array($p, $valid, true)) {
                $keep[] = $p;
            }
        }
        $perms = implode(',', $keep);
        $remark = trim($input['remark'] ?? '');

        $pdo = Database::pdo();
        if ($id > 0) {
            $st = $pdo->prepare("UPDATE roles SET name = ?, permissions = ?, remark = ? WHERE id = ?");
            $st->execute([$name, $perms, $remark, $id]);
        } else {
            $st = $pdo->prepare("SELECT COUNT(*) FROM roles WHERE name = ?");
            $st->execute([$name]);
            if ((int)$st->fetchColumn() > 0) {
                Response::error('角色名称已存在');
            }
            $st = $pdo->prepare("INSERT INTO roles (name, permissions, remark) VALUES (?, ?, ?)");
            $st->execute([$name, $perms, $remark]);
            $id = (int)$pdo->lastInsertId();
        }
        Response::json(['id' => $id]);
    }

    /**
     * 删除角色（有用户绑定时不允许删除）
     * POST /api/role/delete  入参：id
     */
    public function roleDelete(): void
    {
        $input = $this->input();
        $id = (int)($input['id'] ?? 0);
        if ($id === 1) {
            Response::error('默认超级管理员角色不允许删除');
        }
        $pdo = Database::pdo();
        $st = $pdo->prepare("SELECT COUNT(*) FROM users WHERE role_id = ?");
        $st->execute([$id]);
        if ((int)$st->fetchColumn() > 0) {
            Response::error('该角色下仍有用户，不允许删除');
        }
        $pdo->prepare("DELETE FROM roles WHERE id = ?")->execute([$id]);
        Response::json(true);
    }

    /**
     * 解析请求入参（兼容 JSON 与表单 POST）
     */
    private function input(): array
    {
        return json_decode(file_get_contents('php://input'), true) ?: $_POST;
    }
}
