# 智慧工地大屏管理系统 — API 文档

- **基准路径**：`http://localhost:8000`（按实际部署域名替换）
- **认证方式**：**Token 鉴权**（登录接口换取 Token，业务接口请求头携带 `Authorization: Bearer <token>` 或 `X-Token: <token>`；兼容 PC 端 Session Cookie 通道，二者任一有效即通过）
- **请求格式**：GET 参数通过 URL Query；POST 参数支持 `application/json` 与 `application/x-www-form-urlencoded`
- **响应格式**：统一 JSON 包装

```json
{
  "code": 0,
  "msg": "ok",
  "data": {}
}
```

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| code | int | `0` 成功；`1` 参数/业务错误（msg 为原因）；`401` 未登录/Token 无效或过期；`403` 已登录但无权限；`404` 资源不存在 |
| msg | string | 提示信息 |
| data | object/array | 业务数据（详见各接口） |

> `401`/`403` 同时返回对应的真实 HTTP 状态码（便于 uniapp `uni.request` 拦截器识别），其余情况 HTTP 状态码恒为 `200`。

---

## 零、认证接口

### 0.1 账号密码登录

`POST /api/auth/login`

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| username | string | 是 | 登录账号或手机号 |
| password | string | 是 | 登录密码 |
| client | string | 否 | 客户端标识（如 `uniapp`），便于区分登录来源 |

> 手机号+短信验证码登录为**预留能力**（本版仅账号密码登录，未内置短信模块）。

**返回 data**

```json
{
  "token": "9f8c2e…（64位十六进制）",
  "refresh_token": "3a71bd…（64位十六进制）",
  "expires_in": 7200,
  "refresh_expires_in": 2592000,
  "user": {
    "id": 1,
    "username": "admin",
    "realname": "系统管理员",
    "phone": "13800000000",
    "email": "admin@example.com",
    "role_id": 1,
    "role_name": "超级管理员",
    "status": 1,
    "status_text": "正常"
  }
}
```

**错误**

| code | HTTP | 场景 |
| --- | --- | --- |
| 401 | 401 | 账号或密码错误（防枚举，统一提示） |
| 1 | 200 | 该账号已被禁用 / 参数为空 |

### 0.2 刷新 Token（自动续期）

`POST /api/auth/refresh`

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| refresh_token | string | 是 | 登录时返回的刷新凭证 |

**返回 data**：与登录相同的新 Token 对（`token`/`refresh_token`/`expires_in`/`refresh_expires_in`）。

**机制说明**：

- **滑动续期**：携带有效 `token` 请求任意业务接口时，若剩余有效期不足 1 小时，服务端自动延长有效期（Token 值不变，客户端无感）。
- **刷新轮换**：每次调用刷新接口均签发**新的** refresh_token，旧 refresh_token 立即失效（防重放）。
- access Token 有效期 **2 小时**（7200s），refresh Token 有效期 **30 天**（2592000s）。

**错误**：刷新凭证无效或已过期 → `code=401`，HTTP 401（需重新登录）。

### 0.3 退出登录

`POST /api/auth/logout`（需登录，携带 Token）

- 吊销当前 Token 对；未携带有效 Token 时也返回成功（防探测）。
- **返回 data**：`true`

### 0.4 获取当前登录人信息

`GET /api/auth/profile`（需登录，携带 Token）

**返回 data**：同 0.1 的 `user` 对象。

### 0.5 uniapp 小程序端对接示例

