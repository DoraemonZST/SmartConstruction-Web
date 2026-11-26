<?php
/**
 * Web 页面路由
 * 格式：'METHOD /path/{param}' => [控制器类, 方法名]
 */
return [
    'GET  /'          => [PageController::class, 'video'],
    'GET  /overview'  => [PageController::class, 'overview'],
    'GET  /process'   => [PageController::class, 'process'],
    'GET  /video'     => [PageController::class, 'video'],
    'GET  /message'   => [PageController::class, 'message'],
    'GET  /export'    => [PageController::class, 'export'],

    // 登录认证
    'GET  /login'     => [AuthController::class, 'showLogin'],
    'POST /login'     => [AuthController::class, 'login'],
    'GET  /logout'    => [AuthController::class, 'logout'],
];
