<?php
/**
 * 入口文件：路由分发
 * 说明：
 *  - 自动加载 app/core 与 app/Controllers 下的类
 *  - Web 页面需登录（/login 除外）；API 未登录返回 code 401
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
$needAuth = !in_array($uri, ['/login'], true);
if ($needAuth && empty($_SESSION['user'])) {
    if ($isApi) {
        Response::error('未登录或会话已过期', 401);
    }
    header('Location: /login');
    exit;
}

// ---------- 调用控制器 ----------
[$class, $action] = $handler;
(new $class())->$action($params);
