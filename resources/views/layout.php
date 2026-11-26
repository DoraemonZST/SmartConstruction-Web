<?php
/**
 * 全局布局：顶部导航 + 内容区
 * 变量：$content 页面内容、$menuKey 当前导航 key
 * 顶部导航由 app/config.php 的 $menus 数组驱动，按当前路由高亮 active
 */
$cfg   = require __DIR__ . '/../../app/config.php';
$menus = $cfg['menus'];
$menuKey = $menuKey ?? '';
$user  = $_SESSION['user'] ?? ['realname' => '游客', 'username' => 'guest'];
?>
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>PC端施工平台大屏管理系统</title>
<link rel="stylesheet" href="/assets/css/dashboard.css">
</head>
<body>
<!-- 大屏画布：1920×1080 固定设计稿，JS 等比缩放铺满 -->
<div id="screen">
  <!-- ===== 顶部导航栏 ===== -->
  <header class="topbar">
    <div class="topbar-title">
      <span class="logo-icon">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="#f7941d" stroke-width="2">
          <path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6"/>
        </svg>
      </span>
      <h1>PC端施工平台大屏管理系统</h1>
    </div>

    <!-- 一级导航（PHP 数组配置驱动） -->
    <nav class="topnav">
      <?php foreach ($menus as $m): ?>
        <a href="<?= htmlspecialchars($m['url']) ?>"
           class="topnav-item <?= $m['key'] === $menuKey ? 'active' : '' ?>">
          <?= htmlspecialchars($m['name']) ?>
        </a>
      <?php endforeach; ?>
    </nav>

    <div class="topbar-right">
      <!-- 通知铃铛（未读角标） -->
      <button class="icon-btn" id="bellBtn" title="消息中心">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>
        </svg>
        <span class="badge" id="msgBadge" style="display:none">0</span>
      </button>
      <!-- 全屏切换 -->
      <button class="icon-btn" id="fullBtn" title="全屏切换">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
        </svg>
      </button>
      <!-- 用户头像 / 退出 -->
      <div class="user-box">
        <span class="avatar"><?= mb_substr($user['realname'] ?: '用', 0, 1) ?></span>
        <span class="uname"><?= htmlspecialchars($user['realname']) ?></span>
        <a class="logout" href="/logout" title="退出登录">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>
          </svg>
        </a>
      </div>
    </div>
  </header>

  <!-- ===== 页面内容 ===== -->
  <div class="page-body">
    <?= $content ?>
  </div>
</div>

<script src="/assets/js/echarts.min.js"></script>
<script src="/assets/js/countup.umd.js"></script>
<script src="/assets/js/flv.min.js"></script>
<script src="/assets/js/hls.min.js"></script>
<script src="/assets/js/scale.js"></script>
<script src="/assets/js/dashboard.js"></script>
</body>
</html>
