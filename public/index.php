<?php
/**
 * 入口文件：路由分发
 * 说明：
 *  - 自动加载 app/core 与 app/Controllers 下的类
 *  - Web 页面需登录（/login 除外，Session 通道）
 *  - API 接口统一 Token 鉴权（小程序等第三方端，携带 Authorization: Bearer <token>；
 *    兼容 PC 端 Session 通道，路由第 3 元素为权限标识，public 免登录）
 */
declare(strict_types=1);

session_start();

// ---------- 自动加载 ----------
spl_autoload_register(function ($class) {
    foreach (['core', 'Controllers'] as $dir) {
        $file = __DIR__ . '/../app/' . $dir . '/' . $class . '.php';
        if (is_file($file)) {
            require $file;
            return;
        }
    }
});

// ---------- 路由匹配 ----------
$method = $_SERVER['REQUEST_METHOD'];
$uri    = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$uri    = rtrim($uri, '/') ?: '/';

$isApi = strpos($uri, '/api/') === 0;
$routes = array_merge(require __DIR__ . '/../routes/web.php', require __DIR__ . '/../routes/api.php');

$handler = null;
$params  = [];
foreach ($routes as $route => $target) {
    [$m, $pattern] = preg_split('#\s+#', trim($route), 2);
    if ($m !== $method) {
        continue;
    }
    $regex = '#^' . preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', $pattern) . '$#';
    if (preg_match($regex, $uri, $matches)) {
        $handler = $target;
        $params  = $matches;
        break;
    }
}

if ($handler === null) {
    if ($isApi) {
        Response::error('接口不存在', 404);
    }
    http_response_code(404);
    echo '404 Not Found';
    exit;
}

// ---------- 登录鉴权 ----------
// Web 页面：Session 登录校验（/login 除外）
if (!$isApi && !in_array($uri, ['/login'], true) && empty($_SESSION['user'])) {
    header('Location: /login');
    exit;
}
// API：统一 Token/Session 双通道鉴权 + 角色权限校验（路由第 3 元素为权限标识，缺省 public）
if ($isApi) {
    ApiAuth::guard($handler[2] ?? 'public');
}

// ---------- 调用控制器 ----------
[$class, $action] = $handler;
(new $class())->$action($params);