```js
// request.js —— 统一请求封装
const BASE_URL = 'http://localhost:8000';

function request(options) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: BASE_URL + options.url,
      method: options.method || 'GET',
      data: options.data || {},
      header: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + uni.getStorageSync('token')   // 或 X-Token
      },
      success: async (res) => {
        if (res.statusCode === 401) {
          // Token 失效：尝试用 refresh_token 自动刷新后重试一次
          const refreshed = await refreshToken();
          if (refreshed) return resolve(await request(options));
          uni.removeStorageSync('token');
          uni.removeStorageSync('refresh_token');
          uni.navigateTo({ url: '/pages/login/login' });   // 跳转登录页
          return reject(res.data);
        }
        if (res.statusCode === 403) {
          uni.showToast({ title: '无权限访问', icon: 'none' });
          return reject(res.data);
        }
        if (res.data.code !== 0) {
          uni.showToast({ title: res.data.msg, icon: 'none' });
          return reject(res.data);
        }
        resolve(res.data.data);
      },
      fail: reject
    });
  });
}

async function refreshToken() {
  const refreshToken = uni.getStorageSync('refresh_token');
  if (!refreshToken) return false;
  const res = await new Promise((r) => uni.request({
    url: BASE_URL + '/api/auth/refresh',
    method: 'POST',
    data: { refresh_token: refreshToken },
    success: r, fail: r
  }));
  if (res.statusCode === 200 && res.data.code === 0) {
    uni.setStorageSync('token', res.data.data.token);
    uni.setStorageSync('refresh_token', res.data.data.refresh_token);
    return true;
  }
  return false;
}

// 登录调用示例
// const data = await request({ url: '/api/auth/login', method: 'POST',
//   data: { username: 'admin', password: 'admin123', client: 'uniapp' } });
// uni.setStorageSync('token', data.token);
// uni.setStorageSync('refresh_token', data.refresh_token);
```

### 0.6 接口权限映射

除 `public` 接口外，调用需登录且角色需具备对应权限标识（角色 `*` 为全部权限）：

| 权限标识 | 受限接口 |
| --- | --- |
| public | `POST /api/auth/login`、`POST /api/auth/refresh`、`GET /api/site/config` |
| auth（仅需登录） | `POST /api/auth/logout`、`GET /api/auth/profile`、`POST /api/user/profile` |
| overview | `GET /api/stats/*` |
| video | `GET /api/camera/*` |
| process | `GET /api/process/list`、`POST /api/report/add`、`GET /api/worker/list`、`GET /api/report/list`、`GET /api/alarm/list` |
| export | `GET /api/process/export` |
| message | `GET /api/message/list`、`POST /api/message/read` |
| user | `/api/user/*`（除 profile）、`/api/role/*` |
| site | `POST /api/site/config`、`POST /api/site/logo` |

---

## 一、用户中心

### 1.1 用户分页列表

`GET /api/user/list`

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| page | int | 否 | 页码，默认 1 |
| limit | int | 否 | 每页条数，默认 10，最大 100 |
| keyword | string | 否 | 按登录账号/姓名模糊搜索 |

**返回 data**

```json
{
  "list": [
    {
      "id": 1,
      "username": "admin",
      "realname": "系统管理员",
      "phone": "138****0000",
      "email": "admin@example.com",
      "role_id": 1,
      "role_name": "超级管理员",
      "status": 1,
      "status_text": "正常",
      "created_at": "2026-11-26 10:00:00"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 10
}
```

### 1.2 用户详情

`GET /api/user/detail`

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | int | 是 | 用户 ID |

**返回 data**

```json
{
  "id": 1,
  "username": "admin",
  "realname": "系统管理员",
  "phone": "138****0000",
  "email": "admin@example.com",
  "role_id": 1,
  "status": 1,
  "created_at": "2026-11-26 10:00:00"
}
```

### 1.3 新增用户

`POST /api/user/add`

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| username | string | 是 | 登录账号（唯一） |
| password | string | 是 | 登录密码，不少于 6 位 |
| realname | string | 否 | 姓名 |
| phone | string | 否 | 联系电话 |
| email | string | 否 | 邮箱 |
| role_id | int | 否 | 角色 ID，0=无角色（按普通用户权限），默认 0 |
| status | int | 否 | 1=正常（默认），0=禁用 |

**返回 data**：`{ "id": 3 }`（新用户 ID）

**错误**：账号为空/密码少于 6 位/账号已存在（`code=1`，msg 为原因）

### 1.4 更新用户

