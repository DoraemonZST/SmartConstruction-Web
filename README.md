# PC端施工平台大屏管理系统

建筑工程渗漏/病害治理全流程可视化监管大屏。深色科技风（深蓝 `#0a1a33` + 橙色 `#f7941d` + 蓝色 `#2f7ff5`），适配 1920×1080 及以上分辨率，浏览器全屏铺满、等比缩放。

- 后端：PHP 8.x 原生 MVC（自研轻量路由 / PDO）
- 数据库：MySQL 8.0（兼容 5.7）
- 前端：原生 HTML/CSS/JS + ECharts 5 + countUp + flv.js / hls.js（预留）

---

## 一、环境要求

| 项目 | 要求 |
| --- | --- |
| PHP | 8.0 及以上（需开启 pdo_mysql、mbstring、json） |
| MySQL | 5.7 / 8.0 |
| 浏览器 | Chrome / Edge 等现代浏览器 |

本项目基于 phpstudy_pro 环境开发验证（PHP 8.2.9 NTS，MySQL 5.7.26）。

## 二、目录结构

```
SmartConstruction/
├── app/
│   ├── Controllers/            # 控制器
│   │   ├── AuthController.php      # 登录/退出
│   │   ├── PageController.php      # 页面渲染
│   │   ├── StatController.php      # 统计接口（驾驶舱/状态分布/报验趋势）
│   │   ├── CameraController.php    # 摄像头/通道接口
│   │   ├── ProcessController.php   # 工序台账/报验/导出
│   │   └── DataController.php      # 施工员/报验/告警/消息数据
│   ├── core/                   # 核心类
│   │   ├── Database.php            # PDO 单例
│   │   ├── Response.php            # 统一 JSON 输出
│   │   └── View.php                # 视图渲染
│   └── config.php              # 全局配置（数据库、导航 $menus、状态映射）
├── database/
│   ├── migrations/001_create_tables.sql  # 建表 SQL
│   └── seeders/seed.php                  # 种子数据（含默认账号）
├── public/                     # Web 文档根目录
│   ├── index.php               # 入口文件
│   ├── router.php              # PHP 内置服务器路由脚本
│   └── assets/
│       ├── css/dashboard.css   # 大屏样式（深色科技风/发光边框/缩放）
│       └── js/
│           ├── dashboard.js    # 图表/九宫格/表格/30 秒自动刷新
│           ├── scale.js        # transform:scale() 等比缩放
│           ├── echarts.min.js  # ECharts 5
│           ├── countup.umd.js  # 数字滚动动画
│           ├── flv.min.js      # FLV 播放（预留）
│           └── hls.min.js      # HLS 播放（预留）
├── resources/views/            # 视图（PHP 模板）
│   ├── layout.php              # 公共布局（顶部导航/左侧数据栏）
│   ├── login.php               # 登录页
│   ├── dashboard.php           # 视频监视主大屏（默认页）
│   ├── overview.php            # 总览
│   ├── process.php             # 工序台账
│   ├── message.php             # 消息中心
│   └── export.php              # 资料导出
└── routes/
    ├── web.php                 # 页面路由
    └── api.php                 # API 路由
```

## 三、安装步骤

### 1. 创建数据库并导入表结构

用 phpstudy 自带 phpMyAdmin 或命令行执行：

```bash
# 创建数据库（用户名/密码：zhgd / 123321）
mysql -u zhgd -p123321 -e "CREATE DATABASE IF NOT EXISTS zhgd DEFAULT CHARSET utf8mb4;"

# 导入建表 SQL
mysql -u zhgd -p123321 zhgd < database/migrations/001_create_tables.sql
```

### 2. 导入种子数据

```bash
D:\phpstudy_pro\Extensions\php\php8.2.9nts\php.exe database/seeders/seed.php
```

种子数据包含：3 个项目、220 条工序、12 名人员、9 路摄像头（含 1 路离线）、近 7 日报验记录、告警与消息，以及默认管理员账号。

### 3. 配置数据库连接

编辑 `app/config.php`，按实际环境修改：

```php
'db' => [
    'host'    => '127.0.0.1',
    'port'    => 3306,
    'dbname'  => 'zhgd',
    'user'    => 'zhgd',
    'pass'    => '123321',
    'charset' => 'utf8mb4',
],
```

