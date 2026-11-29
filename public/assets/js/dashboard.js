/**
 * PC端施工平台大屏管理系统 - 交互脚本
 * 模块：驾驶舱 KPI / 环形图 / 柱状图 / 视频九宫格 / 台账表格 / 弹窗 / 消息 / 自动刷新
 * 数据全部通过 REST API 异步加载，驾驶舱与趋势数据每 30 秒自动刷新
 */
(function () {
  'use strict';

  /* ===================== 工具 ===================== */
  /** 请求 JSON 接口；未登录（code 401）时跳转登录页 */
  function api(url, options) {
    return fetch(url, options).then(function (res) {
      return res.json();
    }).then(function (json) {
      if (json.code === 401) { location.href = '/login'; throw new Error('未登录'); }
      if (json.code !== 0) { toast(json.msg || '请求失败'); throw new Error(json.msg); }
      return json.data;
    });
  }

  /** 轻提示 */
  function toast(msg) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2200);
  }

  /** HTML 转义（表格/下拉框输出用户输入时使用） */
  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /** 数字滚动动画（countUp），无库时降级为直接赋值 */
  function animateCount(el, value) {
    if (!el) return;
    value = Number(value) || 0;
    if (window.countUp && window.countUp.CountUp) {
      var cu = new window.countUp.CountUp(el, value, { duration: 1.6, separator: '' });
      if (!cu.error) { cu.start(); return; }
    }
    el.textContent = value;
  }

  var $ = function (id) { return document.getElementById(id); };

  /* ===================== 顶部：全屏 / 铃铛 ===================== */
  var fullBtn = $('fullBtn');
  if (fullBtn) {
    fullBtn.addEventListener('click', function () {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else {
        document.documentElement.requestFullscreen();
      }
    });
  }

  /** 刷新消息未读角标 */
  function refreshBadge() {
    api('/api/message/list').then(function (data) {
      var badge = $('msgBadge');
      if (!badge) return;
      if (data.unread > 0) {
        badge.textContent = data.unread;
        badge.style.display = '';
      } else {
        badge.style.display = 'none';
      }
    }).catch(function () {});
  }

  var bellBtn = $('bellBtn');
  if (bellBtn) {
    bellBtn.addEventListener('click', function () { location.href = '/message'; });
    refreshBadge();
  }

  /* ===================== 驾驶舱 KPI ===================== */
  function loadCockpit() {
    api('/api/stats/overview').then(function (data) {
      animateCount($('kpiProjects'), data.project_total);
      animateCount($('kpiRate'), data.process_done_rate);
      animateCount($('kpiPhotos'), data.report_photo_today);
      animateCount($('kpiWorkers'), data.online_workers);
      animateCount($('kpiAlarms'), data.alarm_pending);
      var dot = $('alarmDot');
      if (dot) dot.textContent = data.alarm_pending;
    }).catch(function () {});
  }

  /* ===================== 工序状态分布（环形图） ===================== */
  var STATUS_COLORS = { 2: '#2ecc71', 1: '#f7941d', 0: '#8aa0c2', 3: '#ff4d4f' };
  var statusChart = null;

  function loadStatusChart() {
    var box = $('statusChart');
    if (!box) return;
    api('/api/stats/process-status').then(function (data) {
      if (!statusChart) statusChart = echarts.init(box);

      var seriesData = data.list.map(function (item) {
        return { name: item.name, value: item.value, itemStyle: { color: STATUS_COLORS[item.status] } };
      });

      statusChart.setOption({
        tooltip: {
          trigger: 'item',
          backgroundColor: 'rgba(13,34,71,.92)',
          borderColor: 'rgba(247,148,29,.6)',
          textStyle: { color: '#e8f1ff', fontSize: 12 },
          formatter: '{b}：{c}（{d}%）'
        },
        series: [{
          type: 'pie',
          radius: ['45%', '64%'],
          center: ['57%', '52%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: '#0a1a33', borderWidth: 2 },
          label: {
            show: true,
            position: 'outside',
            color: '#bcd2f5',
            fontSize: 11,
            // 整数百分比标签（如 20%、66%、8%）
            formatter: function (p) { return Math.round(p.percent) + '%'; }
          },
          labelLine: {
            show: true,
            length: 8,
            length2: 10,
            lineStyle: { color: 'rgba(120,160,220,.5)' }
          },
          data: seriesData
        }]
      });

      // 右侧图例：名称 · 数量
      var legendBox = $('statusLegend');
      if (legendBox) {
        legendBox.innerHTML = data.list.map(function (item) {
          return '<div class="legend-item">' +
            '<span class="legend-dot" style="background:' + STATUS_COLORS[item.status] + '"></span>' +
            '<span class="legend-name">' + item.name + '</span>' +
            '<span class="legend-val">· ' + item.value + '</span>' +
          '</div>';
        }).join('');
      }
    }).catch(function () {});
  }

  /* ===================== 近7日报验趋势（柱状图） ===================== */
  var trendChart = null;

  function loadTrendChart() {
    var box = $('trendChart');
    if (!box) return;
    api('/api/stats/report-trend').then(function (data) {
      if (!trendChart) trendChart = echarts.init(box);
      var dataMax = Math.max.apply(null, data.report.concat([0]));

      trendChart.setOption({
        grid: { left: 42, right: 10, top: 18, bottom: 22 },
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(13,34,71,.92)',
          borderColor: 'rgba(247,148,29,.6)',
          textStyle: { color: '#e8f1ff', fontSize: 12 }
        },
        legend: {
          right: 4, top: 0,
          itemWidth: 12, itemHeight: 8,
          textStyle: { color: '#9fb8e0', fontSize: 11 },
          data: ['报验数量', '通过数量']
        },
        xAxis: {
          type: 'category',
          data: data.dates,
          axisLine: { lineStyle: { color: 'rgba(120,160,220,.35)' } },
          axisLabel: { color: '#9fb8e0', fontSize: 11 },
          axisTick: { show: false }
        },
        yAxis: {
          type: 'value',
          min: 0,
          max: dataMax <= 800 ? 800 : null,
          splitNumber: 4,
          axisLabel: { color: '#9fb8e0', fontSize: 11 },
          splitLine: { lineStyle: { color: 'rgba(120,160,220,.15)' } }
        },
        series: [
          {
            name: '报验数量', type: 'bar', barWidth: 10,
            itemStyle: { color: '#f7941d', borderRadius: [2, 2, 0, 0] },
            data: data.report
          },
          {
            name: '通过数量', type: 'bar', barWidth: 10,
            itemStyle: { color: '#2f7ff5', borderRadius: [2, 2, 0, 0] },
            data: data.pass
          }
        ]
      });
    }).catch(function () {});
  }

  window.addEventListener('resize', function () {
    if (statusChart) statusChart.resize();
    if (trendChart) trendChart.resize();
  });

  /* ===================== 视频九宫格 ===================== */

  /** 工序标签小图标 */
  var TAG_ICON = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#ffd27a" stroke-width="2">' +
    '<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>';

  function loadCameras() {
    var grid = $('videoGrid');
    if (!grid) return;
    api('/api/camera/list').then(function (list) {
      grid.innerHTML = list.map(function (cam) {
        return '<div class="video-card ' + (cam.status ? '' : 'offline') + '" data-id="' + cam.id + '">' +
          '<img class="cover" src="' + cam.cover_img + '" alt="' + cam.name + '">' +
          '<video class="player" muted autoplay playsinline></video>' +
          '<div class="video-tag">' + TAG_ICON + '<span>' + cam.process_name + '</span></div>' +
          '<button class="channel-btn" data-id="' + cam.id + '" data-name="' + cam.name + '">通道 ▸</button>' +
          '<div class="video-time">' + cam.record_time + '</div>' +
          '<div class="offline-mask">' +
            '<div class="signal-icon">' +
              '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#8aa0c2" stroke-width="2">' +
              '<path d="M1 1l22 22M16.7 12.7A6 6 0 0 0 12 11M5 12.5a6 6 0 0 1 3-1.7M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8a15 15 0 0 0-6-3.4M8.5 16.4a3 3 0 0 1 4 .3"/></svg>' +
            '</div>' +
            '<span>信号丢失</span>' +
          '</div>' +
        '</div>';
      }).join('');

      // 有实时流地址时接入播放器（HLS / FLV），否则展示封面图
      list.forEach(function (cam) {
        if (cam.stream_url) attachStream(grid.querySelector('.video-card[data-id="' + cam.id + '"] .player'), cam.stream_url);
      });
    }).catch(function () {});
  }

  /** 接入实时流：按后缀选择 flv.js / hls.js（预留 WebRTC 容器） */
  function attachStream(videoEl, url) {
    if (!videoEl || !url) return;
    if (url.indexOf('.flv') > -1 && window.flvjs && flvjs.isSupported()) {
      var player = flvjs.createPlayer({ type: 'flv', url: url, isLive: true });
      player.attachMediaElement(videoEl);
      player.load();
      player.play();
      videoEl.style.display = 'block';
    } else if (url.indexOf('.m3u8') > -1) {
      if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
        videoEl.src = url;
        videoEl.style.display = 'block';
      } else if (window.Hls && Hls.isSupported()) {
        var hls = new Hls();
        hls.loadSource(url);
        hls.attachMedia(videoEl);
        videoEl.style.display = 'block';
      }
    }
  }

  /** 通道选择弹窗 */
  var channelModal = $('channelModal');
  if (channelModal) {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.channel-btn');
      if (!btn) return;
      var camId = btn.getAttribute('data-id');
      var camName = btn.getAttribute('data-name');
      $('channelModalTitle').textContent = camName + ' - 通道切换';
      api('/api/camera/' + camId + '/channel').then(function (data) {
        $('channelList').innerHTML = data.list.map(function (ch) {
          return '<div class="channel-item ' + (ch.channel === data.current ? 'current' : '') + '" data-ch="' + ch.channel + '">' +
            '<span>' + ch.name + '</span>' +
            '<span class="ch-status" style="color:' + (ch.status ? '#2ecc71' : '#ff6b6d') + '">' + (ch.status ? '在线' : '离线') + '</span>' +
          '</div>';
        }).join('');
        channelModal.classList.add('show');
      }).catch(function () {});
    });

    // 点击通道项切换当前通道
    $('channelList').addEventListener('click', function (e) {
      var item = e.target.closest('.channel-item');
      if (!item) return;
      this.querySelectorAll('.channel-item').forEach(function (el) { el.classList.remove('current'); });
      item.classList.add('current');
      toast('已切换至 ' + item.querySelector('span').textContent);
      channelModal.classList.remove('show');
    });
  }

  /* ===================== 底部台账表格 ===================== */
  var tableState = {
    tab: 'process',      // process / worker / report / alarm
    page: 1,
    limit: 5,
    keyword: '',
    status: '',
    sort: 'desc'         // 开工时间排序：asc / desc
  };

  /** 各 Tab 的表头配置（sortable: 点击按开工时间排序） */
  var TAB_COLUMNS = {
    process: [
      { key: 'name', title: '工序名称' },
      { key: 'worker_name', title: '施工员' },
      { key: 'safety_name', title: '安全员' },
      { key: 'start_time', title: '开工时间', sortable: true },
      { key: 'end_time', title: '完工时间' },
      { key: 'status', title: '状态' }
    ],
    worker: [
      { key: 'name', title: '姓名' },
      { key: 'role', title: '角色' },
      { key: 'phone', title: '联系电话' },
      { key: 'online_status', title: '在线状态' }
    ],
    report: [
      { key: 'process_name', title: '工序名称' },
      { key: 'photo_count', title: '报验照片' },
      { key: 'pass_count', title: '通过数量' },
      { key: 'report_date', title: '报验日期' }
    ],
    alarm: [
      { key: 'type', title: '告警类型' },
      { key: 'level', title: '级别' },
      { key: 'content', title: '告警内容' },
      { key: 'handle_status', title: '处理状态' },
      { key: 'created_at', title: '告警时间' }
    ]
  };

  var TAB_API = {
    process: '/api/process/list',
    worker: '/api/worker/list',
    report: '/api/report/list',
    alarm: '/api/alarm/list'
  };

  /** 渲染表头 */
  function renderThead() {
    var thead = $('dataThead');
    if (!thead) return;
    thead.innerHTML = '<tr>' + TAB_COLUMNS[tableState.tab].map(function (col) {
      var arrow = '';
      if (col.sortable) {
        arrow = tableState.sort === 'asc' ? ' ▲' : ' ▼';
      }
      return '<th class="' + (col.sortable ? 'sortable' : '') + '" data-key="' + col.key + '">' + col.title + arrow + '</th>';
    }).join('') + '</tr>';

    // 点击「开工时间」表头切换排序
    thead.querySelectorAll('th.sortable').forEach(function (th) {
      th.addEventListener('click', function () {
        tableState.sort = tableState.sort === 'asc' ? 'desc' : 'asc';
        tableState.page = 1;
        loadTable();
      });
    });
  }

  /** 渲染行（含状态彩色标签） */
  function renderRow(row) {
    return '<tr>' + TAB_COLUMNS[tableState.tab].map(function (col) {
      var val = row[col.key] == null ? '-' : row[col.key];
      if (col.key === 'status') {
        return '<td><span class="st ' + row.status_class + '">' + row.status_text + '</span></td>';
      }
      if (col.key === 'online_status') {
        return '<td><span class="st ' + (row.online_status ? 'st-green' : 'st-gray') + '">' + row.online_text + '</span></td>';
      }
      if (col.key === 'handle_status') {
        return '<td><span class="st ' + (row.handle_status ? 'st-green' : 'st-red') + '">' + row.handle_text + '</span></td>';
      }
      return '<td>' + val + '</td>';
    }).join('') + '</tr>';
  }

  /** 加载表格数据 */
  function loadTable() {
    var tbody = $('dataTbody');
    if (!tbody) return;
    var qs = '?page=' + tableState.page + '&limit=' + tableState.limit;
    if (tableState.tab === 'process') {
      qs += '&status=' + tableState.status + '&keyword=' + encodeURIComponent(tableState.keyword) + '&sort=' + tableState.sort;
    }
    api(TAB_API[tableState.tab] + qs).then(function (data) {
      tbody.innerHTML = data.list.length
        ? data.list.map(renderRow).join('')
        : '<tr><td colspan="' + TAB_COLUMNS[tableState.tab].length + '" style="text-align:center;color:#6c86ad">暂无数据</td></tr>';
      renderPagination(data);
    }).catch(function () {});
  }

  /** 分页 */
  function renderPagination(data) {
    var box = $('pagination');
    if (!box) return;
    var pages = Math.max(1, Math.ceil(data.total / data.limit));
    box.innerHTML =
      '<span>共 ' + data.total + ' 条 / ' + pages + ' 页</span>' +
      '<button class="pg-btn" id="pgPrev"' + (data.page <= 1 ? ' disabled' : '') + '>上一页</button>' +
      '<span>第 ' + data.page + ' 页</span>' +
      '<button class="pg-btn" id="pgNext"' + (data.page >= pages ? ' disabled' : '') + '>下一页</button>';
    $('pgPrev').addEventListener('click', function () {
      if (tableState.page > 1) { tableState.page--; loadTable(); }
    });
    $('pgNext').addEventListener('click', function () {
      if (tableState.page < pages) { tableState.page++; loadTable(); }
    });
  }

  /* ---- 表格工具栏事件 ---- */
  var theadEl = $('dataThead');
  if (theadEl) {
    renderThead();
    loadTable();

    // Tab 切换
    document.querySelectorAll('.table-tabs .tt').forEach(function (tab) {
      tab.addEventListener('click', function () {
        document.querySelectorAll('.table-tabs .tt').forEach(function (t) { t.classList.remove('active'); });
        this.classList.add('active');
        tableState.tab = this.getAttribute('data-tab');
        tableState.page = 1;
        renderThead();
        loadTable();
      });
    });

    // 筛选：工序名称 / 状态
    var kw = $('filterKeyword');
    if (kw) {
      kw.addEventListener('input', function () {
        tableState.keyword = this.value.trim();
        tableState.page = 1;
        loadTable();
      });
    }
    var st = $('filterStatus');
    if (st) {
      st.addEventListener('change', function () {
        tableState.status = this.value;
        tableState.page = 1;
        loadTable();
      });
    }

    // 导出 CSV
    var exportBtn = $('exportBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        window.open('/api/process/export?status=' + tableState.status + '&keyword=' + encodeURIComponent(tableState.keyword), '_blank');
      });
    }
  }

  /* ===================== 新增报验弹窗 ===================== */
  var reportModal = $('reportModal');
  if (reportModal) {
    var addBtn = $('addReportBtn');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        // 填充工序下拉
        api('/api/process/list?limit=100').then(function (data) {
          $('reportProcess').innerHTML = data.list.map(function (p) {
            return '<option value="' + p.id + '">' + p.name + '</option>';
          }).join('');
          reportModal.classList.add('show');
        }).catch(function () {});
      });
    }

    $('reportSubmit').addEventListener('click', function () {
      var payload = {
        process_id: Number($('reportProcess').value),
        photo_count: Number($('reportPhotos').value),
        pass_count: Number($('reportPass').value)
      };
      api('/api/report/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function () {
        toast('报验提交成功');
        reportModal.classList.remove('show');
        loadCockpit();
        loadTrendChart();
        if (tableState) loadTable();
      }).catch(function () {});
    });
  }

  /* ===================== 弹窗通用关闭 ===================== */
  document.addEventListener('click', function (e) {
    var closeBtn = e.target.closest('[data-close]');
    if (closeBtn) {
      var mask = $(closeBtn.getAttribute('data-close'));
      if (mask) mask.classList.remove('show');
      return;
    }
    // 点击遮罩空白关闭
    if (e.target.classList && e.target.classList.contains('modal-mask')) {
      e.target.classList.remove('show');
    }
  });

  /* ===================== 消息中心 ===================== */
  var msgList = $('msgList');
  if (msgList) {
    api('/api/message/list').then(function (data) {
      msgList.innerHTML = data.list.map(function (m) {
        return '<div class="msg-item ' + (m.is_read ? '' : 'unread') + '" data-id="' + m.id + '">' +
          '<div class="msg-type">' + m.type + '</div>' +
          '<div class="msg-main">' +
            '<div class="msg-title">' + (m.is_read ? '' : '<span class="unread-dot"></span>') + m.title + '</div>' +
            '<div class="msg-content">' + m.content + '</div>' +
          '</div>' +
          '<div class="msg-time">' + m.created_at + '</div>' +
        '</div>';
      }).join('');
    }).catch(function () {});

    // 点击消息标记已读
    msgList.addEventListener('click', function (e) {
      var item = e.target.closest('.msg-item');
      if (!item || !item.classList.contains('unread')) return;
      api('/api/message/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: Number(item.getAttribute('data-id')) })
      }).then(function () {
        item.classList.remove('unread');
        var dot = item.querySelector('.unread-dot');
        if (dot) dot.remove();
        refreshBadge();
      }).catch(function () {});
    });

    var readAllBtn = $('readAllBtn');
    if (readAllBtn) {
      readAllBtn.addEventListener('click', function () {
        api('/api/message/read', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: 0 })
        }).then(function () {
          toast('已全部标记为已读');
          document.querySelectorAll('.msg-item.unread').forEach(function (el) {
            el.classList.remove('unread');
            var dot = el.querySelector('.unread-dot');
            if (dot) dot.remove();
          });
          refreshBadge();
        }).catch(function () {});
      });
    }
  }

  /* ===================== 总览页：实时告警表 ===================== */
  var overviewAlarmBody = $('overviewAlarmBody');
  if (overviewAlarmBody) {
    api('/api/alarm/list?limit=20').then(function (data) {
      overviewAlarmBody.innerHTML = data.list.map(function (a) {
        return '<tr>' +
          '<td>' + a.type + '</td>' +
          '<td>' + a.level + '</td>' +
          '<td>' + a.content + '</td>' +
          '<td><span class="st ' + (a.handle_status ? 'st-green' : 'st-red') + '">' + a.handle_text + '</span></td>' +
          '<td>' + a.created_at + '</td>' +
        '</tr>';
      }).join('');
    }).catch(function () {});
  }

  /* ===================== 资料导出页 ===================== */
  document.querySelectorAll('.export-link').forEach(function (btn) {
    btn.addEventListener('click', function () {
      window.open(this.getAttribute('data-url'), '_blank');
    });
  });

  /* ================================================================
   *  用户中心：Tab / 个人信息 / 用户管理 / 权限配置（角色）
   * ================================================================ */
  var USER_TABS = { profile: 'utabProfile', users: 'utabUsers', roles: 'utabRoles' };
  var userState = { page: 1, limit: 10, keyword: '' };
  var editingUserId = 0;
  var editingRoleId = 0;

  // Tab 切换（仅用户中心页生效）
  if ($('utabProfile')) {
    document.querySelectorAll('.table-tabs .tt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.table-tabs .tt').forEach(function (b) { b.classList.remove('active'); });
        this.classList.add('active');
        Object.keys(USER_TABS).forEach(function (k) {
          var pane = $(USER_TABS[k]);
          if (pane) pane.style.display = (k === btn.getAttribute('data-utab')) ? '' : 'none';
        });
        renderUserActions(btn.getAttribute('data-utab'));
        if (btn.getAttribute('data-utab') === 'users') loadUserTable();
        if (btn.getAttribute('data-utab') === 'roles') loadRoleTable();
      });
    });
    renderUserActions('profile');
    loadProfile();
  }

  // 各 Tab 右侧操作按钮
  function renderUserActions(tab) {
    var box = $('userTabActions');
    if (!box) return;
    if (tab === 'users') {
      box.innerHTML = '<button class="btn btn-orange" id="btnAddUser">+ 新增用户</button>';
      $('btnAddUser').addEventListener('click', function () { openUserModal(0); });
    } else if (tab === 'roles') {
      box.innerHTML = '<button class="btn btn-orange" id="btnAddRole">+ 新增角色</button>';
      $('btnAddRole').addEventListener('click', function () { openRoleModal(0); });
    } else {
      box.innerHTML = '';
    }
  }

  /* ---------- 个人信息 ---------- */
  function loadProfile() {
    if (!window.CURRENT_USER || !$('pfUsername')) return;
    api('/api/user/detail?id=' + window.CURRENT_USER.id).then(function (res) {
      if (!res) return;
      $('pfUsername').value = res.username || '';
      $('pfRealname').value = res.realname || '';
      $('pfPhone').value = res.phone || '';
      $('pfEmail').value = res.email || '';
    });
  }

  var pfSaveBtn = $('pfSaveBtn');
  if (pfSaveBtn) {
    pfSaveBtn.addEventListener('click', function () {
      var newPwd = $('pfNewPwd').value;
      if (newPwd && newPwd !== $('pfNewPwd2').value) { toast('两次输入的新密码不一致'); return; }
      api('/api/user/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: window.CURRENT_USER.id,
          realname: $('pfRealname').value,
          phone: $('pfPhone').value,
          email: $('pfEmail').value,
          old_password: $('pfOldPwd').value,
          new_password: newPwd
        })
      }).then(function () {
        toast('个人信息已保存');
        $('pfOldPwd').value = '';
        $('pfNewPwd').value = '';
        $('pfNewPwd2').value = '';
      });
    });
  }

  /* ---------- 用户管理 ---------- */
  function loadUserTable() {
    var tbody = $('userTableBody');
    if (!tbody) return;
    api('/api/user/list?page=' + userState.page + '&limit=' + userState.limit + '&keyword=' + encodeURIComponent(userState.keyword)).then(function (res) {
      var list = res.list || [];
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="9" class="empty">暂无用户</td></tr>';
      } else {
        tbody.innerHTML = list.map(function (r, i) {
          return '<tr>' +
            '<td>' + (userState.page - 1) * userState.limit + i + 1 + '</td>' +
            '<td>' + esc(r.username) + '</td>' +
            '<td>' + esc(r.realname) + '</td>' +
            '<td>' + esc(r.phone) + '</td>' +
            '<td>' + esc(r.email) + '</td>' +
            '<td>' + esc(r.role_name) + '</td>' +
            '<td><span class="st ' + (r.status ? 'st-green' : 'st-gray') + '">' + r.status_text + '</span></td>' +
            '<td>' + r.created_at + '</td>' +
            '<td class="row-actions">' +
            '<button class="btn btn-sm" data-edit-user="' + r.id + '">编辑</button>' +
            (r.username === 'admin' ? '' : '<button class="btn btn-sm btn-danger" data-del-user="' + r.id + '">删除</button>') +
            '</td></tr>';
        }).join('');
        tbody.querySelectorAll('[data-edit-user]').forEach(function (b) {
          b.addEventListener('click', function () { openUserModal(parseInt(b.getAttribute('data-edit-user'))); });
        });
        tbody.querySelectorAll('[data-del-user]').forEach(function (b) {
          b.addEventListener('click', function () { delUser(parseInt(b.getAttribute('data-del-user'))); });
        });
      }
      renderUserPagination(res.page, Math.ceil(res.total / res.limit));
    });
  }

  function renderUserPagination(page, pages) {
    var box = $('userPagination');
    if (!box) return;
    box.innerHTML = pages <= 1 ? '' :
      '<button class="pg-btn" id="ugPrev"' + (page <= 1 ? ' disabled' : '') + '>上一页</button>' +
      '<span>第 ' + page + ' 页</span>' +
      '<button class="pg-btn" id="ugNext"' + (page >= pages ? ' disabled' : '') + '>下一页</button>';
    $('ugPrev').addEventListener('click', function () {
      if (userState.page > 1) { userState.page--; loadUserTable(); }
    });
    $('ugNext').addEventListener('click', function () {
      if (userState.page < pages) { userState.page++; loadUserTable(); }
    });
  }

  function openUserModal(id) {
    editingUserId = id;
    $('userModalTitle').textContent = id > 0 ? '编辑用户' : '新增用户';
    $('umUsername').disabled = id > 0;
    $('umPassword').placeholder = id > 0 ? '留空则不修改密码' : '不少于 6 位';
    api('/api/role/list').then(function (res) {
      $('umRole').innerHTML = '<option value="0">无角色</option>' +
        (res.list || []).map(function (r) {
          return '<option value="' + r.id + '">' + esc(r.name) + '</option>';
        }).join('');
      if (id > 0) {
        api('/api/user/detail?id=' + id).then(function (d) {
          $('umUsername').value = d.username;
          $('umRealname').value = d.realname;
          $('umPhone').value = d.phone;
          $('umEmail').value = d.email;
          $('umRole').value = d.role_id;
          $('umStatus').value = d.status;
          $('umPassword').value = '';
          $('userModal').classList.add('show');
        });
      } else {
        $('umUsername').value = '';
        $('umPassword').value = '';
        $('umRealname').value = '';
        $('umPhone').value = '';
        $('umEmail').value = '';
        $('umStatus').value = '1';
        $('userModal').classList.add('show');
      }
    });
  }

  var userModalSave = $('userModalSave');
  if (userModalSave) {
    userModalSave.addEventListener('click', function () {
      var data = {
        realname: $('umRealname').value,
        phone: $('umPhone').value,
        email: $('umEmail').value,
        role_id: $('umRole').value,
        status: $('umStatus').value,
        password: $('umPassword').value
      };
      if (editingUserId > 0) {
        data.id = editingUserId;
        api('/api/user/update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        }).then(function () {
          toast('用户已更新');
          $('userModal').classList.remove('show');
          loadUserTable();
        });
      } else {
        data.username = $('umUsername').value;
        api('/api/user/add', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        }).then(function () {
          toast('用户已新增');
          $('userModal').classList.remove('show');
          loadUserTable();
        });
      }
    });
  }

  function delUser(id) {
    if (!window.confirm('确认删除该用户？')) return;
    api('/api/user/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id })
    }).then(function () {
      toast('用户已删除');
      loadUserTable();
    });
  }

  /* ---------- 权限配置（角色管理） ---------- */
  var PERM_LABELS = {
    overview: '总览', process: '工序台账', video: '视频监视',
    message: '消息中心', export: '资料导出', user: '用户中心', site: '站点管理'
  };

  function loadRoleTable() {
    var tbody = $('roleTableBody');
    if (!tbody) return;
    api('/api/role/list').then(function (res) {
      var list = res.list || [];
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty">暂无角色</td></tr>';
        return;
      }
      tbody.innerHTML = list.map(function (r, i) {
        var perms = r.perms.indexOf('*') >= 0 ? '全部权限' :
          r.perms.map(function (p) { return PERM_LABELS[p] || p; }).join('、') || '无';
        return '<tr>' +
          '<td>' + (i + 1) + '</td>' +
          '<td>' + esc(r.name) + '</td>' +
          '<td>' + esc(perms) + '</td>' +
          '<td>' + esc(r.remark) + '</td>' +
          '<td>' + r.user_count + '</td>' +
          '<td class="row-actions">' +
          '<button class="btn btn-sm" data-edit-role="' + r.id + '">编辑</button>' +
          (r.id === 1 ? '' : '<button class="btn btn-sm btn-danger" data-del-role="' + r.id + '">删除</button>') +
          '</td></tr>';
      }).join('');
      tbody.querySelectorAll('[data-edit-role]').forEach(function (b) {
        b.addEventListener('click', function () { openRoleModal(parseInt(b.getAttribute('data-edit-role'))); });
      });
      tbody.querySelectorAll('[data-del-role]').forEach(function (b) {
        b.addEventListener('click', function () { delRole(parseInt(b.getAttribute('data-del-role'))); });
      });
    });
  }

  function openRoleModal(id) {
    editingRoleId = id;
    $('roleModalTitle').textContent = id > 0 ? '编辑角色' : '新增角色';
    api('/api/role/list').then(function (res) {
      var keys = res.keys || [];
      var role = id > 0 ? (res.list || []).filter(function (r) { return r.id === id; })[0] : null;
      var perms = role ? role.perms : [];
      $('rmPerms').innerHTML = keys.map(function (k) {
        var checked = (perms.indexOf('*') >= 0 || perms.indexOf(k) >= 0) ? 'checked' : '';
        return '<label class="perm-item"><input type="checkbox" value="' + k + '" ' + checked + '> ' + (PERM_LABELS[k] || k) + '</label>';
      }).join('');
      $('rmName').value = role ? role.name : '';
      $('rmRemark').value = role ? role.remark : '';
      $('roleModal').classList.add('show');
    });
  }

  var roleModalSave = $('roleModalSave');
  if (roleModalSave) {
    roleModalSave.addEventListener('click', function () {
      var perms = [];
      $('rmPerms').querySelectorAll('input[type=checkbox]:checked').forEach(function (c) {
        perms.push(c.value);
      });
      api('/api/role/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingRoleId,
          name: $('rmName').value,
          remark: $('rmRemark').value,
          permissions: perms.join(',')
        })
      }).then(function () {
        toast('角色已保存');
        $('roleModal').classList.remove('show');
        loadRoleTable();
      });
    });
  }

  function delRole(id) {
    if (!window.confirm('确认删除该角色？')) return;
    api('/api/role/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id })
    }).then(function () {
      toast('角色已删除');
      loadRoleTable();
    });
  }

  /* ================================================================
   *  站点管理：配置读取 / 保存 / Logo 上传
   * ================================================================ */
  function showLogoPreview(url) {
    var img = $('scLogoPreview'), empty = $('scLogoEmpty');
    if (!img) return;
    if (url) {
      img.src = url;
      img.style.display = 'inline-block';
      if (empty) empty.style.display = 'none';
    } else {
      img.style.display = 'none';
      if (empty) empty.style.display = 'inline';
    }
  }

  var scSaveBtn = $('scSaveBtn');
  if (scSaveBtn) {
    api('/api/site/config').then(function (res) {
      var map = res.map || {};
      $('scSiteName').value = map.site_name || '';
      $('scScreenName').value = map.screen_name || '';
      $('scIcp').value = map.icp || '';
      $('scLogo').value = map.logo || '';
      $('scFooterText').value = map.footer_text || '';
      $('scTechSupport').value = map.tech_support || '';
      $('scDetectStreamUrl').value = map.detect_stream_url || '';
      showLogoPreview(map.logo || '');
    });

    $('scLogoFile').addEventListener('change', function () {
      var file = this.files[0];
      if (!file) return;
      var fd = new FormData();
      fd.append('file', file);
      api('/api/site/logo', { method: 'POST', body: fd }).then(function (data) {
        $('scLogo').value = data.url;
        showLogoPreview(data.url);
        toast('Logo 上传成功');
      }).catch(function () {});
    });

    scSaveBtn.addEventListener('click', function () {
      api('/api/site/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          site_name: $('scSiteName').value,
          screen_name: $('scScreenName').value,
          icp: $('scIcp').value,
          logo: $('scLogo').value,
          footer_text: $('scFooterText').value,
          tech_support: $('scTechSupport').value,
          detect_stream_url: $('scDetectStreamUrl').value
        })
      }).then(function () {
        toast('站点配置已保存，刷新页面后生效');
      });
    });
  }

  /* ===================== 画面检测模块页 ===================== */
  function initDetect() {
    var stage = document.querySelector('.detect-stage');
    if (!stage) return;

    // 1) 渲染视频画面（按流格式：m3u8→hls / flv→flv.js / mp4→原生 / 其余默认 MJPEG <img>）
    var url = stage.getAttribute('data-stream-url') || '';
    var player = $('detectPlayer');
    var lower = url.toLowerCase();
    var isVideo = lower.indexOf('.m3u8') > -1 || lower.indexOf('.flv') > -1 || lower.indexOf('.mp4') > -1;

    if (isVideo) {
      var video = document.createElement('video');
      video.autoplay = true; video.muted = true; video.playsInline = true; video.loop = true;
      player.appendChild(video);
      if (lower.indexOf('.flv') > -1 && window.flvjs && flvjs.isSupported()) {
        var f = flvjs.createPlayer({ type: 'flv', url: url, isLive: true });
        f.attachMediaElement(video); f.load(); f.play();
      } else if (lower.indexOf('.m3u8') > -1) {
        if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = url;
        } else if (window.Hls && Hls.isSupported()) {
          var hls = new Hls(); hls.loadSource(url); hls.attachMedia(video);
        } else {
          video.src = url;
        }
      } else {
        video.src = url;
      }
    } else {
      var img = document.createElement('img');
      img.src = url;
      img.alt = '检测画面';
      player.appendChild(img);
    }

    // 2) 旋转 / 镜像反转 / 复位（左下角按钮）
    var rot = 0;
    var flipped = false;
    function applyRotation() {
      var media = player.querySelector('img,video');
      if (!media) return;
      var parts = [];
      if (rot) parts.push('rotate(' + rot + 'deg)');
      if (flipped) parts.push('scaleX(-1)');
      var isVertical = Math.abs(rot % 180) === 90;
      if (isVertical) {
        // 旋转后宽高互换，按舞台尺寸缩放到刚好容纳
        var sw = stage.clientWidth, sh = stage.clientHeight;
        var cw = media.offsetWidth, ch = media.offsetHeight;
        if (cw && ch) {
          parts.push('scale(' + Math.min(sw / ch, sh / cw) + ')');
        }
      }
      media.style.transform = parts.join(' ');
    }
    var rotateBtn = $('detectRotateBtn');
    if (rotateBtn) {
      rotateBtn.addEventListener('click', function () {
        rot = (rot + 90) % 360;
        applyRotation();
      });
    }
    var rotate180Btn = $('detectRotate180Btn');
    if (rotate180Btn) {
      rotate180Btn.addEventListener('click', function () {
        rot = (rot + 180) % 360;
        applyRotation();
      });
    }
    var flipBtn = $('detectFlipBtn');
    if (flipBtn) {
      flipBtn.addEventListener('click', function () {
        flipped = !flipped;
        flipBtn.classList.toggle('active', flipped);
        applyRotation();
      });
    }
    var resetBtn = $('detectResetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        rot = 0;
        flipped = false;
        if (flipBtn) flipBtn.classList.remove('active');
        applyRotation();
      });
    }

    // 3) 检测提示弹窗（右侧）
    var list = $('detectAlertList');
    var empty = $('detectAlertEmpty');
    function pushDetectAlert(item) {
      if (empty) empty.style.display = 'none';
      var el = document.createElement('div');
      el.className = 'detect-alert';
      el.innerHTML =
        '<div class="detect-alert-title"><span class="dot"></span>检测到空鼓特征，可能存在空鼓现象</div>' +
        '<div class="detect-alert-row"><span class="k">空鼓大小：</span><span class="v">' + esc(item.size || '-') + '</span></div>' +
        '<div class="detect-alert-row"><span class="k">空鼓位置：</span><span class="v">' + esc(item.position || '-') + '</span></div>' +
        (item.time ? '<div class="detect-alert-time">' + esc(item.time) + '</div>' : '');
      list.appendChild(el);
    }
    // 暴露给后续检测数据源（轮询 / WebSocket）调用
    window.pushDetectAlert = pushDetectAlert;

    var clearBtn = $('detectClearBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        list.querySelectorAll('.detect-alert').forEach(function (n) { n.remove(); });
        if (empty) empty.style.display = '';
      });
    }

    // 初始示例提示（无真实检测源时展示弹窗样式，接入检测接口后由 pushDetectAlert 推送）
    pushDetectAlert({ size: '约 0.32 ㎡', position: '3 号楼 12F 东侧墙面', time: new Date().toLocaleTimeString('zh-CN') });
  }

  /* ===================== 初始化与 30 秒自动刷新 ===================== */
  loadCockpit();
  loadStatusChart();
  loadTrendChart();
  loadCameras();
  initDetect();

  setInterval(function () {
    loadCockpit();
    loadStatusChart();
    loadTrendChart();
  }, 30000);
})();
