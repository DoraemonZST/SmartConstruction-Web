<?php
/**
 * 全局配置
 * 返回数组：
 *  - db     数据库连接配置
 *  - menus  顶部导航（PHP 数组配置驱动）
 *  - status 工序状态映射（值 => 名称/颜色 class）
 */
return [
    // 数据库配置
    'db' => [
        'host'    => '127.0.0.1',
        'port'    => 3306,
        'dbname'  => 'zhgd',
        'user'    => 'zhgd',
        'pass'    => '123321',
        'charset' => 'utf8mb4',
    ],

    // 顶部一级导航（当前项高亮由路由 key 判断；key 同时作为权限标识）
    'menus' => [
        ['key' => 'overview', 'name' => '总览',     'url' => '/overview'],
        ['key' => 'process',  'name' => '工序台账', 'url' => '/process'],
        ['key' => 'video',    'name' => '视频监视', 'url' => '/video'],
        ['key' => 'message',  'name' => '消息中心', 'url' => '/message'],
        ['key' => 'export',   'name' => '资料导出', 'url' => '/export'],
        ['key' => 'user',     'name' => '用户中心', 'url' => '/user'],
        ['key' => 'site',     'name' => '站点管理', 'url' => '/site'],
    ],

    // 工序状态映射：key=数据库 status 值
    'status' => [
        0 => ['name' => '待开工', 'class' => 'st-gray'],
        1 => ['name' => '施工中', 'class' => 'st-orange'],
        2 => ['name' => '已完成', 'class' => 'st-green'],
        3 => ['name' => '已延期', 'class' => 'st-red'],
    ],
];
