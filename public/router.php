<?php
/**
 * PHP 内置服务器路由脚本
 * 启动：php -S 0.0.0.0:8000 public/router.php
 * 作用：静态资源直接返回，其余请求交给 index.php 分发
 */
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$file = __DIR__ . $path;

// 静态资源（js/css/图片等）直接输出
if ($path !== '/' && is_file($file)) {
    return false;
}

require __DIR__ . '/index.php';
