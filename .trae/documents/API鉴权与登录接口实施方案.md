# API Token 鉴权 + RESTful 登录接口 实施方案

## Context
为满足 uniapp 小程序端对接，需为全部 `/api/*` 业务接口补齐鉴权：目前 `public/index.php` L56-60 对 `/api/*` 完全免登录，存在越权风险。本次实现：
1. 统一鉴权中间件（Token 身份认证，未登录返回标准 401）；
2. RESTful 登录接口（**仅账号密码**，支持用户名或手机号+密码；短信/验证码登录不做，文档标注预留）；
3. Token 有效期管理与自动刷新（滑动续期 + refresh 轮换）；
4. Token 认证 + 角色权限映射（复用 `Permission` 7 标识，无权限 403）；
5. 联调测试 + 文档（docs/API.md、README.md）。

**已拍板决策**：① PC 端双通道兼容——Token 或 Session 任一有效即通过，dashboard.js 零改动、`window.open('/api/process/export')` 不受影响；② 不做短信模块；③ 权限深度到角色权限映射（403）。

响应约定不变：`{code, msg, data}`；错误码扩展为 `0` 成功 / `1` 业务错误 / `401` 未授权 / `403` 无权限 / `404` 不存在。

## 新增文件

### 1. `database/migrations/003_auth_token.sql`
参照 002 幂等风格（`USE zhgd;` + `CREATE TABLE IF NOT EXISTS`）建 `api_tokens` 表：
`id` PK、`user_id` INT、`token_hash` CHAR(64) UNIQUE、`refresh_token_hash` CHAR(64) UNIQUE、`access_expire_at` DATETIME、`refresh_expire_at` DATETIME、`client` VARCHAR(50)、`last_used_at` DATETIME、`created_at`、`updated_at ON UPDATE`，KEY `idx_user_id`、KEY `idx_refresh_expire`。InnoDB utf8mb4。**只存 sha256 哈希，不存明文 token**。

### 2. `app/core/TokenService.php`（类名=文件名，自动加载）
- `issue(int $userId, string $client = ''): array` → `{token, refresh_token, expires_in:7200, refresh_expires_in:2592000}`；明文 `bin2hex(random_bytes(32))`。
- `validate(string $raw): ?array` → sha256 查表 → 校验 `access_expire_at`、用户 `status=1` → **滑动续期**（剩余 < 3600s 时延长至 now+7200，token 值不变，客户端无感）→ 更新 `last_used_at`。
- `refresh(string $rawRefresh): ?array` → 校验 `refresh_expire_at` → 吊销旧记录 → `issue()` 新对（**轮换**，旧 refresh 复用即失效）。
- `revoke(string $raw)` / `revokeAll(int $userId)` / `gc()`（清理过期记录，登录时机调用）。

### 3. `app/core/ApiAuth.php`
- `input(): array` — `json_decode(file_get_contents('php://input'), true) ?: $_POST`（与现有控制器 4 处同写式一致，兼容 uni.request JSON）。
- `guard(string $perm): void` — `public` 直接放行；否则双通道取身份：① Token → `TokenService::validate()`；② `$_SESSION['user']`（PC）→ 按 id 回查 users；都无 → `Response::unauthorized()`；`$perm` 非 `public/auth` 且 `!Permission::can($user, $perm)` → `Response::forbidden()`。通过后存 `self::$user`。
- `user(): ?array` — 控制器取当前用户。
- Token 提取顺序：`HTTP_AUTHORIZATION`（去 `Bearer `）→ `HTTP_X_TOKEN` → `REDIRECT_HTTP_*` 兼容项；不依赖 `getallheaders()`（php -S 不可靠）。

### 4. `app/Controllers/AuthApiController.php`
统一入参 `ApiAuth::input()`：
- `POST /api/auth/login` — 入参 `username`（用户名或手机号均可）+ `password`；查询 `WHERE username=? OR phone=?`；**失败统一「账号或密码错误」防用户枚举**；密码正确但 `status=0` → 「该账号已被禁用」；成功 → `TokenService::issue()` + `gc()`，返回 `data={token, refresh_token, expires_in, refresh_expires_in, user:{id,username,realname,phone,email,role_id,role_name,status,status_text}}`。
- `POST /api/auth/refresh` — 入参 `refresh_token` → 轮换新对。
- `POST /api/auth/logout` — 吊销当前 token（token 无效也返回成功，防探测）。
- `GET /api/auth/profile` — 返回当前登录用户信息（联查 role_name）。