顶部导航菜单同样在该文件中由 PHP 数组 `$menus` 配置驱动，按当前路由自动高亮。

### 4. 启动服务

> **重要**：必须用 `-t public` 指定文档根目录为 `public/`，否则静态资源（CSS/JS/图片）会 404。

```bash
D:\phpstudy_pro\Extensions\php\php8.2.9nts\php.exe -S 0.0.0.0:8000 -t public public/router.php
```

浏览器访问：`http://localhost:8000/`（默认进入「视频监视」主大屏）。

若使用 Apache/Nginx，将站点根目录指向 `public/`，并将请求重写到 `index.php` 即可（参考 `public/.htaccess`）。

## 四、默认账号

| 账号 | 密码 |
| --- | --- |
| admin | admin123 |

## 五、API 接口清单

统一返回结构：`{ "code": 0, "msg": "ok", "data": {...} }`（未登录返回 `code=401`）。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/stats/overview` | 驾驶舱指标：项目总数、工序完成率、报验照片、在线人员、告警待处理 |
| GET | `/api/stats/process-status` | 工序状态分布（已完成/施工中/待开工/已延期） |
| GET | `/api/stats/report-trend` | 近 7 日报验趋势（报验数量/通过数量） |
| GET | `/api/camera/list` | 摄像头列表（id、name、process_name、stream_url、cover_img、status、channel、record_time） |
| GET | `/api/camera/{id}/channel` | 摄像头多通道列表 |
| GET | `/api/process/list?page=1&limit=10&status=&keyword=&sort=` | 工序台账分页（支持状态筛选、名称搜索、按开工时间排序） |
| GET | `/api/process/export?type=process\|report\|alarm` | CSV 导出（工序台账/报验趋势/告警记录，带 UTF-8 BOM） |
| POST | `/api/report/add` | 新增报验 |
| GET | `/api/worker/list` | 施工员/安全员列表 |
| GET | `/api/report/list` | 实时报验列表 |
| GET | `/api/alarm/list` | 实时告警列表 |
| GET | `/api/message/list` | 消息列表 |
| POST | `/api/message/read` | 标记消息已读 |

页面路由：`/`（视频监视）、`/overview`、`/process`、`/video`、`/message`、`/export`、`/login`、`/logout`。

## 六、功能要点

- **顶部导航**：标题「PC端施工平台大屏管理系统」；Tab 切换（总览/工序台账/视频监视/消息中心/资料导出），当前项橙色渐变高亮+发光边框；铃铛未读角标、全屏切换、用户头像/退出。
- **左侧数据栏（25%）**：
  - 项目驾驶舱：项目总数、工序完成率（大号橙色）、报验照片、在线人员、告警待处理（红色角标），数字 countUp 滚动动画；
  - 工序状态分布：ECharts 环形图，外圈整数百分比标签，右侧图例带数量；
  - 近 7 日报验趋势：双系列柱状图（橙=报验数量、蓝=通过数量），悬浮 tooltip。
- **右侧视频监视（75%）**：3×3 九宫格，圆角橙色细边框、hover 发光放大；左上工序标签、右上「通道▸」切换弹窗、右下录制时长；已预留 `<video>` + flv.js / hls.js 实时流容器（接入 `stream_url` 即可播放）；离线摄像头显示「信号丢失」遮罩。
- **底部工序台账（约 180px）**：四个 Tab（工序台账/施工员/实时报验/实时告警）+ 新增报验 + 导出；彩色状态标签（已完成绿/施工中橙/待开工灰/已延期红）；分页、按名称/状态筛选、按开工时间排序，AJAX 异步渲染。
- **自动刷新**：驾驶舱与趋势统计数据每 30 秒自动刷新一次。
- **大屏适配**：`transform: scale()` 按 1920×1080 设计稿等比缩放，监听 `resize`。

## 七、常见问题

1. **页面无样式 / 图片 404**：启动命令缺少 `-t public`，请按第三节命令重新启动。
2. **CSV 导出乱码**：导出文件已带 UTF-8 BOM，可用 Excel/WPS 直接打开。
3. **数据库连接失败**：确认 MySQL 服务已启动，并核对 `app/config.php` 中的账号密码（默认 zhgd / 123321）。