`POST /api/user/update`

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | int | 是 | 用户 ID |
| realname | string | 否 | 姓名 |
| phone | string | 否 | 联系电话 |
| email | string | 否 | 邮箱 |
| role_id | int | 否 | 角色 ID |
| status | int | 否 | 1=正常，0=禁用 |
| password | string | 否 | 新密码（为空则不修改），不少于 6 位 |

**返回 data**：`true`

**错误**：用户不存在（`code=404`）/密码少于 6 位（`code=1`）

### 1.5 删除用户

`POST /api/user/delete`

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | int | 是 | 用户 ID |

**返回 data**：`true`

**错误**：用户不存在（`code=404`）/默认 `admin` 账号不允许删除（`code=1`）

### 1.6 修改个人信息（含改密）

`POST /api/user/profile`（仅可修改**当前登录人**，id 取自 Token/Session 身份）

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| realname | string | 否 | 姓名 |
| phone | string | 否 | 联系电话 |
| email | string | 否 | 邮箱 |
| old_password | string | 条件 | 修改密码时必填，原密码 |
| new_password | string | 否 | 新密码（为空则不改密），不少于 6 位 |

**返回 data**：`true`

**错误**：原密码错误 / 新密码少于 6 位（`code=1`）

---

## 二、角色与权限配置

权限标识与导航模块一一对应：

| 标识 | 模块 | 标识 | 模块 |
| --- | --- | --- | --- |
| `overview` | 总览 | `export` | 资料导出 |
| `process` | 工序台账 | `user` | 用户中心 |
| `video` | 视频监视 | `site` | 站点管理 |
| `message` | 消息中心 | `*` | 全部权限 |

### 2.1 角色列表

`GET /api/role/list`

**返回 data**

```json
{
  "list": [
    {
      "id": 1,
      "name": "超级管理员",
      "permissions": "*",
      "perms": ["*"],
      "remark": "拥有全部模块权限，含用户中心与站点管理",
      "user_count": 1
    }
  ],
  "keys": ["overview", "process", "video", "message", "export", "user", "site"]
}
```

### 2.2 新增/更新角色（权限配置）

`POST /api/role/save`

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | int | 否 | 角色 ID；为空=新增，>0=更新 |
| name | string | 是 | 角色名称（新增时唯一） |
| permissions | string/array | 否 | 权限标识，逗号分隔（如 `overview,video`）或数组；空=无权限 |
| remark | string | 否 | 备注 |

非法权限标识会被自动过滤；传 `*` 表示全部权限。

**返回 data**：`{ "id": 2 }`

### 2.3 删除角色

`POST /api/role/delete`

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| id | int | 是 | 角色 ID |

**错误**：默认超级管理员角色（id=1）不允许删除；角色下仍有用户不允许删除（`code=1`）

---

## 三、站点管理

站点配置为键值结构，全部键如下：

| 配置键 | 名称 | 说明 |
| --- | --- | --- |
| `site_name` | 网站名称 | 浏览器标题、登录页标题 |
| `screen_name` | 大屏显示名称 | 大屏顶部导航栏标题（为空时回退为网站名称） |
| `icp` | 备案号 | 底部栏展示，链接至工信部备案系统 |
| `logo` | 站点 Logo | 图片 URL（建议通过上传接口获得），为空时显示默认图标 |
| `footer_text` | 底部文字 | 底部栏左侧文字 |
| `tech_support` | 技术支持方 | 底部栏"技术支持：xxx" |

### 3.1 获取站点配置

`GET /api/site/config`

**返回 data**

```json
{
  "list": [
    { "config_key": "site_name", "config_name": "网站名称", "config_value": "PC端施工平台大屏管理系统" }
  ],
  "map": {
    "site_name": "PC端施工平台大屏管理系统",
    "screen_name": "施工平台可视化监管大屏",
    "icp": "",
    "logo": "",
    "footer_text": "建筑工程渗漏/病害治理全流程可视化监管平台",
    "tech_support": ""
  }
}
```

### 3.2 保存站点配置