## 修改文件

### 5. `app/core/Response.php`
新增 `unauthorized(string $msg='未登录或登录已过期')`（http_response_code(401) + body code=401）、`forbidden(string $msg='无权限访问')`（403）。现有 `json/error` 不动。

### 6. `routes/api.php`
每条业务路由加**第 3 元素权限标识**（web 路由保持 2 元素，`$handler[2] ?? 'public'` 读取，已验证 `[$class,$action]=$handler` 解构兼容）：

| 路由 | 权限标识 |
|---|---|
| `POST /api/auth/login`、`POST /api/auth/refresh` | `public` |
| `POST /api/auth/logout`、`GET /api/auth/profile`、`POST /api/user/profile` | `auth`（仅需登录） |
| `GET /api/stats/*` | `overview` |
| `GET /api/camera/*` | `video` |
| `GET /api/process/list`、`POST /api/report/add`、`GET /api/worker|report|alarm/list` | `process` |
| `GET /api/process/export` | `export` |
| `GET|POST /api/message/*` | `message` |
| `GET /api/user/list|detail`、`POST /api/user/add|update|delete`、`GET|POST /api/role/*` | `user` |
| `GET /api/site/config` | `public`（登录页品牌展示需要） |
| `POST /api/site/config`、`POST /api/site/logo` | `site` |

### 7. `public/index.php`
L56 注释改述；原 session 鉴权块之后插入：`if ($isApi) { ApiAuth::guard($handler[2] ?? 'public'); }`。

### 8. `app/Controllers/UserController.php`
`profile()` 改为从 `ApiAuth::user()` 取当前用户 id（修复现信任入参 `id` 可改任意用户资料的越权；admin 改他人仍走 `/api/user/update`）。

### 9. 文档
- `docs/API.md`：鉴权总览改「Token/Session 双通道」；新增「认证接口」章节（login/refresh/logout/profile 全参数/响应字段/示例，uniapp `uni.request` 带 `Authorization: Bearer` 头示例 + 401→refresh→重试拦截器示例；验证码登录标注预留）；错误码表补 401/403；修正 L279 `/api/stats/cockpit`→`/api/stats/overview`；变更记录加条目。
- `README.md`：L142/L188 两处「API 免登录」声明改为双通道鉴权说明。

## 验证（联调测试清单）
环境：`D:\phpstudy_pro\Extensions\php\php8.2.9nts\php.exe -S 127.0.0.1:8000 -t public public/router.php`；先执行 003 SQL（PHP 脚本读 `app/config.php` 连库，**命令行禁止明文密码**）。
1. 未登录 `GET /api/stats/overview` → HTTP 401 + `{code:401}`（验收点1）。
2. 伪/超长 token → 401。
3. `POST /api/auth/login`（JSON body，admin/admin123）→ token + user（验收点2/3）；用户名或手机号+密码均可；错误账号/密码同一提示；禁用账号拒绝。
4. `Authorization: Bearer` 与 `X-Token` 两种头调接口均 200（验收点4 Token 提取）。
5. DB 改 `access_expire_at` 过期 → 401；调 `POST /api/auth/refresh` 换新对后恢复 200，旧 refresh 复用 → 401（轮换）。
6. 滑动续期：连续请求后复查 `access_expire_at` 延长（PHP 脚本查库）。
7. `POST /api/auth/logout` 后原 token → 401。
8. 越权：普通用户（role_id=3，权限 overview,video）token 调 `/api/user/list` → HTTP 403（验收点4 越权防护）。
9. 双通道回归（验收点5）：session 登录后 dashboard 全功能正常、`window.open('/api/process/export')` 出 CSV、退出后 api() 跳 /login。
10. 003 SQL 重复执行验幂等。
