<?php
/**
 * 登录页模板
 * 变量：$error 错误提示
 * 站点名称 / Logo 来自站点配置（site_config）
 */
$site = SiteConfig::all();
?>
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>登录 - <?= htmlspecialchars($site['site_name']) ?></title>
<link rel="stylesheet" href="/assets/css/dashboard.css">
</head>
<body class="login-body">
<div class="login-box">
  <h1><?= htmlspecialchars($site['site_name']) ?></h1>
  <form method="post" action="/login">
    <label>账号</label>
    <input type="text" name="username" placeholder="请输入账号" value="admin" required>
    <label>密码</label>
    <input type="password" name="password" placeholder="请输入密码" required>
    <?php if ($error): ?><div class="login-error"><?= htmlspecialchars($error) ?></div><?php endif; ?>
    <button type="submit">登 录</button>
    <p class="login-tip">默认账号：admin / admin123</p>
  </form>
</div>
</body>
</html>