`POST /api/site/config`（仅提交需要修改的键，其余保持不变）

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| site_name | string | 否 | 网站名称（不允许为空） |
| screen_name | string | 否 | 大屏显示名称 |
| icp | string | 否 | 备案号 |
| logo | string | 否 | 站点 Logo URL |
| footer_text | string | 否 | 底部文字 |
| tech_support | string | 否 | 技术支持方 |

**返回 data**：`true`

### 3.3 上传站点 Logo

`POST /api/site/logo`

- Content-Type：`multipart/form-data`
- 文件字段名：`file`
- 限制：png/jpg/jpeg/gif/svg/webp，不超过 2MB
- 存储：`public/uploads/logo_YYYYMMDDHHmmss_xxxxxxxx.<ext>`，访问路径 `/uploads/<文件名>`

**返回 data**：`{ "url": "/uploads/logo_20261126120000_ab12cd34.png" }`

> 上传后需调用 **3.2 保存站点配置** 将返回的 `url` 写入 `logo` 键方可生效。

---

## 四、业务数据接口（原有）

> 以下接口均需携带 Token（权限标识见 **0.6 接口权限映射**）。

### 4.1 驾驶舱指标

`GET /api/stats/overview` → `data`：`{ project_count, process_rate, report_photo, online_worker, alarm_pending }`

### 4.2 工序状态分布

`GET /api/stats/process-status` → `data`：`{ pie: {done, doing, wait, delay}, bar: {now_count, wait_count, week_count, photo_count} }`

### 4.3 近7日报验趋势

`GET /api/stats/report-trend` → `data`：`{ week: [...], report: [...], pass: [...] }`

### 4.4 摄像头列表

`GET /api/camera/list` → `data`：`[{ id, name, process_name, stream_url, cover_img, status, channel, record_time }]`

### 4.5 摄像头多通道

`GET /api/camera/{id}/channel` → `data`：`[{ id, channel, name, stream_url }]`

### 4.6 工序台账分页

`GET /api/process/list`

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| page | int | 否 | 页码，默认 1 |
| limit | int | 否 | 每页条数，默认 10，最大 100 |
| status | string | 否 | 状态筛选：`done`/`doing`/`wait`/`delay` |
| keyword | string | 否 | 工序名称模糊搜索 |
| sort | string | 否 | `asc`/`desc`，按开工时间排序 |

`data`：`{ list: [{ id, process_name, work_name, start_date, end_date, duration, stage_name, inspection, rate, status, status_text, record_time }], total, page, limit }`

### 4.7 CSV 导出

`GET /api/process/export?type=process|report|alarm`（直接返回 CSV 附件，UTF-8 BOM）

### 4.8 新增报验

`POST /api/report/add`：`{ process_name, work_name, phone, check_name, remark }` → `data`：`{ id }`

### 4.9 施工员/安全员列表

`GET /api/worker/list` → `data`：`[{ id, username, work_type, status, work_place }]`

### 4.10 实时报验列表

`GET /api/report/list` → `data`：`[{ id, process_name, work_name, check_name, inspection, create_time }]`

### 4.11 实时告警列表

`GET /api/alarm/list` → `data`：`[{ id, name, content, level, source, create_time, status }]`

### 4.12 消息列表

`GET /api/message/list` → `data`：`[{ id, title, content, status, create_time, sender }]`

### 4.13 标记消息已读

`POST /api/message/read`：`{ id }`（`id=0` 标记全部已读）→ `data`：`true`

---

## 五、变更记录

| 日期 | 说明 |
| --- | --- |
| 2026-11-27 | 新增 Token 鉴权体系：`/api/*` 统一鉴权中间件（401/403）、认证接口（登录/刷新/退出/个人信息）、Token 滑动续期与 refresh 轮换、接口权限映射、uniapp 对接示例；`POST /api/user/profile` 修复越权（仅可改本人） |
| 2026-11-26 | 新增用户中心（用户管理/个人信息/角色权限）、站点管理（站点配置/Logo 上传）接口 |
